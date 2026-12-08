#!/bin/bash
# Steel Heart Tracker (Hollow Knight: Silksong) - Mac installer
#
# Paste this into Terminal:
#   curl -fsSL https://raw.githubusercontent.com/E-Otgonbayar/steel-heart-tracker/main/install/install-mac.sh | bash
#
# It asks before each step, and none of them needs an admin password:
#   1. "Steel Heart Tracker.app" in ~/Applications. It opens the tracker in its own window
#      (Chrome, Edge or Brave if you have one, else Safari).
#   2. Live updates (optional). Chrome and Edge never let a web page open files inside ~/Library,
#      where the game keeps its saves. A small background helper copies your saves to
#      ~/Silksong Steel Heart Saves each time the game saves, and the tracker watches that copy.
#
# Options (after "bash -s --" when piped from curl):
#   --live-only     only set up the live-updates helper
#   --remove-live   remove the helper (asks before deleting the copies)
#   --remove        remove the app and the helper
#   --yes           answer every question with its default
# Help with Mac permissions: https://github.com/E-Otgonbayar/steel-heart-tracker/blob/main/MAC.md
set -euo pipefail

APP_NAME="Steel Heart Tracker"
H="${SHT_HOME:-$HOME}"
DEST_DIR="${SHT_DEST:-$H/Applications}"
APP="$DEST_DIR/$APP_NAME.app"
BASE="${SHT_BASE:-https://raw.githubusercontent.com/E-Otgonbayar/steel-heart-tracker/main/docs}"
HELP_URL="https://github.com/E-Otgonbayar/steel-heart-tracker/blob/main/MAC.md"
SAVE_DIR="$H/Library/Application Support/unity.Team-Cherry.Silksong"
MIRROR="$H/Silksong Steel Heart Saves"
MIRROR_SHOWN="~/Silksong Steel Heart Saves"
LABEL="io.github.e-otgonbayar.steel-heart.live-saves"
HELPER_DIR="$H/Library/Application Support/Steel Heart Tracker"
PLIST="$H/Library/LaunchAgents/$LABEL.plist"

MODE="all"
for arg in "$@"; do
    case "$arg" in
        --live-only) MODE="live" ;;
        --remove-live) MODE="remove-live" ;;
        --remove) MODE="remove" ;;
        --yes|-y) SHT_YES=1 ;;
        *) echo "Unknown option: $arg"; exit 1 ;;
    esac
done

if [ "$(uname -s)" != "Darwin" ] && [ -z "${SHT_TEST:-}" ]; then
    echo "This installer is for macOS. On Windows use install-windows.ps1."; exit 1
fi

# ask "question" y|n  -> yes = success. Reads the keyboard even when the script is piped from curl.
ask() {
    local q="$1" def="$2" a="" hint="[Y/n]"
    [ "$def" = n ] && hint="[y/N]"
    if [ -n "${SHT_YES:-}" ]; then
        echo "$q $hint $def"; a="$def"
    elif [ -r /dev/tty ] && (exec < /dev/tty) 2> /dev/null; then
        printf '%s %s ' "$q" "$hint" > /dev/tty
        read -r a < /dev/tty || a=""
    else
        echo "$q $hint -> $def (no keyboard here, so using the default)"; a="$def"
    fi
    case "${a:-$def}" in [Yy]*) return 0 ;; *) return 1 ;; esac
}

xml() { printf '%s' "$1" | sed -e 's/&/\&amp;/g' -e 's/</\&lt;/g' -e 's/>/\&gt;/g'; }

stop_helper() {
    local uid; uid="$(id -u)"
    if command -v launchctl > /dev/null; then
        launchctl bootout "gui/$uid/$LABEL" > /dev/null 2>&1 || launchctl unload "$PLIST" > /dev/null 2>&1 || true
    fi
}

