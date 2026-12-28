# Référence API REST — Trucwax

Cette API est conçue pour alimenter à la fois l’application **Web iPhone (PWA)** et les futurs clients natifs (**Desktop Rust**, **iOS SwiftUI**, **Android Kotlin**).

L’authentification supporte :
- Cookie `HttpOnly` (`trucwax_token`) — utilisé automatiquement par le navigateur
- Header `Authorization: Bearer <jwt>` — recommandé pour les apps natives Rust / Swift / Android

---

## Santé du serveur

| Méthode | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Vérifie l’état du serveur, la limite gratuite (`freeQuotaMinutes`) et le prix Pro (`proPriceEur`) |

---

## Authentification (`/api/auth`)

| Méthode | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Non | Créer un compte `{ email, username, displayName, password }` → renvoie `{ token, user }` |
| `POST` | `/api/auth/login` | Non | Connexion `{ identifier, password }` (e-mail ou username) → renvoie `{ token, user }` |
| `POST` | `/api/auth/logout` | Non | Supprime le cookie de session |
| `GET` | `/api/auth/me` | Optionnel | Retourne l’utilisateur connecté et son quota (`usedSeconds`, `limitSeconds`, `remainingSeconds`, `percentUsed`) |
| `PATCH` | `/api/auth/profile` | Oui | Met à jour `displayName`, `bio` et optionnellement un fichier `avatar` (`multipart/form-data`) |

---

## Morceaux & Streaming (`/api/tracks`)

| Méthode | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/tracks/home` | Optionnel | Données agrégées de l’écran Accueil (`topPicks`, `recentlyPlayed`, `newReleases`, `trending`, `creators`, `genres`) |
| `GET` | `/api/tracks` | Optionnel | Liste & recherche (`?q=&genre=&sort=recent\|popular&mine=1&liked=1&userId=&limit=&offset=`) |
| `GET` | `/api/tracks/:id` | Optionnel | Métadonnées complètes d’un morceau (incluant `waveform`, `lyrics`, `isLossless`, `bitrateKbps`) |
| `POST` | `/api/tracks` | Oui | Upload `multipart/form-data` (`audio` requis, `cover` optionnel + métadonnées). **Vérifie la limite de 45 min.** Retourne `402` (`code: "QUOTA_EXCEEDED"`) si dépassée. |
| `PATCH` | `/api/tracks/:id` | Propriétaire | Modifie titre, artiste, album, genre, description, paroles, visibilité |
| `DELETE` | `/api/tracks/:id` | Propriétaire | Supprime le morceau et ses fichiers disque, **libérant immédiatement les minutes de quota** |
| `GET` | `/api/tracks/:id/stream` | Optionnel | Stream audio avec support complet `Accept-Ranges: bytes` et **`206 Partial Content`** |
| `POST` | `/api/tracks/:id/play` | Optionnel | Incrémente le compteur d’écoutes et l’historique utilisateur |
| `POST` | `/api/tracks/:id/like` | Oui | Ajoute ou retire un morceau des favoris |

---

## Playlists (`/api/playlists`)

| Méthode | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/playlists` | Optionnel | Liste des playlists publiques (ou `?mine=1`) |
| `GET` | `/api/playlists/:id` | Optionnel | Détails d’une playlist + liste ordonnée des morceaux |
| `POST` | `/api/playlists` | Oui | Créer une playlist `{ title, description, isPublic }` |
| `DELETE` | `/api/playlists/:id` | Propriétaire | Supprimer une playlist |
| `POST` | `/api/playlists/:id/tracks` | Propriétaire | Ajouter un morceau `{ trackId }` |
| `DELETE` | `/api/playlists/:id/tracks/:trackId` | Propriétaire | Retirer un morceau |

---

## Artistes (`/api/users`)

| Méthode | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users` | Non | Liste des créateurs actifs triés par écoutes |
| `GET` | `/api/users/:username` | Optionnel | Profil public d’un artiste + tous ses morceaux publics |

---

## Facturation & Abonnement Pro (`/api/billing`)

| Méthode | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/billing/status` | Oui | Retourne le quota à jour + état de Stripe (`stripeConfigured`, `allowDemoUpgrade`, `proPriceEur`) |
| `POST` | `/api/billing/checkout` | Oui | Crée une session Stripe Checkout (5,99 €/mois) → `{ url }` |
| `POST` | `/api/billing/portal` | Oui | Ouvre le portail de gestion d’abonnement Stripe → `{ url }` |
| `POST` | `/api/billing/demo-upgrade` | Oui | Active/désactive Pro en mode démo (uniquement si `ALLOW_DEMO_UPGRADE=true`) |
| `POST` | `/api/billing/webhook` | Stripe | Webhook Stripe (raw JSON body + vérification signature) |
