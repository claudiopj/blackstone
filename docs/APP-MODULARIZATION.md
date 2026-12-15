# Splitting app.js (and the rest of the renderer): survey + plan

Status 2026-12-14: investigation only, nothing changed in code. Every number below was read from the tree at `d7d4cf2` (branch `main`, clean).

Goal: get `renderer/app.js` (557 KB, one file) into modules that are cheap to edit, without a build step and without breaking the Windows/Linux/Android loaders.

## 0. Status (execution on `main`)

Done:

| step | commit | result |
|---|---|---|
| survey | c381302 | this document |
| details v1/v2 collapsed | 7801f70 | one Details layout everywhere (`details2.css` styles, `features/details2.js` + `details.js`); Android test expectation updated |
| renderer check | c60df8e | `scripts/check-renderer.js`, `npm run check` |
| folders | 8bc7b2e | `renderer/{styles,pages,assets}/`, `renderer/js/{boot,core,audio,themes,features,settings,museum3d,workers}/`; refs fixed in `index.html`, `bs-load.js`, workers, `main.js`, `main/homemenu.js`, `android-app/copy-web.js`, `android-app/ci/*`, `scripts/release-notes.js` |
| app.js split | 559b78e | 5,605 lines → 39 classic-script modules on `window.BS` (+`BS.S` state object); `js/app.js` is now the 21-line boot module; load order in `index.html` |
| styles tokens | acb2a77 | `styles/tokens.css` (one `:root`); `:root` removed from `style.css`/`setup.css` |
| museum.js split | dfca859 | `js/museum3d/museum.js` (core: lights/state/helpers) + `room`, `models`, `delivery`, `shelfart`, `movies`, `tv`, `reader`, `loop`, `api` on `window.BSM`; `bs-load.js` loads them in order |
| settings.js split | d8915ae | `js/settings/{core,devices,accounts,consoles,pages,engine,updates,previews,shelf,art,artpick,manual,render,ui}.js` on `window.BSS`; `ui.js` defines `window.Settings`; `bs-load.js` loads them in order; `customshelf-test.js` reads the folder |
| main.js split | c7c9fe7 | 221 `handle()`/`ipcMain.on` registrations moved to `main/ipc/{app,art,audio,companion,games,library,preview,ra,romm,shelf,stremio,themes}.js` (one file per domain, `module.exports = function (CTX) {...}`); `main.js` keeps definitions and builds `CTX` (383 props + 113 state getters/setters) at the end |

How the split works: `core/core.js` creates `window.BS = {}`, `BS.S = {}` (218 state fields) and `BS.core` (36 helpers: `api`, `$`, `safe`, `cur`, `curGame`, `st`, `isGame`, `play_`, formats…). Every other file is `(function(){ "use strict"; const BS=window.BS,S=BS.S; const {…}=BS.core; … BS.<id>={…}; })();` and reaches other modules as `BS.<id>.<name>`. Cross-module exports (955 names) and the state fields were verified statically (no bare top-level name left, no missing `BS.<id>.<name>`, no unassigned `S` field) and every file passes `node --check`. `window.Shelf` (bridge, bridge-bottom) still owns the external contract — untouched names.

Still open: lint gate (eslint could not be installed from this machine: npm registry unreachable; `scripts/check-renderer.js` covers syntax/ids/page refs in the meantime), the settings pages still share one closure through `BSS` (moving each page to its own file behind `BS_SETPAGES` is the next pass), and `app.js`'s own pages (museum.css/insert.css) are still flat under `styles/`.

## 1. Baseline