install_helper() {
    mkdir -p "$HELPER_DIR" "$H/Library/LaunchAgents" "$MIRROR"
    local script="$HELPER_DIR/live-saves.sh"
    cat > "$script" <<SYNC
#!/bin/sh
# Copies Silksong's save files to a folder Chrome and Edge are allowed to watch.
# Started by launchd ($LABEL) whenever a save changes. Remove it with:
#   curl -fsSL https://raw.githubusercontent.com/E-Otgonbayar/steel-heart-tracker/main/install/install-mac.sh | bash -s -- --remove-live
SRC="$SAVE_DIR"
DST="$MIRROR"
SYNC
    cat >> "$script" <<'SYNC'
sync_dir() {   # sync_dir <game folder> <copy folder>
    for f in "$1"/user[1-4].dat "$1"/shared.dat; do
        [ -f "$f" ] || continue
        t="$2/${f##*/}"
        if [ ! -f "$t" ] || [ "$f" -nt "$t" ] || [ "$f" -ot "$t" ]; then
            mkdir -p "$2" && cp -p "$f" "$t.part" && mv -f "$t.part" "$t"
        fi
    done
}
[ -d "$SRC" ] || exit 0
sync_dir "$SRC" "$DST"
for d in "$SRC"/*/; do
    [ -d "$d" ] || continue
    n="${d%/}"; sync_dir "$n" "$DST/${n##*/}"
