<p align="center">
  <img src="web/public/icons/icon.svg" width="84" height="84" alt="Trucwax Logo" />
</p>

<h1 align="center">Trucwax Musique</h1>

<p align="center">
  <strong>L’expérience Apple Music iOS (Liquid Glass) combinée à l’upload communautaire façon SoundCloud — 100 % auto-hébergeable sur votre serveur.</strong>
</p>

---

## Fonctionnalités

- **Interface fidèle à Apple Music iOS (Liquid Glass)** :
  - Barre d’onglets flottante translucide + bulle **Rechercher** détachée (design iOS moderne)
  - Mini-lecteur flottant arrimé au-dessus de la barre d’onglets
  - Écran **En lecture** plein écran : fond animé flouté dynamique généré depuis la pochette, pochette qui se rétracte en pause, barre de progression élastique, mode **Forme d’onde SoundCloud**, **Paroles / Notes**, **File d’attente** (Aléatoire & Répétition), badges **Lossless / HD**
  - Mode **Sombre OLED (`#000000`)** et **Clair (`#FFFFFF`)**, typographie SF Pro, prise en charge complète des **Safe Areas iPhone** (Dynamic Island / encoche)
  - **PWA iPhone native** : bouton *Partager → Sur l’écran d’accueil* + contrôles écran verrouillé iOS (`MediaSession API`)
  - Adaptation **Desktop** automatique avec barre latérale façon Apple Music macOS
- **Upload audio façon SoundCloud** :
  - Formats supportés : **MP3, WAV, FLAC, M4A, AAC, OGG, AIFF, OPUS**
  - Extraction automatique de la durée réelle, du bitrate, de la pochette intégrée (ID3/MP4/FLAC) et génération de la forme d’onde (`ffmpeg`)
  - Streaming HTTP **`206 Partial Content`** (indispensable pour la lecture et le scrubbing fluide sur iPhone Safari)
  - Visibilité **Public** (accessible à tout le monde) ou **Privé**
  - Playlists, Favoris, Profils d’artistes, Classement Tendances, Recherche instantanée par titre/artiste/genre/tags
- **Quota & Abonnement intégré** :
  - **Plan Gratuit** : **45 minutes** d’upload cumulées (vérifié côté serveur, libéré immédiatement si un son est supprimé)
  - **Plan Trucwax Pro (`5,99 €/mois`)** : **uploads illimités** + badge PRO
  - Intégration **Stripe Checkout + Webhooks + Portail client** prête à l’emploi (avec mode démo activable pour tester sans Stripe)

---

## Mise en place rapide sur le serveur (Docker — 2 minutes)

> Guide complet (HTTPS, domaine, Stripe, sauvegardes, pare-feu) : [**`docs/DEPLOYMENT.md`**](docs/DEPLOYMENT.md)

```bash
# 1. Cloner le dépôt sur le serveur
git clone https://github.com/maywix/trucwax.git
cd trucwax

# 2. Créer le fichier de configuration
cp .env.example .env
# Éditez .env (générez un JWT_SECRET avec : openssl rand -hex 32)
nano .env

# 3. Lancer l'application (build + serveur + stockage persistant dans ./data)
docker compose up -d --build
```

L’application est immédiatement accessible sur **`http://<IP_DU_SERVEUR>:3000`** !

### Installer sur iPhone (comme une vraie app)
1. Ouvrez l’URL HTTPS de votre serveur dans **Safari** sur iPhone.
2. Appuyez sur le bouton **Partager** (carré avec flèche vers le haut).
3. Choisissez **« Sur l’écran d’accueil »**.

---

## Développement local (sans Docker)

Prérequis : Node.js 20+ (et `ffmpeg` optionnel pour des formes d’onde ultra-précises).

```bash
npm run install:all
cp .env.example .env
npm run dev
```

- Frontend Web (Vite) : `http://localhost:5173`
- Backend API (Express) : `http://localhost:3000`
- Compte démo pré-créé (si `SEED_DEMO_DATA=true`) : `korawave` / `trucwax123`

---

## Documentation technique

| Document | Contenu |
| :--- | :--- |
| [**docs/DEPLOYMENT.md**](docs/DEPLOYMENT.md) | Guide pas-à-pas pour déployer sur un VPS / serveur perso (Docker, HTTPS Caddy/Nginx, Stripe 5,99 €/mois, backups) |
| [**docs/API.md**](docs/API.md) | Référence complète de l’API REST (utilisable par le Web et les futures apps natives) |
| [**docs/ROADMAP_NATIVE.md**](docs/ROADMAP_NATIVE.md) | Architecture prévue pour les clients natifs **Windows/macOS (Rust)**, **iOS (Swift / `.ipa`)** et **Android (`.apk`)** |
