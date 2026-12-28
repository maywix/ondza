import fs from 'node:fs';
import path from 'node:path';
import { v4 as uuidv4 } from 'uuid';
import { config } from './config.js';
import { db } from './db.js';
import { hashPassword } from './auth.js';

/**
 * Synthesizes a clean, pleasant ambient stereo WAV file directly in Node.js
 * so demo tracks are 100% playable on iPhone Safari with zero copyright or external dependencies.
 */
function synthesizeMusicalWav(
  filePath: string,
  durationSec: number,
  rootFreq: number,
  chordRatios: number[],
  tempoBpm: number
): { sizeBytes: number; waveform: number[] } {
  const sampleRate = 22050;
  const numChannels = 1;
  const bitsPerSample = 16;
  const totalSamples = Math.floor(sampleRate * durationSec);
  const dataSize = totalSamples * numChannels * (bitsPerSample / 8);
  const buffer = Buffer.alloc(44 + dataSize);

  // RIFF WAV header
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * numChannels * (bitsPerSample / 8), 28);
  buffer.writeUInt16LE(numChannels * (bitsPerSample / 8), 32);
  buffer.writeUInt16LE(bitsPerSample, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  const beatSec = 60 / tempoBpm;
  const bars = 72;
  const samplesPerBar = Math.floor(totalSamples / bars);
  const barPeaks = new Array<number>(bars).fill(0);

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const beatPhase = (t % beatSec) / beatSec;
    const barIndex = Math.floor(t / (beatSec * 4));
    const chordShift = barIndex % 4 === 2 ? 1.12246 : barIndex % 4 === 3 ? 0.8909 : 1.0;

    // Fade in / out envelope
    const fadeIn = Math.min(1, t / 0.6);
    const fadeOut = Math.min(1, (durationSec - t) / 1.2);
    const masterEnv = Math.max(0, Math.min(fadeIn, fadeOut));

    // Warm pad chord
    let sample = 0;
    for (let c = 0; c < chordRatios.length; c++) {
      const freq = rootFreq * chordRatios[c] * chordShift;
      const lfo = 0.78 + 0.22 * Math.sin(2 * Math.PI * (0.25 + c * 0.13) * t);
      sample += Math.sin(2 * Math.PI * freq * t) * 0.14 * lfo;
    }

    // Soft rhythmic pulse / bass pluck
    const pluckEnv = Math.exp(-beatPhase * 5.2);
    const bassFreq = (rootFreq / 2) * chordShift;
    sample += Math.sin(2 * Math.PI * bassFreq * t) * 0.22 * pluckEnv;

    // Subtle arpeggio sparkle
    const arpStep = Math.floor(t / (beatSec / 2)) % chordRatios.length;
    const arpPhase = (t % (beatSec / 2)) / (beatSec / 2);
    const arpEnv = Math.exp(-arpPhase * 7.5);
    const arpFreq = rootFreq * 2 * chordRatios[arpStep] * chordShift;
    sample += Math.sin(2 * Math.PI * arpFreq * t) * 0.11 * arpEnv;

    const finalVal = Math.max(-0.95, Math.min(0.95, sample * masterEnv));
    buffer.writeInt16LE(Math.round(finalVal * 32767), 44 + i * 2);

    const wIdx = Math.min(bars - 1, Math.floor(i / Math.max(1, samplesPerBar)));
    const absVal = Math.abs(finalVal);
    if (absVal > barPeaks[wIdx]) barPeaks[wIdx] = absVal;
  }

  fs.writeFileSync(filePath, buffer);
  const maxPeak = Math.max(0.01, ...barPeaks);
  const waveform = barPeaks.map((p) =>
    Number(Math.max(0.16, Math.min(1, p / maxPeak)).toFixed(3))
  );

  return { sizeBytes: buffer.length, waveform };
}

