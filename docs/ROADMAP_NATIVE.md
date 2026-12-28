# Feuille de Route — Clients Natifs (Rust Desktop, Swift iOS, Android)

L’API REST actuelle (`/api/*`) avec authentification `Bearer JWT`, streaming HTTP `206 Partial Content`, quotas 45 min et abonnements Stripe est déjà prête pour brancher toutes les futures applications natives sur le **même serveur**.

---

## Phase 1 — Web iPhone PWA & Serveur (Terminé)
- `server/` : Backend Express + SQLite + FFmpeg + Streaming Range 206 + Quotas + Stripe
- `web/` : Interface Apple Music iOS (Liquid Glass) installable en PWA sur iPhone

## Phase 2 — Desktop Windows & macOS en Rust (`apps/desktop-rust`)
- **Stack recommandée** : **Tauri v2** (coeur Rust natif + WebView système, binaire < 15 Mo) ou **GPUI / Iced** pour du 100 % Rust natif avec décodage audio `symphonia` + `rodio` / `cpal`
- **Avantages** :
  - Builds natifs `.dmg` (macOS Apple Silicon & Intel) et `.msi` / `.exe` (Windows)
  - Intégration touches média clavier (`souvlaki`), Discord Rich Presence, cache hors-ligne et drag-and-drop d’albums complets pour upload rapide
  - Réutilise 100 % des endpoints `/api/*` avec `Authorization: Bearer <token>`

## Phase 3 — Application iPhone native Swift (`.ipa`, `apps/ios-swift`)
- **Stack** : **SwiftUI** (iOS 18+ / iOS 26 Liquid Glass natif avec `.tabViewBottomAccessory`, `.tabBarMinimizeBehavior(.onScrollDown)` et `.navigationTransition(.zoom)`)
- **Audio** : `AVPlayer` + `AVAudioSession (.playback)` pour lecture en arrière-plan, `MPNowPlayingInfoCenter` & `MPRemoteCommandCenter`, AirPlay natif (`AVRoutePickerView`), CarPlay
- **Upload** : `UIDocumentPickerViewController` (Fichiers iCloud / Voice Memos) + `PhotosPicker` pour les pochettes
- **Abonnement** : StoreKit 2 (Apple In-App Purchase) ou lien compte web synchronisé
- **Distribution** : Xcode Archive → `.ipa` (TestFlight / App Store / AltStore / SideStore)

## Phase 4 — Application Android native (`.apk`, `apps/android-kotlin`)
- **Stack** : **Kotlin + Jetpack Compose** (reproduisant le design Apple Music Android officiel avec Material blur + Dynamic Color)
- **Audio** : **Media3 / ExoPlayer** + `MediaSessionService` pour lecture en arrière-plan, notification média, Android Auto et téléchargement hors-ligne
- **Distribution** : Gradle `assembleRelease` → `.apk` signé distribuable directement ou via Play Store
