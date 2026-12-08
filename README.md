<p align="center"><img src="docs/icons/icon-512.png" width="128" height="128" alt="Steel Heart Tracker icon"></p>

<h1 align="center">Steel Heart Tracker</h1>

Track everything you still need for **100% completion** and the **Steel Heart** achievement in *Hollow Knight: Silksong*. It reads your save file and lists every missing mask shard, spool fragment, upgrade, ability, crest and tool, with where to find it, plus the bosses still in your way.

**▶ Open it: https://e-otgonbayar.github.io/steel-heart-tracker/**

![Steel Heart Tracker showing a Steel Soul run at 53%, with Map and Wiki buttons on each item](docs/screenshot.jpg)

## Use it

1. Open the link above in any browser. Nothing to install.
2. Click **Open save file** and pick your save, `user1.dat` to `user4.dat` (one file per save slot). Pick **`shared.dat`** from the same folder too (Ctrl- or Cmd-click to select both). It holds the achievements your Steam account has unlocked.
   Your saves are in a hidden folder. Copy its path from the page and paste it into the file dialog:

   | Computer | Save folder | How to paste it in the file dialog |
   |---|---|---|
   | Windows | `%USERPROFILE%\AppData\LocalLow\Team Cherry\Hollow Knight Silksong` | Paste into the address bar |
   | Mac | `~/Library/Application Support/unity.Team-Cherry.Silksong` | Press **Cmd+Shift+G**, then paste |

   Then open the numbered folder (your Steam account) and pick the slot.

   **On a Mac**, Chrome and Edge refuse files in that folder ("contains system files"). The tracker then offers **Open live copy** (set up once with the Mac installer, updates while you play) or **Read once**. See **[Mac help](MAC.md)**.
3. Start with **What to focus on next** at the top. It reads your save and shows:
   - the next step on the main route to Lost Lace (20 milestones),
   - the ability that would open the most items you're missing,
   - what you can get **right now** with the abilities you have. Click any of these to jump to its guide.
   - In Steel Soul, it also warns you about dangerous fights you can already reach.
