# Guide de Déploiement Serveur — Ondza

Ce guide permet à votre hébergeur / pote de mettre **Ondza** en ligne en quelques minutes sur n’importe quel VPS Linux (Debian / Ubuntu) ou serveur maison.

---

## 1. Prérequis serveur

- Un serveur Linux (Ubuntu 22.04/24.04 ou Debian 12 recommandé)
- **Docker** et **Docker Compose** (`docker compose version`)
- Un nom de domaine pointant sur l’IP du serveur (ex. `music.mondomaine.fr`) — **requis pour les clients HTTPS** pour que la PWA iPhone et les webhooks Stripe fonctionnent en HTTPS.
- Espace disque : comptez environ **1 Mo par minute en MP3 128 kbps**, **2,4 Mo/min en MP3 320 kbps**, et **~7 Mo/min en FLAC**.

Installer Docker sur Ubuntu/Debian si besoin :
```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
```

---

## 2. Installation en 3 commandes

```bash
git clone https://github.com/maywix/ondza.git
cd ondza
cp .env.example .env
```

Générez une clé secrète JWT sécurisée :
```bash
openssl rand -hex 32
```

Éditez `.env` (`nano .env`) et remplissez au minimum :
```env
PORT=3000
NODE_ENV=production
PUBLIC_URL=https://music.mondomaine.fr
DATA_DIR=./data
JWT_SECRET=<collez-la-cle-generee-ci-dessus>

# Limite gratuite : 2700 secondes = 45 minutes
FREE_QUOTA_SECONDS=2700
PRO_PRICE_EUR=5.99
MAX_AUDIO_FILE_MB=250

# Les deux modes démo sont désactivés en production.
ALLOW_DEMO_UPGRADE=false
SEED_DEMO_DATA=false
```

Lancez le conteneur :
```bash
docker compose up -d --build
```

Vérifiez que tout tourne :
```bash
docker compose ps
curl http://localhost:3000/api/health
```
Réponse attendue :
```json
{"status":"ok","name":"Ondza","freeQuotaMinutes":45,"proPriceEur":5.99}
```

---

## 3. Activer HTTPS automatiquement (Caddy — recommandé)

Pour l’installation sur l’écran d’accueil iPhone, les contrôles lock-screen et Stripe, le site doit être servi en **HTTPS**.

1. Copiez le fichier exemple :
   ```bash
   cp Caddyfile.example Caddyfile
   nano Caddyfile
   ```
   Remplacez `music.mondomaine.fr` par votre vrai nom de domaine.

2. Ouvrez les ports TCP 80 et 443. Ajoutez `COMPOSE_PROFILES=https` dans `.env` puis relancez le service.
   ```bash
   docker compose up -d
   ```

Caddy obtient et renouvelle le certificat automatiquement. Depuis un autre appareil, ouvrez `https://music.mondomaine.fr/api/health` avec votre domaine. Vérifiez que la réponse contient `"status":"ok"` et `"name":"Ondza"`.

**Ensuite seulement, installez les applications de test** en suivant le [guide des clients](ROADMAP_NATIVE.md). Communiquez aux testeurs l’URL HTTPS sans `/api/health`. Le port 3000 reste accessible uniquement depuis le serveur.

### Alternative : Nginx déjà installé sur le serveur

Si le serveur utilise déjà Nginx, ajoutez ce bloc dans `/etc/nginx/sites-available/ondza` :
```nginx
server {
    listen 80;
    server_name music.mondomaine.fr;

    client_max_body_size 260M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_buffering off;
    }
}
```
Puis activez HTTPS avec Certbot :
```bash
sudo certbot --nginx -d music.mondomaine.fr
```
> **Important :** `client_max_body_size 260M;` et `proxy_buffering off;` sont essentiels pour l’upload de fichiers audio et le streaming Range (iOS Safari).

---

## 4. Activer l’abonnement Illimité à 5,99 €/mois (Stripe)

En développement uniquement, sans clé Stripe, `ALLOW_DEMO_UPGRADE=true` permet de tester le passage en Pro en 1 clic. Pour encaisser de vrais paiements :

1. Créez un compte sur [dashboard.stripe.com](https://dashboard.stripe.com).
2. Dans **Produits → Ajouter un produit** :
   - Nom : `Ondza Pro — Uploads Illimités`
   - Prix : **5,99 €**, facturation **récurrente mensuelle**
   - Copiez l’identifiant du prix (`price_...`) → `STRIPE_PRICE_ID`
3. Dans **Développeurs → Clés API**, copiez votre clé secrète (`sk_live_...` ou `sk_test_...`) → `STRIPE_SECRET_KEY`.
4. Dans **Développeurs → Webhooks → Ajouter un endpoint** :
   - URL : `https://music.mondomaine.fr/api/billing/webhook`
   - Événements à écouter :
     - `checkout.session.completed`
     - `customer.subscription.updated`
     - `customer.subscription.deleted`
   - Copiez le secret de signature (`whsec_...`) → `STRIPE_WEBHOOK_SECRET`.
5. Dans `.env`, ajoutez les 3 clés et passez `ALLOW_DEMO_UPGRADE=false` :
   ```env
   STRIPE_SECRET_KEY=sk_live_...
   STRIPE_PRICE_ID=price_...
   STRIPE_WEBHOOK_SECRET=whsec_...
   ALLOW_DEMO_UPGRADE=false
   ```
6. Redémarrez :
   ```bash
   docker compose up -d
   ```

---

## Mise à jour depuis Trucwax

Sauvegardez le dossier `data` et le fichier `.env` après avoir arrêté l’ancien service avec `docker compose down` avant la mise à jour. Conservez le même dossier de données. Ondza réutilise automatiquement `trucwax.sqlite` si ce fichier existe. Une reconnexion est nécessaire. Les comptes de démonstration sont bloqués en production, mais leurs morceaux restent présents. Vérifiez les droits admin et les comptes Pro déjà attribués. Renouvelez `JWT_SECRET` avec `openssl rand -hex 32` et actualisez le nom du service dans votre proxy Caddy.

## 5. Gestion des données & Sauvegardes

Tout l’état du serveur est stocké dans le dossier `./data` :
```
data/
├── ondza.sqlite   # Base de données (utilisateurs, morceaux, playlists, favoris)
├── audio/           # Fichiers audio uploadés
├── covers/          # Pochettes des morceaux
└── avatars/         # Photos de profil
```

Pour faire une sauvegarde complète :
```bash
tar -czf ondza-backup-$(date +%F).tar.gz data/ .env
```

Pour mettre à jour Ondza vers une nouvelle version :
```bash
git pull
docker compose up -d --build
```

---

## 6. Passer un compte en Pro manuellement (Admin serveur)

Si vous souhaitez offrir le mode Pro (illimité) à un ami ou un artiste directement depuis le serveur :
```bash
docker exec -it -w /app/server ondza node -e "
const Database = require('better-sqlite3');
const fs = require('node:fs');
const db = new Database(fs.existsSync('/app/data/trucwax.sqlite') ? '/app/data/trucwax.sqlite' : '/app/data/ondza.sqlite', { fileMustExist: true });
db.prepare(\"UPDATE users SET plan = 'pro' WHERE username = ?\").run('pseudo_de_l_ami');
console.log('OK -> plan PRO activé');
"
```