| file | lines | KB | what's in it |
|---|---:|---:|---|
| `renderer/app.js` | 5,611 | 557 | 1,051 top-level declarations inside one IIFE; 109 top-level `let`/`var`; 216 `document.createElement`; 218 `addEventListener`; 147 `.style.` writes; 228 hex colour strings; 485 `classList` calls; 227 lines over 300 chars (longest 5,088) |
| `renderer/settings.js` | 2,919 | 394 | one IIFE, 633 declarations, 16 `SECTIONS`, exposes only `window.Settings` |
| `renderer/museum.js` | 2,074 | 232 | `window.Museum` IIFE, 312 inner declarations (3D room, TV, reader, hand, unwrap) |
| `renderer/setup.js` | 1,192 | 126 | `window.Setup` + `BlackstoneIA` |
| `renderer/sound.js` | 989 | 82 | `window.Sound` |
| `renderer/inspect3d.js` | 843 | 73 | `window.Inspect3D` |
| `renderer/mock.js` | 614 | 88 | fake `window.blackstone` for browser runs; self-guarded (`if (window.blackstone) return`) yet loaded on every boot from `index.html` |
| `main.js` | 3,473 | 262 | 221 `handle('ns:name')` IPC registrations + 12 direct `ipcMain.on`, interleaved with helpers; 65 modules already live under `main/` |
| CSS (13 files) | 4,218 | - | tokens only in `style.css :root`, but `home.css` and `setup.css` re-declare `:root`/`html`/`body`; `.toast`, `.clock`, `.dim`, `.brand` exist in both `style.css` and `home.css` |
| `android-app/ci` | 84 scripts + `web-device-test.js` | - | Playwright harness that serves `renderer/` from a static copy with a mocked Capacitor bridge (Android CI) |
| root tooling | - | - | no eslint/prettier/tsconfig, no test script, `node_modules` = electron + electron-builder only |

## 2. Facts that constrain the split

1. **One IIFE, private scope.** `renderer/app.js` is `(function(){ "use strict"; … })()`. Nothing inside is reachable from another script except what it puts on `window`.
2. **The exit door is the bridge.** `window.Shelf` (object literal at 5326 with 42 keys, plus 22 properties attached afterwards: `_qs`, `_isp`, `_rd`, `_themes`, `_lib`, `_tour`, `_mus`, `_find`, `_artOf`, `_booklet`, `_pickBuild`, `_slide`, `bottomInfo`, `bottomMuseum`, `bottomCmd`, `bottomCtx`, `bottomShelves`, `bottomShortcut`, `customizeStep`, `openCustomize`, `quickMenu`, `shortcutOptions`, …) and 16 `window` globals (`BS_PAD`, `BS_TOUCH`, `BS_PINCH`, `BS_BUSY`, `BS_SINK`, `BS_INPUT_GATE`, `BS_artCard`, `BS_padInfo`, `BS_padName`, `BS_padStyleOf`, `BS_activePad`, `BS_AUTOZOOM`, `BS_FX_KEEP`, `BS_SLIDING`, `BS_CUSTOM_THEMES`, `BlackstoneMuseumRoom`). Other renderer scripts use 22 distinct `Shelf.*` props (`toast` 26 uses, `setMode` 7, `getMode` 5, `_find` 4, …).
3. **Inputs from other scripts** (read inside app.js): `Sound` 24, `Museum` 20, `Inspect3D` 14, `bsPlatform` 12, `Setup` 9, `BS_FIND` 9, `BS_STUDIO` 8, `Settings` 7, `Perf` 7, `ThemeFx` 6, `BS_TOUR` 6, `BS_LOAD` 6, `__splash` 6, `ConsoleModel` 5, `BlackstoneIA` 5, `BS_METER` 3, `BS_SYSTEMS_EXTRA`, `pdfjsLib`, `BS_WHATSNEW`, `BS_PICK`, `BS_MODAL`, `BS_READING`, `Covers`, `window.blackstone`.
4. **Load order lives in `index.html`** as classic `<script>` tags: splash, splash-start, perf, picker, mock, platform, themes-extra, songs, instrument, sound, covers, themefx, companion/tv-input, systems-extra, achgroup, bs-load, app.js. `bs-load.js` stubs `Museum`/`Inspect3D`/`Settings`/`Setup` and lazy-loads `setup.js`+`settings.js`, `vendor/three.bundle.js`+`consolefit`/`model`/`inspect3d`/`museum`, `find`, `tour`, `whatsnew`.
5. **CSP and origin.** `script-src 'self' blob:`; `index.html` is opened with `win.loadFile()`, i.e. a `file://` origin. ES modules (`import`/`export`) are blocked on `file://` by CORS, so the choices are (a) classic scripts + a shared namespace (`window.BS`), or (b) move the main window to the existing `bsfile://` scheme first (`main.js:301`, `protocol.handle('bsfile', serveFile)` at 3408) and then use real ES modules. (a) is the low-risk path: no bundler, no protocol/origin change.
6. **Packaging and loaders that name files.**
   - `package.json` `build.files` ships `renderer/**` → subfolders ship with no config change.
   - `android-app/copy-web.js` copies `renderer/` recursively, but asserts `index.html` still contains `<script src="platform.js">`, `<script src="mock.js">`, the viewport meta tag and the CSP meta tag.
   - `main.js` loads three pages by filename from `renderer/` inside `helperJob()`: `img-tools.html`, `wiiu-manual.html`, `pdf-pages.html` — moving those three requires editing `main.js`.
   - `main.js` also points at `renderer/boot.html`, `renderer/companion`, `renderer/fonts`, `renderer/app-icon.png`.

