#!/bin/bash
set -eu
cd "$(dirname "$0")"
mkdir -p ../../release
cargo build --locked --release
cargo build --locked --release --target x86_64-apple-darwin --target-dir target/intel
export CARGO_TARGET_X86_64_PC_WINDOWS_GNU_LINKER=x86_64-w64-mingw32-gcc
cargo build --locked --release --target x86_64-pc-windows-gnu --target-dir target/win
loader=$(find "$PWD/target/win" -path '*/x64/WebView2Loader.dll' -print -quit)
makensis -V2 "-DLOADER=$loader" setup.nsi
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
app="$tmp/Ondza.app/Contents"
mkdir -p "$app/MacOS" "$app/Resources" "$tmp/logo.iconset"
lipo -create target/release/ondza target/intel/x86_64-apple-darwin/release/ondza -output "$app/MacOS/Ondza"
for size in 16 32 128 256 512; do
  rsvg-convert -w "$size" ../../assets/icon.svg -o "$tmp/logo.iconset/icon_${size}x${size}.png"
  rsvg-convert -w "$((size*2))" ../../assets/icon.svg -o "$tmp/logo.iconset/icon_${size}x${size}@2x.png"
done
iconutil -c icns "$tmp/logo.iconset" -o "$app/Resources/Ondza.icns"
cp Info.plist "$app/"
codesign --force --sign - "$tmp/Ondza.app"
codesign --verify --strict "$tmp/Ondza.app"
lipo -archs "$app/MacOS/Ondza"
ditto -c -k --keepParent "$tmp/Ondza.app" ../../release/Ondza-macOS-universal.zip