function generateArtworkSvg(
  filePath: string,
  c1: string,
  c2: string,
  c3: string,
  title: string,
  subtitle: string
) {
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="52%" stop-color="${c2}"/>
      <stop offset="100%" stop-color="${c3}"/>
    </linearGradient>
    <radialGradient id="orb1" cx="25%" cy="22%" r="55%">
      <stop offset="0%" stop-color="rgba(255,255,255,0.42)"/>
      <stop offset="100%" stop-color="rgba(255,255,255,0)"/>
    </radialGradient>
    <radialGradient id="orb2" cx="80%" cy="78%" r="50%">
      <stop offset="0%" stop-color="rgba(0,0,0,0.35)"/>
      <stop offset="100%" stop-color="rgba(0,0,0,0)"/>
    </radialGradient>
  </defs>
  <rect width="800" height="800" fill="url(#bg)"/>
  <circle cx="210" cy="190" r="320" fill="url(#orb1)"/>
  <circle cx="630" cy="610" r="340" fill="url(#orb2)"/>
  <g opacity="0.22" stroke="#FFFFFF" fill="none" stroke-width="2.5">
    <circle cx="400" cy="360" r="140"/>
    <circle cx="400" cy="360" r="215"/>
    <circle cx="400" cy="360" r="290"/>
  </g>
  <text x="64" y="648" fill="#FFFFFF" font-family="-apple-system, BlinkMacSystemFont, SF Pro Display, Helvetica, Arial, sans-serif" font-size="68" font-weight="700" letter-spacing="-2">${esc(title)}</text>
  <text x="66" y="708" fill="rgba(255,255,255,0.82)" font-family="-apple-system, BlinkMacSystemFont, SF Pro Text, Helvetica, Arial, sans-serif" font-size="32" font-weight="500">${esc(subtitle)}</text>
</svg>`;
  fs.writeFileSync(filePath, svg, 'utf8');
}

export function seedDemoDataIfEmpty(): void {
  if (!config.seedDemoData) return;

  const existingTracks = (db.prepare('SELECT COUNT(*) AS c FROM tracks').get() as { c: number }).c;
  if (existingTracks > 0) return;

  console.log('[trucwax] Seeding initial demo creators & playable tracks...');

  const creators = [
    {
      id: uuidv4(),
      email: 'kora@trucwax.local',
      username: 'korawave',
      displayName: 'Kora Wave',
      bio: 'Producteur électro & synthwave basé à Paris. Sons nocturnes en lossless.',
      plan: 'pro' as const,
      isAdmin: 1,
    },
    {
      id: uuidv4(),
      email: 'nora@trucwax.local',
      username: 'norasoul',
      displayName: 'Nora V.',
      bio: 'R&B alternatif, nappes chaudes et sessions acoustiques enregistrées à la maison.',
      plan: 'free' as const,
      isAdmin: 0,
    },
    {
      id: uuidv4(),
      email: 'soren@trucwax.local',
      username: 'sorenbeats',
      displayName: 'Soren 808',
      bio: 'Beatmaker Rap / Cloud & Hip-Hop instrumental. Nouveaux sons chaque semaine.',
      plan: 'free' as const,
      isAdmin: 0,
    },
  ];

  const insertUser = db.prepare(
    `INSERT OR IGNORE INTO users (id, email, username, display_name, password_hash, bio, plan, is_admin)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const demoPass = hashPassword('trucwax123');
  for (const c of creators) {
    insertUser.run(c.id, c.email, c.username, c.displayName, demoPass, c.bio, c.plan, c.isAdmin);
  }

  const demoTracks = [
    {
      creatorIdx: 0,
      title: 'Minuit sur Périph',
      artist: 'Kora Wave',
      album: 'Néon Liquide',
      genre: 'Électro',
      duration: 28,
      rootFreq: 220,
      chord: [1, 1.189, 1.498, 1.782],
      bpm: 118,
      colors: ['#FA243C', '#9B1D64', '#16112E'],
      accent: '#FA243C',
      plays: 1428,
      isLossless: 1,
      explicit: 0,
      description: 'Enregistré au synthé analogique à 2h du matin. Masterisé en PCM sans perte pour la communauté Trucwax.',
      lyrics: 'Lumières rouges sur le bitume mouillé\nLes basses résonnent jusqu’au dernier arrêt\nMinuit s’étire en néon liquide\nOn accélère dans la nuit limpide',
      tags: 'synthwave,paris,nuit,electro',
    },
    {
      creatorIdx: 1,
      title: 'Velours d’Été',
      artist: 'Nora V.',
      album: 'Soleil Lent',
      genre: 'R&B / Soul',
      duration: 26,
      rootFreq: 196,
      chord: [1, 1.26, 1.498, 1.888],
      bpm: 92,
      colors: ['#FF6B35', '#F72585', '#3A0CA3'],
      accent: '#FF6B35',
      plays: 1190,
      isLossless: 1,
      explicit: 0,
      description: 'Esquisse R&B chaude enregistrée en une prise. Hâte d’avoir vos retours !',
      lyrics: 'Un rayon chaud traverse les stores\nLe temps ralentit quand le soir s’endort\nVelours d’été sur la bande magnétique\nChaque note respire un peu plus loin',
      tags: 'rnb,soul,chill,ete',
    },
    {
      creatorIdx: 2,
      title: 'Pluie d’Or 808',
      artist: 'Soren 808',
      album: 'Tape Vol. 4',
      genre: 'Rap / Hip-Hop',
      duration: 24,
      rootFreq: 164.81,
      chord: [1, 1.189, 1.498, 2.0],
      bpm: 132,
      colors: ['#0A84FF', '#5E5CE6', '#0D0E26'],
      accent: '#0A84FF',
      plays: 2045,
      isLossless: 0,
      explicit: 1,
      description: 'Prod cloud rap sombre libre d’écoute. DM pour les stems.',
      lyrics: '',
      tags: 'rap,808,cloud,instrumental',
    },
    {
      creatorIdx: 0,
      title: 'Verre Liquide',
      artist: 'Kora Wave',
      album: 'Néon Liquide',
      genre: 'Ambient',
      duration: 30,
      rootFreq: 261.63,
      chord: [1, 1.26, 1.498, 1.888],
      bpm: 84,
      colors: ['#30D158', '#00B4D8', '#081C24'],
      accent: '#30D158',
      plays: 864,
      isLossless: 1,
      explicit: 0,
      description: 'Texture ambient cristalline pour coder, réviser ou marcher sous la pluie.',
      lyrics: '',
      tags: 'ambient,focus,glass,chill',
    },
    {
      creatorIdx: 1,
      title: 'Horizon Pastel',
      artist: 'Nora V.',
      album: 'Soleil Lent',
      genre: 'Pop',
      duration: 25,
      rootFreq: 246.94,
      chord: [1, 1.26, 1.498, 1.682],
      bpm: 108,
      colors: ['#AF52DE', '#FF375F', '#240046'],
      accent: '#AF52DE',
      plays: 972,
      isLossless: 0,
      explicit: 0,
      description: 'Refrain pop aérien enregistré sur mon bureau.',
      lyrics: 'Au-dessus des toits la couleur change\nUn horizon pastel que rien ne dérange',
      tags: 'pop,indie,french,pastel',
    },
    {
      creatorIdx: 2,
      title: 'Cassette 94',
      artist: 'Soren 808',
      album: 'Lo-Fi Sessions',
      genre: 'Lo-Fi',
      duration: 27,
      rootFreq: 174.61,
      chord: [1, 1.189, 1.498, 1.782],
      bpm: 80,
      colors: ['#FF9F0A', '#FF453A', '#2B1105'],
      accent: '#FF9F0A',
      plays: 1630,
      isLossless: 1,
      explicit: 0,
      description: 'Boucle lo-fi poussiéreuse samplée puis rejouée.',
      lyrics: '',
      tags: 'lofi,chillhop,beats,tape',
    },
  ];

  const insertTrack = db.prepare(
    `INSERT INTO tracks (
      id, user_id, title, artist_name, album_name, genre, description, lyrics, tags,
      audio_filename, audio_mime, audio_size_bytes, duration_seconds,
      bitrate_kbps, sample_rate, codec, is_lossless, explicit,
      cover_filename, accent_color, waveform_json, visibility, plays_count
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'public', ?)`
  );

  const trackIds: string[] = [];

  for (const item of demoTracks) {
    const id = uuidv4();
    const audioFilename = `demo-${id}.wav`;
    const coverFilename = `demo-${id}.svg`;
    const audioPath = path.join(config.audioDir, audioFilename);
    const coverPath = path.join(config.coversDir, coverFilename);

    const { sizeBytes, waveform } = synthesizeMusicalWav(
      audioPath,
      item.duration,
      item.rootFreq,
      item.chord,
      item.bpm
    );
    generateArtworkSvg(coverPath, item.colors[0], item.colors[1], item.colors[2], item.title, item.artist);

    const creator = creators[item.creatorIdx];
    insertTrack.run(
      id,
      creator.id,
      item.title,
      item.artist,
      item.album,
      item.genre,
      item.description,
      item.lyrics,
      item.tags,
      audioFilename,
      'audio/wav',
      sizeBytes,
      item.duration,
      352,
      22050,
      'PCM',
      item.isLossless,
      item.explicit,
      coverFilename,
      item.accent,
      JSON.stringify(waveform),
      item.plays
    );
    trackIds.push(id);
  }

  // Create a public starter playlist
  const playlistId = uuidv4();
  db.prepare(
    `INSERT INTO playlists (id, user_id, title, description, is_public) VALUES (?, ?, ?, ?, 1)`
  ).run(
    playlistId,
    creators[0].id,
    'Sélection Trucwax',
    'Les meilleurs sons de la communauté en qualité optimale.',
  );

  trackIds.forEach((tid, idx) => {
    db.prepare(
      `INSERT INTO playlist_tracks (playlist_id, track_id, position) VALUES (?, ?, ?)`
    ).run(playlistId, tid, idx);
  });

  console.log(`[trucwax] Seeded ${demoTracks.length} demo tracks & 1 playlist.`);
}

// Allow running standalone via `npm run seed`
const isDirectRun = process.argv[1]?.endsWith('seed.ts') || process.argv[1]?.endsWith('seed.js');
if (isDirectRun) {
  seedDemoDataIfEmpty();
}