## 3. app.js is already 39 contiguous islands

Every block below is contiguous today (no interleaving), so a move is a line-range cut plus export wiring. Columns: LOC, top-level declarations, names other islands take from it (`out`), names it takes from other islands (`in`).

| proposed file | lines today | LOC | decls | out | in |
|---|---|---:|---:|---:|---:|
| `core/core.js` | 1-78 | 78 | 37 | 36 | 3 |
| `core/library.js` | 79-164 | 86 | 26 | 18 | 11 |
| `core/home.js` | 165-322 | 158 | 34 | 25 | 52 |
| `core/audio.js` | 323-352 | 30 | 13 | 9 | 9 |
| `core/art.js` | 353-389 | 37 | 12 | 8 | 10 |
| `core/shelf.js` | 390-501 | 112 | 13 | 7 | 30 |
| `core/covers.js` | 502-618 | 117 | 27 | 19 | 20 |
| `core/shelf-info.js` | 619-659 | 41 | 3 | 2 | 24 |
| `core/theme.js` | 660-786 | 127 | 29 | 13 | 18 |
| `core/tabs.js` | 787-899 | 113 | 12 | 6 | 24 |
| `core/nav.js` | 900-1035 | 136 | 24 | 15 | 40 |
| `features/details.js` | 1036-1144 | 109 | 8 | 3 | 57 |
| `features/preview.js` | 1145-1428 | 284 | 61 | 28 | 36 |
| `features/whatsnew.js` | 1429-1512 | 84 | 23 | 10 | 33 |
| `features/pickers.js` | 1513-1672 | 160 | 32 | 23 | 24 |
| `features/confirm-play.js` | 1673-1697 | 25 | 1 | 1 | 20 |
| `features/inspect.js` | 1698-1804 | 107 | 16 | 12 | 32 |
| `features/reader.js` | 1805-2140 | 336 | 69 | 33 | 41 |
| `features/insert.js` | 2141-2262 | 122 | 11 | 8 | 21 |
| `features/launch.js` | 2263-2523 | 261 | 47 | 15 | 70 |
| `features/achievements.js` | 2524-2665 | 142 | 40 | 25 | 34 |
| `features/customize.js` | 2666-2792 | 127 | 18 | 8 | 37 |
| `features/quickmenu.js` | 2793-3162 | 370 | 90 | 36 | 88 |
| `features/shuffle.js` | 3163-3290 | 128 | 18 | 11 | 41 |
| `features/museum-room.js` | 3291-3598 | 308 | 78 | 45 | 46 |
| `features/museum.js` | 3599-3719 | 121 | 18 | 13 | 87 |
| `features/tv.js` | 3720-3877 | 158 | 53 | 29 | 52 |
| `features/attract.js` | 3878-3975 | 98 | 19 | 8 | 54 |
| `input/pad-ui.js` | 3976-4234 | 259 | 52 | 21 | 127 |
| `input/pointer.js` | 4235-4311 | 77 | 3 | 2 | 40 |
| `input/gamepad.js` | 4312-4639 | 328 | 32 | 14 | 121 |
| `ui/overlays.js` | 4640-4779 | 140 | 37 | 23 | 67 |
| `core/boot-reveal.js` | 4780-4878 | 99 | 11 | 5 | 68 |
| `features/apply-ui.js` | 4879-4994 | 116 | 33 | 19 | 42 |
| `features/manage.js` | 4995-5075 | 81 | 5 | 1 | 23 |
| `features/details2.js` | 5076-5325 | 250 | 35 | 10 | 60 |
| `bridge.js` | 5326-5468 | 143 | 3 | 3 | 136 |
| `bridge-companion.js` | 5469-5593 | 125 | 4 | 1 | 105 |
| `app.js` (boot only) | 5594-5611 | 18 | 4 | 3 | 10 |

Totals: 5,611 lines, 1,051 declarations — no gaps, no overlaps.