4. Every item, boss and ending has:
   - **How to get it**: a step-by-step guide covering what you need (abilities turn green once your save has them), the steps in order, and a tip. Boss guides include fight tactics. Rows say *You can get this now* or what they're *Locked until*.
   - **Map ↗**: [PinDrop's interactive map](https://pindrop.gg/hollow-knight-silksong/map), zoomed to that exact item, boss or merchant.
   - **Wiki ↗**: the [Hollow Knight Wiki](https://hollowknight.wiki) section on how to get it. It usually has a map picture and a screenshot of the room.
5. **Achievements**: all 52 are listed, with progress (for example *12 / 20 shards*).
   - With `shared.dat` open, each one shows **Unlocked** exactly as the game recorded it.
   - Without it, they show what your save has done.
6. Leave it open while you play. In Chrome and Edge it re-reads both files every time the game saves, so:
   - completed items tick off by themselves,
   - an **"Achievement unlocked"** notice pops up the moment a new one appears, Steel Heart included.

   It also remembers the files, so next time you just click **Reopen**.

Your files never leave your computer: they are read inside the page and nothing is uploaded.

## Install it as an app

The tracker can run in its own window with its own icon.

- **Chrome or Edge** (Windows, Mac, Linux): open the link and click **Install app** on the page, or the install icon in the address bar.
- **Safari on Mac** (macOS Sonoma or newer): open the link, then choose **File › Add to Dock**.
- **One-line installers**, if you prefer:
  - **Mac**: paste into Terminal:
    ```
    curl -fsSL https://raw.githubusercontent.com/E-Otgonbayar/steel-heart-tracker/main/install/install-mac.sh | bash
    ```
    It asks before each step: the app in `~/Applications`, then **live updates**. Chrome and Edge never let a web page open files inside `~/Library`, where the game saves, so a small helper keeps a copy in `~/Silksong Steel Heart Saves` that the tracker can follow. **[Mac help](MAC.md)** explains every macOS and browser permission message and how to remove everything.
  - **Windows**: paste into PowerShell:
    ```
    irm https://raw.githubusercontent.com/E-Otgonbayar/steel-heart-tracker/main/install/install-windows.ps1 | iex
    ```
    This adds Start menu and desktop shortcuts. To remove it, run `Uninstall.cmd` in `%LOCALAPPDATA%\Programs\Steel Heart Tracker`.

  Run the same line again to update. Neither installer needs an admin password.

## What it tracks

Every 1% the game counts, exactly as the game adds it up:

| Category | Count | Notes |
|---|---|---|
| Mask Shards | 20 (5 masks) | Each of the 14 world shards by room, plus shops and wishes |
| Spool Fragments | 18 (9 spools) | Each of the 13 world fragments by room, plus shops, wishes and the Flea Caravan |
| Silk Hearts | 3 | Bell Beast, The Unravelled, Lace |
| Needle upgrades, Crafting Kits, Tool Pouches | 4 each | |
| Abilities | 6 | Needolin, Swift Step, Cling Grip, Clawline, Silk Soar, Needle Strike |
| Crests | 6 | Hunter, the starting crest, doesn't count |
| Sylphsong and Everbloom | 1 each | |
| Tools and silk skills | 57 | Upgrades count once. Steel Soul's Shell Satchel replaces Dead Bug's Purse |

It also lists the bosses that give counted items or block the ending. Each fight is marked *dangerous* or *safe to lose*, because memory fights don't end a Steel Soul run.

## Getting Steel Heart

Steel Heart is *"Achieve 100% game completion and finish the game in Steel Soul mode."*

- 7% only exists in **Act 3**: Silk Soar, Shaman Crest, Everbloom, the last needle upgrade, four mask shards, Pin Badge and Pale Nails. So 100% is only possible in Act 3.
- That means the ending that awards it is **Sister of the Void**: beat **Lost Lace** at 100% without dying. The achievement pops on the completion screen after the credits.
- Get the curse cured (Witch Crest) before you fight Grand Mother Silk. A cursed Hornet can't heal or use tools. To reach Act 3 you must trap her with the Soul Snare (Snared Silk).

## How accurate is it?

- **The percentage** uses the game's own formula, read from the game code of version 1.0.30000. On real saves from 0% to 100% it matched the game's stored percentage.
- **Shards and fragments**: each pickup is checked against the save's record of which rooms you collected it in.
- **Where-to-find hints and guides** are written in our own words from the [Hollow Knight Wiki](https://hollowknight.wiki) and [PinDrop](https://pindrop.gg/hollow-knight-silksong). A few details may be off.
- **"You can get this now"** only checks the movement abilities and the act your save has reached. Keys, rosaries and earlier wishes are listed in each guide but not checked.
- **Map and Wiki links**:
  - Map links were matched to PinDrop's markers by room name (145 of 160 exact). The other 15, mostly memory bosses with no pin of their own, point to the nearest related marker.
  - Wiki links go to each page's "How to Acquire" or "Location" section, checked to exist with the wiki's API.
  - A future PinDrop update could move some markers.
- **Dashed diamonds**: the save doesn't record that pickup on its own. The category total above it is still exact.

## For developers

The site in `docs/` is built from `src/`:

```
py tools/make_icon.py   # app icons -> docs/icons/
py tools/make_demo.py   # example save shown before you open yours -> src/demo-save.json
py tools/merge_links.py # tools/links-wiki.json + tools/links-map.json -> src/links.js
py tools/merge_guides.py # tools/guides-*.json (step guides, needs, main route) -> src/guides.js
py tools/build.py       # docs/index.html, manifest, service worker
```

Plain HTML, CSS and JavaScript, with no dependencies. `src/engine.js` decrypts the save (AES-256-ECB, the same format as Hollow Knight). `src/data.js` lists what counts and the save field that tracks each item.

## License

MIT, see [LICENSE](LICENSE). Fan-made and not affiliated with Team Cherry. *Hollow Knight: Silksong* is a trademark of Team Cherry.
