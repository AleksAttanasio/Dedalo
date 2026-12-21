#!/bin/bash
# Compila Dedalo.app (Apple Silicon e Intel) nella cartella dist/
set -euo pipefail
cd "$(dirname "$0")/.."
VERSION=$(cat VERSION)
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
APP=dist/Dedalo.app
rm -rf "$APP"; mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources/web"
# Le tre compilazioni sono indipendenti: girano insieme
pids=()
for a in arm64 x86_64; do xcrun swiftc -O -swift-version 5 -target $a-apple-macos13.0 macos/main.swift -o "$TMP/$a" & pids+=($!); done
xcrun swiftc macos/icon.swift -o "$TMP/icon" & pids+=($!)
for p in "${pids[@]}"; do wait "$p"; done
lipo -create "$TMP/arm64" "$TMP/x86_64" -output "$APP/Contents/MacOS/Dedalo"
cp -R index.html css js "$APP/Contents/Resources/web/"
mkdir "$TMP/i.iconset"
for s in 16 32 128 256 512; do "$TMP/icon" "$TMP/i.iconset/icon_${s}x$s.png" $s; "$TMP/icon" "$TMP/i.iconset/icon_${s}x$s@2x.png" $((s*2)); done
iconutil -c icns "$TMP/i.iconset" -o "$APP/Contents/Resources/Dedalo.icns"
cat > "$APP/Contents/Info.plist" <<P
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleName</key><string>Dedalo</string><key>CFBundleExecutable</key><string>Dedalo</string>
<key>CFBundleIdentifier</key><string>local.dedalo.mapeditor</string><key>CFBundleIconFile</key><string>Dedalo</string>
<key>CFBundlePackageType</key><string>APPL</string><key>CFBundleShortVersionString</key><string>$VERSION</string><key>CFBundleVersion</key><string>$VERSION</string>
<key>CFBundleDevelopmentRegion</key><string>it</string><key>LSMinimumSystemVersion</key><string>13.0</string>
<key>LSApplicationCategoryType</key><string>public.app-category.graphics-design</string><key>NSHighResolutionCapable</key><true/>
</dict></plist>
P
xattr -cr "$APP"; codesign --force --sign - "$APP"
echo "Creata: $PWD/$APP"