Notable contents: `details2.js` is the v2 details layout (`DV2 = !ANDROID`, so v1 and v2 are both live and both must be maintained — `details.js` + half of `preview.js` serve v1); `quickmenu.js` (qm*+qs*) and `input/*` and `bridge*.js` are the high-coupling islands (70-136 imports each); `manage.js`, `pointer.js`, `confirm-play.js`, `shelf-info.js`, `attract.js`, `features/whatsnew.js` are the most self-contained.

## 4. The real cost: shared mutable state

- 109 top-level `let`/`var`. The primitives that get reassigned across islands: `mode` 514 references, `cfgInfo` 296, `sel` 91, `shelves` 84, `allShelves` 39, `spinT` 26, `sysIdx` 26, `inputMode` 27, `lastInputAt` 27, `flipped` 30, `spin` 31, `sysBusy` 31, `runningKind` 19, `sortBy` 16, `themeOverride` 15, `lastLib` 15, `revealedAt` 12, `pendingLib` 11, `bootDone` 4, `reshelfWanted` 4. Around 1.4k references once the big state objects are counted too (`PV` 137, `cp` 75, `slots` 70, `bp` 60, `musHeld` 60, `musRoom` 40, `qsEl` 33, `ytPick` 30, `musFit` 30, `launchFact` 29, `drag` 29, `musFind` 24, `HIST` 21).
- Everything leans on the kernel: `api` 144, `play_` 116, `back` 93, `toast` 75, `cur` 72, `curGame` 62, `st` 39, `shelfFor` 38, `isGame` 35.
- So the first step of any split is the kernel (state object + selectors + helpers) plus one mechanical rename of the primitives onto that shared object (`BS.S.mode`, `BS.S.sel`, …). Name collisions are zero today (no duplicate top-level names), which makes the rename safe to script per island.

## 5. Proposed extraction pattern (classic script, no build step)

```
renderer/core/core.js
(function () {
  "use strict";
  const BS = window.BS = window.BS || {};
  const api = BS.api = window.blackstone;
  BS.$ = id => document.getElementById(id);
  BS.safe = fn => { try { return fn(); } catch (e) { return null; } };
  const S = BS.S = { mode: "browse", sel: 0, sysIdx: 0, shelves: [], allShelves: [], slots: [], cfgInfo: null, themes: {}, PV: null, /* … */ };
  BS.cur = () => S.shelves[S.sysIdx];
  BS.curGame = () => { /* … */ };
  BS.STYLE = { /* … */ };
})();
```

```
renderer/features/tv.js
(function () {
  "use strict";
  const BS = window.BS, S = BS.S;
  const { api, $, toast, curGame, museum } = BS;
  function tvTune(first) { /* uses S.mode, BS.museum.tvPowered … */ }
  BS.tv = { tvTune, tvProgram, tvGuideOpen, tvGuideClose, tvOff };
})();
```

Rules that keep the split honest:
- One file = one IIFE = one `BS.<name>` export object; everything not exported stays private.
- Shared mutable primitives live on `BS.S`; modules read/write `S.x` (never copy a primitive into a local and expect it to stay in sync).
- Load order is declared once, in `index.html` (core → bridge-visible helpers → features → input/ui → boot), or by a small manifest script if the list gets long.
- `renderer/app.js` ends up as the boot file (order-sensitive start: fonts → cachedLibrary → boot → reveal), not a logic holder.

## 6. Phases (each one committable and testable on its own)

**Phase 0 — guardrails (no behaviour change).**
- This document.
- `scripts/check-renderer.js` (plain Node, no deps): parse each classic script's IIFE top level, resolve free identifiers against the script order in `index.html`, fail on unknown names and duplicate top-level names. Wire as `npm run check` (`scripts/` is not in `build.files`).
- Optional: `eslint` with `no-undef` + `no-unused-vars` as a devDependency (needs approval; the list would be limited to `renderer/**`).
- Run `android-app/ci/web-device-test.js` once on the untouched tree to know the green baseline (it needs Playwright installed).

**Phase 1 — kernel.** Move lines 1-78 into `core/core.js` with `BS.S` + selectors + `$`/`safe`/`api`; rename the shared primitives to `S.*` across the file in the same commit (scripted, word-boundary, verified by the checker). app.js keeps the other 38 islands. This is the only commit that touches everything.

