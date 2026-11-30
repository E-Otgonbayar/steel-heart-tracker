#!/bin/bash
# Steel Heart Tracker - Mac installer
#
# Paste this into Terminal:
#   curl -fsSL https://raw.githubusercontent.com/E-Otgonbayar/steel-heart-tracker/main/install/install-mac.sh | bash
#
# Builds "Steel Heart Tracker.app" in ~/Applications (no admin password needed).
# The app opens the tracker in its own window: with Chrome, Edge or Brave it has no
# browser bars and keeps re-reading your save while you play; otherwise it opens in Safari.
# Run the same line again to update. To remove it, drag the app to the Trash.
set -euo pipefail

APP_NAME="Steel Heart Tracker"
DEST_DIR="${SHT_DEST:-$HOME/Applications}"
APP="$DEST_DIR/$APP_NAME.app"
BASE="${SHT_BASE:-https://raw.githubusercontent.com/E-Otgonbayar/steel-heart-tracker/main/docs}"

if [ "$(uname -s)" != "Darwin" ] && [ -z "${SHT_TEST:-}" ]; then
    echo "This installer is for macOS. On Windows use install-windows.ps1."; exit 1
fi

# Use the files next to this script when run from a downloaded copy of the project, else download them.
LOCAL=""
SCRIPT="${BASH_SOURCE[0]:-}"
if [ -n "$SCRIPT" ] && [ -f "$(dirname "$SCRIPT")/../docs/index.html" ]; then
    LOCAL="$(cd "$(dirname "$SCRIPT")/../docs" && pwd)"
fi
fetch() {   # fetch <path under docs/> <destination>
    if [ -n "$LOCAL" ]; then cp "$LOCAL/$1" "$2"; else curl -fsSL "$BASE/$1" -o "$2"; fi
}

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

echo "Installing $APP_NAME..."
if ! fetch index.html "$TMP/tracker.html" || ! grep -q "Steel Heart Tracker" "$TMP/tracker.html"; then
    echo "Could not download the tracker. Check your internet connection and try again."; exit 1
fi

mkdir -p "$DEST_DIR"
if [ -d "$APP" ]; then rm -rf "$APP"; fi
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
mv "$TMP/tracker.html" "$APP/Contents/Resources/tracker.html"

cat > "$APP/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleName</key><string>Steel Heart Tracker</string>
    <key>CFBundleDisplayName</key><string>Steel Heart Tracker</string>
    <key>CFBundleIdentifier</key><string>io.github.e-otgonbayar.steel-heart-tracker</string>
    <key>CFBundleVersion</key><string>1.1</string>
    <key>CFBundleShortVersionString</key><string>1.1</string>
    <key>CFBundlePackageType</key><string>APPL</string>
    <key>CFBundleExecutable</key><string>SteelHeartTracker</string>
    <key>CFBundleIconFile</key><string>AppIcon</string>
    <key>LSMinimumSystemVersion</key><string>10.13</string>
    <key>NSHighResolutionCapable</key><true/>
</dict>
</plist>
PLIST

cat > "$APP/Contents/MacOS/SteelHeartTracker" <<'LAUNCH'
#!/bin/bash
# Open the tracker in an app window of a Chromium browser if one is installed, else in the default browser.
PAGE="$(cd "$(dirname "$0")/../Resources" && pwd)/tracker.html"
URL="file://$(printf '%s' "$PAGE" | sed -e 's/%/%25/g' -e 's/ /%20/g' -e 's/#/%23/g' -e 's/?/%3F/g')"
for B in "Google Chrome" "Microsoft Edge" "Brave Browser" "Chromium" "Vivaldi"; do
    for D in "/Applications" "$HOME/Applications"; do
        if [ -d "$D/$B.app" ]; then
            exec open -na "$D/$B.app" --args --app="$URL" --window-size=1280,900
        fi
    done
done
exec open "$PAGE"
LAUNCH
chmod +x "$APP/Contents/MacOS/SteelHeartTracker"

# Icon (built with the Mac's own sips and iconutil; the app works without it)
if fetch icons/icon-1024.png "$TMP/icon.png" 2> /dev/null && command -v sips > /dev/null && command -v iconutil > /dev/null; then
    SET="$TMP/AppIcon.iconset"; mkdir -p "$SET"; ok=1
    for s in 16 32 128 256 512; do
        sips -z "$s" "$s" "$TMP/icon.png" --out "$SET/icon_${s}x${s}.png" > /dev/null 2>&1 || ok=0
        sips -z $((s * 2)) $((s * 2)) "$TMP/icon.png" --out "$SET/icon_${s}x${s}@2x.png" > /dev/null 2>&1 || ok=0
    done
    if [ "$ok" = 1 ]; then iconutil -c icns "$SET" -o "$APP/Contents/Resources/AppIcon.icns" 2> /dev/null || true; fi
fi

xattr -dr com.apple.quarantine "$APP" 2> /dev/null || true
touch "$APP"
LSREG="/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister"
if [ -x "$LSREG" ]; then "$LSREG" -f "$APP" > /dev/null 2>&1 || true; fi

WHERE="Safari"
for B in "Google Chrome" "Microsoft Edge" "Brave Browser" "Chromium" "Vivaldi"; do
    if [ -d "/Applications/$B.app" ] || [ -d "$HOME/Applications/$B.app" ]; then WHERE="its own $B app window (live updates)"; break; fi
done

echo
echo "Installed: $APP"
echo "It opens in $WHERE."
echo
echo "Open it from Launchpad or Spotlight (type: Steel Heart). Drag it to the Dock to keep it there."
echo "In the app: Open save file, press Cmd+Shift+G, paste"
echo "    ~/Library/Application Support/unity.Team-Cherry.Silksong"
echo "then open the numbered folder and pick your save (user1.dat to user4.dat)."
open -R "$APP" 2> /dev/null || true
