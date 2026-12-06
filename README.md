# Universal RPG Maker & Ren'Py Save Editor

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Privacy: 100% Client-Side](https://img.shields.io/badge/Privacy-100%25%20Client--Side-brightgreen.svg)](#privacy--security)
[![Live App](https://img.shields.io/badge/Live%20App-Cloudflare%20Pages-c9a45a.svg)](https://universal-rpg-save-editor.pages.dev/)
[![Offline PWA](https://img.shields.io/badge/Offline-PWA%20Ready-informational.svg)](#quick-start)

[![Download Project ZIP](https://img.shields.io/badge/Download_Project-SaveEditOffline--main.zip-c9a45a?style=for-the-badge&logo=github&logoColor=0c0a08)](https://github.com/poppy2546/SaveEditOffline/archive/refs/heads/main.zip)

A **100% client-side, offline-capable** web workbench for inspecting and editing **RPG Maker**, **Ren'Py**, and **JSON/XML/Compressed** save files plus RPG Maker JSON database tables directly in browser memory. Zero server uploads, zero tracking, with built-in diff review and `.bak` recovery.

- **Live Web App:** https://universal-rpg-save-editor.pages.dev/
- **Direct Download (.zip):** [Download SaveEditOffline-main.zip](https://github.com/poppy2546/SaveEditOffline/archive/refs/heads/main.zip)

---

## Quick Start

### 1. Use Online or Install as Offline App (Recommended)
1. Open **https://universal-rpg-save-editor.pages.dev/** in Chrome, Edge, or any modern browser.
2. Click **`Install Offline App`** (or your browser's **Install App** icon) to cache it for **100% offline** use.

### 2. Run Locally (Zero `npm install` Needed)
1. Download and extract **[SaveEditOffline-main.zip](https://github.com/poppy2546/SaveEditOffline/archive/refs/heads/main.zip)** (contains only the 11 runtime files).
2. Install [Node.js](https://nodejs.org/), then double-click **`run-server.bat`** (or run `node server.js`).
3. Open `http://localhost:3000/` (change port with `PORT=3001 node server.js`).

> **Note:** Opening `index.html` directly via `file://` is blocked by browser CORS rules. Use the PWA or `node server.js`.

<details>
<summary>Developer / Runtime-Only Git Clone Commands</summary>

- **Runtime-only clone (11 files, no `npm install`):**
  ```bash
  git clone --branch runtime --single-branch --depth 1 https://github.com/poppy2546/SaveEditOffline.git
  cd SaveEditOffline
  node server.js
  ```
- **Full developer setup (for building `index.html` & running tests):**
  ```bash
  git clone https://github.com/poppy2546/SaveEditOffline.git
  cd SaveEditOffline
  npm install
  npm start
  ```

</details>

---

## Supported Formats

| Engine / Type | Extensions | Format | Support |
| :--- | :--- | :--- | :--- |
| **RPG Maker MZ** | `.rmmzsave` | Pako Deflate (text & binary) | Full Read / Write |
| **RPG Maker MV** | `.rpgsave` | LZ-String Base64 | Full Read / Write |
| **RPG Maker VX Ace / VX / XP** | `.rvdata2`, `.rvdata`, `.rxdata` | Ruby Marshal 4.8 binary | Full Read / Write |
| **RPG Maker 2000 / 2003** | `.lsd` | LCF binary chunks | Full Read / Write |
| **Ren'Py** | `.save` | ZIP + Python Pickle (Protocol 2 & 5) | Full Read / Write |
| **Generic Saves** | `.json`, `.gz`, `.xml`, Base64 / Zlib | Auto-detected | Full Read / Write |
| **Database Tables** | `Weapons`, `Armors`, `Items`, `Skills`, `Enemies`, `Classes`, `Actors`, `States`, `System` | JSON (+ `IconSet.png` icons) | Multi-file Read / Write |
| **WOLF RPG Editor** | `.sav` | Binary header | Header Inspection |

---

## Key Features

### Save Editor
- **RPG Maker Visual Tabs:** Characters (stats, EXP, skills, status cure, `Map ID / X / Y`), Inventory, Weapons, Armors, Variables, Switches, Data Files (`.json`), and Raw Property Tree.
- **Ren'Py `.save` Support:** Decodes and re-encodes ZIP + Pickle (Protocol 2 & 5) saves, with quick-edit cards for characters, affection/points, flags, and variable filtering.
- **Game Folder & IconSet Support:** Drop your game folder (or click `Select Game Folder`) to auto-load `Items.json`, `Weapons.json`, `Armors.json`, `Skills.json`, `States.json`, `System.json`, and `IconSet.png` sprites.
- **Per-Game Profile Cache (`IndexedDB`):** Caches loaded reference data per game (`versionId` + `gameTitle`) and auto-switches or clears old data when you open a save from a different game.
- **Save Diff & Safety:** Compare two saves to spot changed Variables/Switches, review every edit in `Review Diff` with per-row `Revert`, and auto-download a `.bak` backup on export.
- **Quick Presets:** Gold (`+10K`, `+100K`, `Max 9.9M`), `Full Restore (HP/MP)`, `Cure States`, `Max All Stats (9999)`, `Safe Unlock` (skips quest/dummy items), and `Ctrl+Shift+G`.
- **Japanese & MTool Decoder:** Offline decoding for RPG Maker traits/effects/note tags and 260+ Japanese RPG terms, plus MTool `translation.json` import.

### Database Modder
- **Folder & Multi-File Drop:** Drop your game folder or multiple `.json` tables at once with schema-based auto-detection.
- **Clean List & Full Trait Labels:** Filters out `(Unnamed)` and separator/dummy entries by default, and decodes standard RPG Maker trait codes (including Attack Speed, Element/State rates, Dual Wield, Party Abilities).
- **Batch Presets & Exports:** Max stats, zero price/weight, infinite items, 0 MP/TP, 100% drops, per-entry revert, and `Download All Modified`.

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl+S` / `Cmd+S` | Download edited Save or active Database `.json` |
| `/` | Focus search filter in active tab or Database Modder |
| `Esc` | Clear active search filter or close modals |
| `Ctrl+Shift+G` | Apply `Max All Party & Inventory` (Save Editor) |

---

## Privacy & Security

- **100% Client-Side:** All parsing, decompression, Ruby Marshal / Ren'Py Pickle codecs, and JSON edits run locally in browser memory.
- **Zero Uploads:** Save files and game data never leave your device.
- **Strict CSP:** Enforces `default-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`, and SHA-256 script hashes synced across `index.html`, `server.js`, and `functions/_middleware.js`.

---

## Project Structure & Development

- **`src/app/`** — Modular editor engine (`core/`, `save/`, `db/`) concatenated into `index.html` by `builder_promax.js`
- **`src/ui/` & `src/styles/`** — HTML partials and CSS tokens/themes
- **`src/formats/`, `src/save_formats.js`, `src/renpy_*.js`, `ruby_marshal.js`** — Save format codecs
- **`scripts/package-runtime.js`** — Stages the 11 standalone runtime files into `dist/runtime/`
- **`tests/`** — Unit, integration, E2E HTTP, and build-guard test pyramid

```bash
npm run build            # Rebuild index.html and sync CSP hashes
npm run package:runtime  # Stage 11 runtime-only files into dist/runtime/
npm run verify           # Build + run full test pyramid (unit, integration, E2E)
```

---

## Contributing

Issues and pull requests are welcome on the [issues page](https://github.com/poppy2546/SaveEditOffline/issues).

1. Fork the repository and create a branch (`git checkout -b feature/my-change`)
2. Edit source files under `src/` (never edit `index.html` directly) and run `npm run verify`
3. Open a Pull Request

---

## License

Distributed under the MIT License. See [LICENSE](LICENSE) for details.