**Phase 2 — islands, low coupling first.** Order by the `in` column: `manage`, `pointer`, `confirm-play`, `shelf-info`, `audio`, `art`, `attract`, `whatsnew`, `theme`, `tabs`, `shuffle`, `customize`, `insert`, `achievements`, `pickers`, `preview`, `reader`, `launch`, `details`, `details2`, `tv`, `museum`, `museum-room`, `boot-reveal`, `apply-ui`, `overlays`, `quickmenu`, then `pad-ui`, `gamepad`, `bridge`, `bridge-companion`. One or two islands per commit. Each commit: `node --check` on the touched files, `npm run check`, and a user smoke pass (boot → browse → details → launch a game → settings → museum).

**Phase 3 — styles.** `renderer/styles/`: `tokens.css` (single `:root`), `base.css`, `shelf.css`, `details.css`, `overlays.css`, `settings.css`, `setup.css`, `museum.css`, `themes-extra.css`. Delete the duplicate `:root`/`html`/`body` in `home.css`/`setup.css` and the duplicated `.toast`/`.clock`/`.dim`/`.brand` rules. Move state-driven colours out of JS (228 hex strings + 147 `.style.` writes in app.js) into CSS variables/classes; keep only palette tables that are genuinely data (e.g. `STYLE` per system).

**Phase 4 — the other big renderer files.**
- `settings.js` (2,919 lines, 16 sections): the extension hook `window.BS_SETPAGES` is already read by settings.js (`cpOf`, hide loop) and **nothing in the repo sets it**. Use it: `renderer/settings/pages/<page>.js` registering `{ render, hide }`, with `settings-core.js` keeping the SECTIONS machinery.
- `museum.js` (2,074 lines, 312 declarations) is 9 contiguous areas: lights/atmosphere (1-250), cards/models (251-500), unwrap/delivery (501-750), spine/cover art (751-1000), magazines/movies (1001-1250), TV (1251-1500), reading page (1501-1750), hand/sleep/frame loop (1751-2000), rows/raycast/glStats (2001-2074). Clear seam for `museum3d/*`.
- `setup.js`, `inspect3d.js`, `sound.js` — same pattern, smaller.

**Phase 5 — main.js.** 221 `handle()` IPC channels are spread over 3,400 lines with helpers in between. Split into `main/ipc/<domain>.js` (art, sounds, game, app, romm, themes, manuals, preview, library, ra, trailer, songs, emusetup, tv, archive, reading, …) that receive `{ handle, log, cfg, paths }` at init, as `main/` modules already do.

## 7. Traps (do not break these while moving files)

- `index.html` script order is the dependency graph; `app.js` reads `window.Covers` at load and `window.BS_SYSTEMS_EXTRA` right after `STYLE`, so `covers.js` and `systems-extra.js` must stay above it.
- `android-app/copy-web.js` asserts the `platform.js` and `mock.js` tags (plus viewport + CSP meta) inside `index.html`.
- `main.js` loads `renderer/img-tools.html`, `renderer/wiiu-manual.html`, `renderer/pdf-pages.html` by name; `boot.html`, `companion/`, `fonts/`, `app-icon.png` also have fixed paths in `main.js` / `main/homemenu.js`.
- CSP `script-src 'self' blob:` — no inline scripts, no cross-origin scripts, no module imports from `file://`.
- `BS_LOAD` stubs (`Museum`, `Inspect3D`, `Settings`, `Setup`) must keep the method lists in `bs-load.js` in sync with whatever a split exposes.
- `window.Shelf` is used by `settings.js`, `setup.js`, `find.js`, `mock.js`, `tour.js`, `companion/tv-input.js` (22 distinct props); keep those names stable or update the callers in the same commit.
- The user tests the app by hand; never treat "it parses" as "it works".

## 8. Open decisions

1. Incremental extraction (phases 1-2 in ~10-15 small commits) or one big move? Incremental costs more turns, keeps every step reversible.
2. Full folder move (`renderer/core|features|input|ui|styles|…`, editing `index.html`, `bs-load.js`, `main.js` helper pages) or only split app.js into `renderer/bs/` and leave CSS/HTML flat for now?
3. Add tooling (`scripts/check-renderer.js` always; `eslint` as a devDependency only with approval)?
4. Details v1 vs v2 (`DV2 = !ANDROID`): collapse to one now, or carry both through the split?
5. Do `settings.js` / `museum.js` / `main.js` in the same effort, or after `app.js` settles?
