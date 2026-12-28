import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { randomBytes } from 'node:crypto';
import { createServer } from 'node:net';

test('Ondza — production, accès privés, lecture, playlists et quota', async t => {
  const dir = mkdtempSync(tmpdir() + '/ondza-');
  const socket = createServer().listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const port = socket.address().port;
  socket.close();
  const child = spawn(process.execPath, ['server/dist/index.js'], {
    env: { PATH: process.env.PATH, NODE_ENV:'production', PORT:String(port), DATA_DIR:dir,
      JWT_SECRET:randomBytes(32).toString('hex'), FREE_QUOTA_SECONDS:'1',
      ALLOW_DEMO_UPGRADE:'true', SEED_DEMO_DATA:'true', STRIPE_SECRET_KEY:'' },
    stdio:['ignore','pipe','inherit']
  });
  t.after(async () => {
    if (child.exitCode === null) { child.kill(); await once(child, 'exit'); }
    rmSync(dir, {recursive:true,force:true});
  });
  await Promise.race([once(child.stdout,'data'), once(child,'exit').then(()=>{throw Error('Démarrage impossible')})]);
  async function call(path, token, body, status=200, method=body?'POST':'GET', range) {
    const headers = token ? {Authorization:'Bearer '+token} : {};
    if (range) headers.Range=range;
    if (body && !(body instanceof FormData)) {
      headers['Content-Type']='application/json';
      body=JSON.stringify(body);
    }
    const r=await fetch('http://127.0.0.1:'+port+'/api/'+path,{method,headers,body});
    assert.equal(r.status,status,path+' HTTP '+r.status);
    return r.headers.get('content-type')?.includes('json') ? r.json() : r;
  }
  assert.equal((await call('health')).name,'Ondza');
  assert.equal((await call('tracks/home')).topPicks.length,0);
  const register=username=>call('auth/register',null,{username,email:username+'@example.org',password:'test-only'},201);
  const {user,token:a}=await register('alice');
  const {token:b}=await register('bob');
  assert.equal(user.isAdmin,false);
  await call('billing/demo-upgrade',a,{},403);
  const wav=Buffer.alloc(16044);
  wav.write('RIFF'); wav.writeUInt32LE(16036,4); wav.write('WAVEfmt ',8);
  [16,65537,8000,16000,1048578].forEach((value,i)=>wav.writeUInt32LE(value,16+i*4));
  wav.write('data',36); wav.writeUInt32LE(16000,40);
  const data=new FormData();
  data.set('audio',new Blob([wav],{type:'audio/wav'}),'silent.wav');
  data.set('cover',new Blob([readFileSync('web/public/icons/icon-180.png')],{type:'image/png'}),'cover.png');
  data.set('visibility','private');
  const {track}=await call('tracks',a,data,201);
  assert.equal(track.durationSeconds,1);
  await call('tracks',a,data,402);
  const path='tracks/'+track.id;
  const cover=track.coverUrl.slice(5);
  await call(cover,a);
  for(const p of [path,cover,path+'/stream']) await call(p,b,null,404);
  await call(path+'/like',b,{},404);
  const {playlist}=await call('playlists',a,{title:'Test'},201);
  const pl='playlists/'+playlist.id;
  await call(pl+'/tracks',a,{trackId:track.id});
  assert.equal((await call(pl,b)).playlist.trackCount,0);
  assert.equal((await call('playlists',a)).playlists[0].trackCount,1);
  await call(path,a,{visibility:'public'},200,'PATCH');
  await call(path+'/like',b,{});
  assert.equal((await call(pl,b)).tracks.length,1);
  for(const range of ['bytes=0-1','bytes=-2']) {
    const res=await call(path+'/stream',null,null,206,'GET',range);
    assert.equal((await res.arrayBuffer()).byteLength,2);
  }
  await call(path+'/stream',null,null,416,'GET','bytes=99999-');
  await call(path,b,null,403,'DELETE');
  assert.equal((await call(path,a,null,200,'DELETE')).user.quota.usedSeconds,0);
});
