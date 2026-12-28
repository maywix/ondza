#!/bin/bash
set -eu
cd "$(dirname "$0")"
sdk="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
export PATH="$JAVA_HOME/bin:$sdk/build-tools/36.0.0:$PATH"
jar="$sdk/platforms/android-36/android.jar"
out="../../release"
keys="$HOME/.android/ondza"
mkdir -p "$out" "$keys"
chmod 700 "$keys"
if [ ! -e "$keys/release.p12" ]; then
  (umask 077; openssl rand -hex 32 > "$keys/pass")
  keytool -genkeypair -keystore "$keys/release.p12" -storepass:file "$keys/pass" -alias ondza -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=Ondza"
fi
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/classes"
aapt2 compile --dir res -o "$tmp/res.zip"
aapt2 link -I "$jar" --manifest AndroidManifest.xml --java "$tmp" -o "$tmp/base.apk" "$tmp/res.zip"
javac --release 8 -cp "$jar" -d "$tmp/classes" MainActivity.java "$tmp/io/ondza/player/R.java"
d8 --min-api 26 --lib "$jar" --output "$tmp" "$tmp"/classes/io/ondza/player/*.class
(cd "$tmp" && zip -q base.apk classes.dex)
zipalign -f 4 "$tmp/base.apk" "$tmp/aligned.apk"
apksigner sign --ks "$keys/release.p12" --ks-pass "file:$keys/pass" --out "$out/Ondza-Android.apk" "$tmp/aligned.apk"
apksigner verify --verbose "$out/Ondza-Android.apk"
