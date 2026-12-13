<p align="center"><img src="docs/icons/icon-512.png" width="128" height="128" alt="Steel Heart Tracker icon"></p>

<h1 align="center">Steel Heart Tracker</h1>

Track everything you still need for **100% completion** and the **Steel Heart** achievement in *Hollow Knight: Silksong*. It reads your save file and lists every missing mask shard, spool fragment, upgrade, ability, crest and tool, with where to find it, plus the bosses still in your way.

**▶ Open it: https://e-otgonbayar.github.io/steel-heart-tracker/**

![Steel Heart Tracker with an example Steel Soul save at 56%: the completion bar toward 107% with the Steel Heart mark at 100%, the Steel Heart conditions and every category in numbers](docs/screenshot.png)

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
3. The page has tabs: **Next steps**, **By area**, **Shops**, Collectibles, Tools, Bosses & endings, Pharloom Bay, **Fishing**, **Wishes**, **Fleas**, **Journal**, **Void Masses** and Achievements, each showing how many things are left. On a wide screen they sit in a list down the left side, grouped into Plan, Completion and More. On a narrower screen they form a row you can slide (drag it, use the mouse wheel or the ‹ › arrows), and on a phone you can also swipe left or right across the page to change tab. Start with **Next steps**. It reads your save and shows:
   - **Since last time**: what you collected since you last opened this save here (with play time and completion before and after), and a log of earlier sessions. It is kept in your browser only.
   - the next step on the main route to Lost Lace (20 milestones),
   - the ability that would open the most items you're missing,
   - what you can get **right now** with the abilities you have. In a Steel Soul save this is a **safe-first plan**: safe pickups first (masks, silk and needle upgrades at the top), then real fights, then the most dangerous fights and rooms. Every row is tagged *real fight* or *dangerous*, judged against the bosses your save has already beaten.
   - the best area to visit and what your shopping costs. Click any of these to jump to its guide.
   - **By area**: pick a region and see everything left there (items, bosses and reelbugs), what you can get now first. Tap any place name on the page to open its area.
   - **Shops**: every must-buy item by merchant, with prices, what you can buy now, Act 3 sellers, and the rosaries you carry (rosary strings included).
   - **Search**: type a name, area or merchant and press **Enter** to jump straight to it (**/** starts a search anywhere).
   - **Wishes**: all 63 wishes from the game's own quest data, by wishwall (Bellhart, Songclave, Bone Bottom, Pharloom Bay), people you meet and courier runs. Taken wishes show how many of each thing you have (for example *12 / 25 Ragpelt*) and say when they are ready to hand in; rewards that count toward completion link to their item.
   - **Journal**: all 265 Hunter’s Journal entries in the game’s own order, each with its picture, the regions where it lives, and your kills against the entry’s count (*7 / 20 kills*). **Map** opens the game’s own map with a dot at every spot the creature is placed, zoomed to them, with the rooms highlighted (and a link to its PinDrop pin where there is one). Drag to move it, scroll (after clicking it) or pinch to zoom, double-click to zoom in, or use the buttons: zoom in and out, back to the dots, whole map and full screen (Esc closes). Arrow keys and + / − work too. You can sort by closest to complete. It also shows progress toward Keen Hunter (Nuu’s wish, 100 entries) and True Hunter (every required entry, then the Hunter’s Memento). Entries that need a special encounter say so: **Garmond & Zaza** is recorded only by winning Garmond’s friendly duel on the roof above the Whispering Vaults in Act 2, and the tracker tells you when a save has missed it (in Act 3, or once the pair have settled in Songclave).
   - **Void Masses**: all 47 Void Masses of Act 3 by region and room (45 in Steel Soul, where Styx’s nest is already gone), which ones your save has destroyed, which are still standing in rooms you have passed, and your progress toward the Dark Hearts wish (12) and the journal entry (8). A map at the top of the tab shows every one on the game’s map, coloured by whether it is destroyed, and each row has its own map.
   - **Bosses & endings** opens with a map of where every boss is fought (Pharloom Bay included): gold for defeated, red for the ones you can fight now, grey for the ones still locked. Zoom in to see their names, and tap a dot to go to that boss.
   - **Fleas**: all 30 fleas for The Lost Fleas (including Kratt, Vog and the Huge Flea), grouped by area with where to look and what you need, and the caravan's rewards at 5, 12, 22 and 30.
4. Every item, boss and ending has:
   - **How to get it**: a step-by-step guide covering what you need (abilities turn green once your save has them), the steps in order, and a tip. Boss guides include fight tactics. Rows say *You can get this now* or what they're *Locked until*.
   - **Map ↗**: [PinDrop's interactive map](https://pindrop.gg/hollow-knight-silksong/map), zoomed to that exact item, boss or merchant.
   - **Wiki ↗**: the [Hollow Knight Wiki](https://hollowknight.wiki) section on how to get it. It usually has a map picture and a screenshot of the room.
5. **Achievements**: all 56 are listed (including Pharloom Bay's four), with progress (for example *12 / 20 shards*).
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
| **Pharloom Bay** (expansion) | 7 | Linecaster, Saltpillo, Salt Satchel, Deep Pearl, Trextant, the Seafarer Crest and its upgrade |

With the free **Pharloom Bay** expansion (game version 1.1) completion goes up to **107%**. Steel Heart still needs 100%, so you can leave out any 7%. The tracker also lists the expansion's four bosses (Dreadclaw, Abersham the Insatiable, Captain Blueblood, Plasmidia), which don't count toward completion.

### Fishing (reelbugs)

The **Fishing** tab is a full guide and tracker for all **60 reelbugs** you catch with the Linecaster:

- **Progress** toward Scratch's rewards: 12 species finish Reeler's Rite, 22 give the Lava Lure, 36 the key to the Lifeblood Lure, 60 the Reeler's Memento (achievement *Angler*). It also lists anything you've caught but not handed in yet.
- **How to fish, step by step**: getting the Linecaster, casting and reeling, handing in (5 / 8 / 15 rosaries by rarity), lures, and tips for rare catches (bait tools, bad-luck protection, spots that disappear).
- **Where to fish next**: places ranked by how many of your missing reelbugs bite there right now, with your lures and the places you've reached.
- **Every species** with its rarity and pay, the lure it needs, its bait tool if it has one, the game's hint, and up to three named spots with the odds from the game's spawn tables (for example *36% Drowned Depths, deepest pool*).

Reelbugs don't count toward completion.

It also lists the bosses that give counted items or block the ending. Each fight is marked *dangerous* or *safe to lose*, because memory fights don't end a Steel Soul run.

## Getting Steel Heart

Steel Heart is *"Achieve 100% game completion and finish the game in Steel Soul mode."*

- It pops on the completion screen of an ending that rolls the credits, if the Steel Soul save is at 100% or more at that moment.
- 7% only exists in **Act 3**: Silk Soar, Shaman Crest, Everbloom, the last needle upgrade, four mask shards, Pin Badge and Pale Nails. Before the expansion that meant 100% only in Act 3, so the ending was **Sister of the Void** (beat **Lost Lace**).
- **Pharloom Bay** opens midway through Act 2 and adds 7%. So 100% is now possible before Act 3: everything outside Act 3 plus all seven Pharloom Bay items, then the **Weaver Queen** ending (bind Grand Mother Silk) awards Steel Heart, with nothing to spare. Going on to Act 3 and Lost Lace instead leaves 7% you can skip.
- Get the curse cured (Witch Crest) before you fight Grand Mother Silk. A cursed Hornet can't heal or use tools. To reach Act 3 you must trap her with the Soul Snare (Snared Silk).

## How accurate is it?

- **The percentage** uses the game's own formula, read from the game code (version 1.0.30000, and again for 1.1.33339 with Pharloom Bay, which added the Seafarer upgrade). On real saves from 0% to 104% it matched the game's stored percentage.
- **Pharloom Bay and reelbugs** come from the game's own data files: the item list, each reelbug's region, hint, lure, reward tier and fishing-spot odds. No mask shards or spool fragments were added: none of the 71 new rooms or shops has one.
- **Shards and fragments**: each pickup is checked against the save's record of which rooms you collected it in.
- **Where-to-find hints and guides** are written in our own words from the [Hollow Knight Wiki](https://hollowknight.wiki) and [PinDrop](https://pindrop.gg/hollow-knight-silksong). A few details may be off.
- **"You can get this now"** only checks the movement abilities and the act your save has reached. Keys, rosaries and earlier wishes are listed in each guide but not checked.
- **Map and Wiki links**:
  - Map links were matched to PinDrop's markers by room name (145 of 160 exact). The other 15, mostly memory bosses with no pin of their own, point to the nearest related marker.
  - Wiki links go to each page's "How to Acquire" or "Location" section, checked to exist with the wiki's API.
  - A future PinDrop update could move some markers.
- **Dashed diamonds**: the save doesn't record that pickup on its own. The category total above it is still exact.
- **Void Masses** come from the game’s own rooms (every room that holds one), and the save records each one as destroyed or still standing. They are grouped by the region the game’s map gives each room, with a few border rooms moved to match the wiki’s count per area. One or two may still sit under a neighbouring region.
- **The maps** are the game’s own pause map, rendered from its room drawings in each area’s colour (`tools/make_map_tiles.py`; map art © Team Cherry). Every spot is placed the way the game places Hornet on it (room position plus the spot’s place in the room’s tilemap). Checked against PinDrop’s journal pins, they agree to within a few percent of a room’s width. The website loads sharper map tiles as you zoom; the single-file app and offline copy carry a lower-detail map and fetch the sharper tiles from the website when online.
- **Journal places** come from scanning the game’s rooms for each creature. A creature listed in a room appears there or is fought there; the Memorium’s specimen halls show up for many creatures and are listed last. **Journal pictures** are loaded from the [Hollow Knight Wiki](https://hollowknight.wiki) when you are online.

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
