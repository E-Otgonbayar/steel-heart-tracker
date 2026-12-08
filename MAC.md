# Using the tracker on a Mac

macOS and the browsers have a few safety rules that can get in the way. This page explains each one and what to click. Nothing here needs an admin password.

## The quick way

Open **Terminal** (Spotlight: type *Terminal*), paste this line and press Return:

```
curl -fsSL https://raw.githubusercontent.com/E-Otgonbayar/steel-heart-tracker/main/install/install-mac.sh | bash
```

It explains each step and asks first (press Return for yes, `n` for no):

1. **Install the app?** It puts *Steel Heart Tracker* in `~/Applications`. It opens in its own window with Chrome, Edge or Brave if you have one, or Safari otherwise.
2. **Turn on live updates?** This installs a small background helper that copies your saves to `~/Silksong Steel Heart Saves` whenever the game saves. The next section explains why it's needed.
3. **Open the tracker now?**

Run the same line again to update. Pasting it into Terminal avoids most of the warnings below, because nothing gets the "downloaded from the internet" flag.

## Why your save folder is a problem in Chrome and Edge

Silksong keeps its saves in a numbered folder (your Steam account) inside:

```
~/Library/Application Support/unity.Team-Cherry.Silksong
```

Chrome and Edge never let a web page open anything inside `~/Library`. That rule is built into the browser and there is no setting to change it. If you pick `user1.dat` there, the browser says it **can't open files in this folder because it "contains system files"**. Dragging the file onto the page still reads it once, but the tracker can't follow it while you play.

You have two options. When you click **Open save file** on a Mac, the tracker shows both:

| | Live copy | Read once |
|---|---|---|
| Updates while you play | Yes | No: open it again to refresh |
| Setup | Once: the helper above | None |
| Pick the file from | `~/Silksong Steel Heart Saves`, then the numbered folder | the game's folder above, then the numbered folder |
| Browsers | Chrome, Edge, Brave | Any, including Safari |

**To pick a file from a hidden folder:** in the file dialog press **Cmd+Shift+G**, paste the folder path, then press Return.

**To turn on only the helper** (for example if you said no during install):

```
curl -fsSL https://raw.githubusercontent.com/E-Otgonbayar/steel-heart-tracker/main/install/install-mac.sh | bash -s -- --live-only
```

### What the helper does, exactly

- It runs `~/Library/Application Support/Steel Heart Tracker/live-saves.sh` whenever a file in the save folder changes, and every 20 seconds in case macOS misses a change.
- It copies only `user1.dat`–`user4.dat` and `shared.dat`, keeping the numbered folder, into `~/Silksong Steel Heart Saves`. It never writes to the game's folder.
- It's started by `~/Library/LaunchAgents/io.github.e-otgonbayar.steel-heart.live-saves.plist`.

## Messages you may see, and what to do

**"Background Items Added" / "sh" can run in the background**
That's the live-updates helper; macOS shows this notice for anything that runs in the background. Leave it on. You can see it in **System Settings › General › Login Items & Extensions** (on older macOS, **Login Items**). Turning it off there stops the live copy.

**The browser asks "Allow this site to view…" or "Let site edit files?"**
Click **Allow** or **View files**. That's the browser asking whether the tracker may keep reading the file you picked, for example when you click **Reopen last save**. The tracker only reads; it never changes your saves.

**"Terminal would like to access files in your Downloads (or Desktop / Documents) folder"**
This only appears if you run a downloaded copy of the installer from one of those folders. Click **Allow**, or use the one-line command above instead.

**You downloaded `install-mac.sh` and double-clicking opens it in a text editor**
Scripts don't run on a double-click. In Terminal, type `bash ` (with a space), drag the file into the Terminal window, then press Return. You don't need `chmod`.

**"Steel Heart Tracker" can't be opened because Apple cannot check it, or "Not Opened"**
The installer builds the app on your Mac, so this normally doesn't happen. If it does:
- **macOS 15 Sequoia and newer:** open **System Settings › Privacy & Security**, scroll down to the message about the app and click **Open Anyway**.
- **Older macOS:** Control-click the app, choose **Open**, then **Open** again.

**Safari**
Safari can read your save but can't follow it while you play. To keep the tracker in the Dock, choose **File › Add to Dock** (macOS Sonoma or newer). For live updates, use Chrome, Edge or Brave with the live copy.

**On a MacBook, the Library folder doesn't show in Finder**
It's hidden. In Finder choose **Go › Go to Folder…** (Cmd+Shift+G) and paste the path. Or hold **Option** while you open the **Go** menu, and **Library** appears.

## Turning things off

Remove the live-updates helper (it asks before deleting the copies):

```
curl -fsSL https://raw.githubusercontent.com/E-Otgonbayar/steel-heart-tracker/main/install/install-mac.sh | bash -s -- --remove-live
```

Remove the app and the helper:

```
curl -fsSL https://raw.githubusercontent.com/E-Otgonbayar/steel-heart-tracker/main/install/install-mac.sh | bash -s -- --remove
```

Your real saves are never touched by either command.