done
exit 0
SYNC
    chmod +x "$script"

    # Wake on any change to the save folder or a save file, and check every 20 s in case a change is missed.
    local watch="" p d dirs=("$SAVE_DIR")
    for d in "$SAVE_DIR"/*/; do [ -d "$d" ] && dirs+=("${d%/}"); done
    for d in "${dirs[@]}"; do
        for p in "$d" "$d/user1.dat" "$d/user2.dat" "$d/user3.dat" "$d/user4.dat" "$d/shared.dat"; do
            watch="$watch        <string>$(xml "$p")</string>"$'\n'
        done
    done
    cat > "$PLIST" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key><string>$LABEL</string>
    <key>ProgramArguments</key>
    <array>
        <string>/bin/sh</string>
        <string>$(xml "$script")</string>
    </array>
    <key>WatchPaths</key>
    <array>
$watch    </array>
    <key>StartInterval</key><integer>20</integer>
    <key>ThrottleInterval</key><integer>2</integer>
    <key>RunAtLoad</key><true/>
    <key>ProcessType</key><string>Background</string>
    <key>LowPriorityIO</key><true/>
</dict>
</plist>
PL
    /bin/sh "$script" || true
    stop_helper
    if command -v launchctl > /dev/null; then
        launchctl bootstrap "gui/$(id -u)" "$PLIST" > /dev/null 2>&1 || launchctl load -w "$PLIST" > /dev/null 2>&1 || {
            echo "  Could not start the helper. The copy was made once; see $HELP_URL"; return 0; }
    fi
    local n; n="$(find "$MIRROR" -name '*.dat' 2> /dev/null | wc -l | tr -d ' ')"
    echo "  Live updates are on. Copies of your saves ($n files so far) are in $MIRROR_SHOWN"
    [ -d "$SAVE_DIR" ] || echo "  (No saves yet: they'll appear there after you play and the game saves.)"
}

remove_helper() {
    if [ ! -f "$PLIST" ] && [ ! -d "$HELPER_DIR" ]; then echo "The live-updates helper is not installed."; return 0; fi
    stop_helper
    rm -f "$PLIST"; rm -rf "$HELPER_DIR"
    echo "Live-updates helper removed."
    if [ -d "$MIRROR" ] && ask "Also delete the copies in $MIRROR_SHOWN? (Your real saves are not touched.)" n; then
        rm -rf "$MIRROR"; echo "Copies deleted."
    fi
}

install_app() {
    # Use the files next to this script when run from a downloaded copy of the project, else download them.
    local LOCAL="" SCRIPT="${BASH_SOURCE[0]:-}"
    if [ -n "$SCRIPT" ] && [ -f "$(dirname "$SCRIPT")/../docs/index.html" ]; then
        LOCAL="$(cd "$(dirname "$SCRIPT")/../docs" && pwd)"
    fi
    fetch() { if [ -n "$LOCAL" ]; then cp "$LOCAL/$1" "$2"; else curl -fsSL "$BASE/$1" -o "$2"; fi; }

    TMP="$(mktemp -d)"
    trap 'rm -rf "$TMP"' EXIT
    if ! fetch index.html "$TMP/tracker.html" || ! grep -q "Steel Heart Tracker" "$TMP/tracker.html"; then
        echo "  Could not download the tracker. Check your internet connection and try again."; exit 1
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
    <key>CFBundleVersion</key><string>1.2</string>
    <key>CFBundleShortVersionString</key><string>1.2</string>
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
        local SET="$TMP/AppIcon.iconset" ok=1 s; mkdir -p "$SET"
        for s in 16 32 128 256 512; do
            sips -z "$s" "$s" "$TMP/icon.png" --out "$SET/icon_${s}x${s}.png" > /dev/null 2>&1 || ok=0
            sips -z $((s * 2)) $((s * 2)) "$TMP/icon.png" --out "$SET/icon_${s}x${s}@2x.png" > /dev/null 2>&1 || ok=0
        done
        if [ "$ok" = 1 ]; then iconutil -c icns "$SET" -o "$APP/Contents/Resources/AppIcon.icns" 2> /dev/null || true; fi
    fi

    # The app is built on this Mac, so macOS has nothing to verify; clear any download flag just in case.
    xattr -dr com.apple.quarantine "$APP" 2> /dev/null || true
    touch "$APP"
    local LSREG="/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister"
    if [ -x "$LSREG" ]; then "$LSREG" -f "$APP" > /dev/null 2>&1 || true; fi
    echo "  Installed: $APP"
}

has_chromium() {
    local B
    for B in "Google Chrome" "Microsoft Edge" "Brave Browser" "Chromium" "Vivaldi"; do
        if [ -d "/Applications/$B.app" ] || [ -d "$H/Applications/$B.app" ]; then return 0; fi
    done
    return 1
}

case "$MODE" in
    remove-live) remove_helper; exit 0 ;;
    remove)
        if [ -d "$APP" ] && ask "Remove $APP_NAME.app from $DEST_DIR?" y; then rm -rf "$APP"; echo "App removed."; fi
        remove_helper; exit 0 ;;
esac

echo "$APP_NAME for Hollow Knight: Silksong"
echo "This asks before each step. Nothing here needs your password."
echo

did_app=0; did_live=0
if [ "$MODE" = all ]; then
    q="Install the app into ~/Applications?"; [ -d "$APP" ] && q="Update the app in ~/Applications?"
    if ask "1. $q" y; then install_app; did_app=1; else echo "  Skipped."; fi
    echo
fi

echo "2. Live updates while you play."
echo "   Chrome and Edge don't let web pages open files inside ~/Library, where the game saves."
echo "   A small background helper can copy your saves to $MIRROR_SHOWN whenever the game saves,"
echo "   and the tracker watches that copy. macOS may show a \"Background Items Added\" notice:"
echo "   that's this helper. Without it you can still open a save, but only read it once."
if ask "   Turn on live updates?" y; then install_helper; did_live=1; else
    echo "  Skipped. To turn it on later, paste this into Terminal:"
    echo "  curl -fsSL https://raw.githubusercontent.com/E-Otgonbayar/steel-heart-tracker/main/install/install-mac.sh | bash -s -- --live-only"
fi
echo

echo "Done."
if [ "$did_app" = 1 ] || [ -d "$APP" ]; then
    echo "Open the app from Launchpad or Spotlight (type: Steel Heart). Drag it to the Dock to keep it there."
fi
echo "In the app: click Open save file, then"
if [ "$did_live" = 1 ] || [ -f "$PLIST" ]; then
    echo "  choose \"Open live copy\", press Cmd+Shift+G, paste  $MIRROR_SHOWN  then open the numbered folder"
    echo "  and pick your save (user1.dat to user4.dat), plus shared.dat."
else
    echo "  choose \"Read once\", press Cmd+Shift+G, paste  ~/Library/Application Support/unity.Team-Cherry.Silksong"
    echo "  then open the numbered folder and pick your save (user1.dat to user4.dat), plus shared.dat."
fi
has_chromium || echo "Tip: with Safari the tracker reads your save once; Chrome or Edge can follow it live."
echo "Stuck on a Mac permission message? See $HELP_URL"
if [ "$did_app" = 1 ] && [ -z "${SHT_TEST:-}" ] && ask "Open the tracker now?" y; then open "$APP" 2> /dev/null || open -R "$APP" 2> /dev/null || true; fi
