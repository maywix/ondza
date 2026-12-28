# Installer et tester les clients Ondza 1.1

## 1. Démarrer le serveur

La personne qui héberge Ondza suit le [guide Docker et HTTPS](DEPLOYMENT.md). Une seule instance suffit. Vérifiez depuis le téléphone que `https://votre-domaine/api/health` affiche le nom Ondza et le statut ok. Utilisez un certificat valide. Les clients refusent HTTP. Sur le téléphone, `localhost` désigne le téléphone lui-même.

## 2. Installer le client de test

Téléchargez le fichier de votre plateforme sur la [release v1.1.0](https://github.com/maywix/ondza/releases/tag/v1.1.0). Le fichier SHA256SUMS permet de contrôler les téléchargements.

| Plateforme | Installation |
| --- | --- |
| Windows 10 ou 11 x64 | Exécutez `Ondza-Windows-x64.exe`, puis ouvrez Ondza depuis le menu Démarrer. Le runtime Microsoft Edge WebView2 doit être installé. L’installateur est sans signature Authenticode. |
| macOS Intel ou Apple Silicon | Décompressez `Ondza-macOS-universal.zip`, puis déplacez Ondza.app dans Applications. La signature est locale et Apple n’a pas notarié le paquet. Gatekeeper peut bloquer son ouverture. |
| Android 8 ou plus récent | Téléchargez `Ondza-Android.apk`, ouvrez-le et autorisez cette installation si votre appareil le permet. Gardez Android System WebView à jour. L’APK porte la signature du projet. |
| iPhone | Ouvrez l’adresse HTTPS dans Safari, puis choisissez Partager et Sur l’écran d’accueil. Il n’y a pas d’IPA dans cette version. |

## 3. Connecter deux appareils

1. Entrez la même adresse sur les deux appareils, par exemple `https://musique.exemple.fr`, sans chemin. Utilisez seulement un serveur de confiance. L’adresse est mémorisée et modifiable au prochain lancement.
2. Créez deux comptes. Depuis le premier, publiez un MP3 public dont vous avez les droits.
3. Sur le second, recherchez le titre, lancez la lecture, avancez dans le morceau et ajoutez-le aux favoris.
4. Publiez un titre privé depuis le premier compte. Vérifiez qu’il reste absent sur le second. Supprimez-le et vérifiez que le quota remonte.

Les clients Rust (Tao et Wry) et Android (Java et WebView) chargent le lecteur web du serveur. Le serveur doit rester accessible. Les formats lisibles dépendent du moteur web. La lecture hors ligne, le service audio Android en arrière-plan et le client Swift restent à développer.

## Recompiler les paquets

Depuis la racine du dépôt, sur Mac Apple Silicon, installez Rust avec les cibles `x86_64-apple-darwin` et `x86_64-pc-windows-gnu`, les outils de développement Apple, MinGW-w64, NSIS et librsvg. Lancez `bash apps/desktop/build.sh`.

Pour Android, utilisez JDK 21, les SDK Platform et Build Tools 36.0.0. Définissez `JAVA_HOME` et `ANDROID_HOME`, puis lancez `bash apps/android/build.sh`. Le premier build génère une clé locale dans `~/.android/ondza/`. Sauvegardez ce répertoire confidentiel hors du dépôt pour signer les mises à jour avec la même clé. Incrémentez le versionCode pour chaque nouvelle version.

Les fichiers produits se trouvent dans `release/`.
