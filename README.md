<p align="center">
  <img src="web/public/icons/icon.svg" width="84" height="84" alt="Ondza Logo" />
</p>

<h1 align="center">Ondza</h1>

Ondza permet de publier et d’écouter des morceaux sur un serveur partagé.

## Tester Ondza 1.1

1. **Déployez d’abord le [serveur avec Docker et HTTPS](docs/DEPLOYMENT.md)**. Une seule installation suffit pour tout le groupe. Vérifiez que `https://votre-domaine/api/health` renvoie `"status":"ok"`.
2. **Installez l’application** depuis la [release GitHub v1.1.0](https://github.com/maywix/ondza/releases/tag/v1.1.0). Choisissez Windows x64, macOS universel ou Android. Sur iPhone, utilisez Safari.
3. **Saisissez l’URL HTTPS** du serveur sans `/api`, créez un compte puis publiez un morceau public. Écoutez-le depuis un deuxième appareil connecté au même serveur.

Les applications affichent l’interface du serveur dans une WebView. Consultez le [guide d’installation et de test](docs/ROADMAP_NATIVE.md) pour les prérequis, les signatures et les limites de cette version.

## Fonctionnalités

- **Interface fidèle à Apple Music iOS (Liquid Glass)** :
  - Barre d’onglets flottante translucide + bulle **Rechercher** détachée (design iOS moderne)
  - Mini-lecteur flottant arrimé au-dessus de la barre d’onglets
  - Écran **En lecture** plein écran : fond animé flouté dynamique généré depuis la pochette, pochette qui se rétracte en pause, barre de progression élastique, mode **Forme d’onde SoundCloud**, **Paroles / Notes**, **File d’attente** (Aléatoire & Répétition), badges **Lossless / HD**
  - Mode **Sombre OLED (`#000000`)** et **Clair (`#FFFFFF`)**, typographie SF Pro, prise en charge complète des **Safe Areas iPhone** (Dynamic Island / encoche)
  - **PWA iPhone** : bouton *Partager → Sur l’écran d’accueil* + contrôles écran verrouillé iOS (`MediaSession API`)
  - Adaptation **Desktop** automatique avec barre latérale façon Apple Music macOS
- **Upload audio façon SoundCloud** :
  - Formats supportés : **MP3, WAV, FLAC, M4A, AAC, OGG, AIFF, OPUS**
  - Extraction automatique de la durée réelle, du bitrate, de la pochette intégrée (ID3/MP4/FLAC) et génération de la forme d’onde (`ffmpeg`)
  - Streaming HTTP **`206 Partial Content`** (indispensable pour la lecture et le scrubbing fluide sur iPhone Safari)
  - Visibilité **Public** (accessible à tout le monde) ou **Privé**
  - Playlists, Favoris, Profils d’artistes, Classement Tendances, Recherche instantanée par titre/artiste/genre/tags
- **Quota & Abonnement intégré** :
  - **Plan Gratuit** : **45 minutes** d’upload cumulées (vérifié côté serveur, libéré immédiatement si un son est supprimé)
  - **Plan Ondza Pro (`5,99 €/mois`)** : **uploads illimités** + badge PRO
  - Intégration **Stripe Checkout + Webhooks + Portail client** prête à l’emploi (avec mode démo activable pour tester sans Stripe)

---

## Mise en place rapide sur le serveur (Docker)

> Guide complet (HTTPS, domaine, Stripe, sauvegardes, pare-feu) : [**`docs/DEPLOYMENT.md`**](docs/DEPLOYMENT.md)

```bash
# 1. Cloner le dépôt sur le serveur
git clone https://github.com/maywix/ondza.git
cd ondza

# 2. Créer le fichier de configuration
cp .env.example .env
# Éditez .env (générez un JWT_SECRET avec : openssl rand -hex 32)
nano .env

# 3. Lancer l'application (build + serveur + stockage persistant dans ./data)
docker compose up -d --build
```

Testez `curl http://localhost:3000/api/health` sur le serveur, puis [activez HTTPS](docs/DEPLOYMENT.md) avant de connecter les applications.

### Installer sur iPhone (comme une vraie app)
1. Ouvrez l’URL HTTPS de votre serveur dans **Safari** sur iPhone.
2. Appuyez sur le bouton **Partager** (carré avec flèche vers le haut).
3. Choisissez **« Sur l’écran d’accueil »**.

---

## Développement local (sans Docker)

Prérequis : Node.js 20+ (et `ffmpeg` optionnel pour des formes d’onde ultra-précises).

```bash
npm run install:all
NODE_ENV=development SEED_DEMO_DATA=true ALLOW_DEMO_UPGRADE=true npm run dev
```

- Frontend Web (Vite) : `http://localhost:5173`
- Backend API (Express) : `http://localhost:3000`
- Compte démo pré-créé (si `SEED_DEMO_DATA=true`) : `korawave` / `ondza123`

---

Tests sur base temporaire avec `npm test` (Node.js 22 recommandé).

## Documentation technique

| Document | Contenu |
| :--- | :--- |
| [**docs/DEPLOYMENT.md**](docs/DEPLOYMENT.md) | Guide pas-à-pas pour déployer sur un VPS / serveur perso (Docker, HTTPS Caddy/Nginx, Stripe 5,99 €/mois, backups) |
| [**docs/API.md**](docs/API.md) | Référence complète de l’API REST (utilisable par le Web et les futures apps natives) |
| [**docs/ROADMAP_NATIVE.md**](docs/ROADMAP_NATIVE.md) | Installation et compilation des clients Windows, macOS et Android |
