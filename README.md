<p align="center"><img src="docs/icons/icon-512.png" width="128" height="128" alt="Steel Heart Tracker icon"></p>

<h1 align="center">Steel Heart Tracker</h1>

Track everything you still need for **100% completion** and the **Steel Heart** achievement in *Hollow Knight: Silksong*. It reads your save file and lists every missing mask shard, spool fragment, upgrade, ability, crest and tool, with where to find it, plus the bosses still in your way.

**▶ Open it: https://e-otgonbayar.github.io/steel-heart-tracker/**

![Steel Heart Tracker showing a Steel Soul run at 53%, with Map and Wiki buttons on each item](docs/screenshot.jpg)

## Use it

1. Open the link above in any browser. Nothing to install.
2. Click **Open save file** and pick your save, `user1.dat` to `user4.dat` (one file per save slot).
   Your saves are in a hidden folder. Copy its path from the page and paste it into the file dialog:

   | Computer | Save folder | How to paste it in the file dialog |
   |---|---|---|
   | Windows | `%USERPROFILE%\AppData\LocalLow\Team Cherry\Hollow Knight Silksong` | Paste into the address bar |
   | Mac | `~/Library/Application Support/unity.Team-Cherry.Silksong` | Press **Cmd+Shift+G**, then paste |

   Then open the numbered folder (your Steam account) and pick the slot.
3. Each row has two buttons:
   - **Map ↗** opens [PinDrop's interactive map](https://pindrop.gg/hollow-knight-silksong/map) zoomed to that exact item, boss or merchant.
   - **Wiki ↗** opens the [Hollow Knight Wiki](https://hollowknight.wiki) section on how to get it, which usually has a map picture and a screenshot of the room.
4. Leave it open while you play. In Chrome and Edge it re-reads the save every time the game saves. It also remembers the file, so next time you just click **Reopen**.

Your save never leaves your computer: it is read inside the page and nothing is uploaded.

## Install it as an app

The tracker can run in its own window with its own icon.

- **Chrome or Edge** (Windows, Mac, Linux): open the link and click **Install app** on the page, or the install icon in the address bar.
- **Safari on Mac** (macOS Sonoma or newer): open the link, then choose **File › Add to Dock**.
- **One-line installers**, if you prefer:
  - **Mac**: paste into Terminal:
    ```
    curl -fsSL https://raw.githubusercontent.com/E-Otgonbayar/steel-heart-tracker/main/install/install-mac.sh | bash
    ```
    This adds *Steel Heart Tracker* to `~/Applications`. To remove it, drag it to the Trash.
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
- Get the Witch Crest before you fight Grand Mother Silk. Fighting her while cursed gives the Twisted Child ending, and you never reach Act 3.

## How accurate is it?

- **The percentage** uses the game's own formula, read from the game code of version 1.0.30000. On real saves from 0% to 100% it matched the game's stored percentage.
- **Shards and fragments**: each pickup is checked against the save's record of which rooms you collected it in.
- **Where-to-find hints** are short summaries of the [Hollow Knight Wiki](https://hollowknight.wiki) and [PinDrop](https://pindrop.gg/hollow-knight-silksong). A few details may be off.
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
py tools/build.py       # docs/index.html, manifest, service worker
```

Plain HTML, CSS and JavaScript, with no dependencies. `src/engine.js` decrypts the save (AES-256-ECB, the same format as Hollow Knight). `src/data.js` lists what counts and the save field that tracks each item.

## License

MIT, see [LICENSE](LICENSE). Fan-made and not affiliated with Team Cherry. *Hollow Knight: Silksong* is a trademark of Team Cherry.
