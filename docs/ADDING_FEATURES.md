# Adding Features Guide

All editor features live under `src/` and are compiled by `builder_promax.js` into the single-file runtime `index.html`. Keep every addition modular, isolated, and verified before committing.

---

## 1. Adding a New Feature Module (`src/app/`)

- **Create a new file** in the matching domain subfolder (target **<= 600 lines** per module):
  - `src/app/core/<feature>.js` — shared state, UI helpers, modals, file routing, bootstrap
  - `src/app/save/<feature>.js` — save loaders, worker, adapters, tab renderers, presets/export
  - `src/app/db/<feature>.js` — database loader, bulk actions, traits, detail/editor
- **Follow IIFE body conventions:** `builder_promax.js` concatenates every file in `appFiles` inside a single non-strict `(function() { ... })();` block:
  - Indent top-level module declarations by 2 spaces to match existing modules.
  - Do **not** add `'use strict';`, ES `import`/`export` statements, or duplicate top-level `function`, `async function`, `const`, `let`, `var`, or `class` names across `src/app/**/*.js`.
  - Reuse shared state from `src/app/core/state.js` (`gameData`, `dbStore`, `currentDb`, `currentFile`) and helpers from `src/app/core/ui_helpers.js` (`escapeHtml`, `showToast`, `openModalOverlay`, `isSafeKey`).
- **Register in `builder_promax.js`:** Add 1 line (`'src/app/<domain>/<feature>.js'`) to the `appFiles` array in dependency order (after any modules it calls, before `src/app/core/bootstrap.js`).

---

## 2. Placing UI Partials & Styles (`src/ui/` and `src/styles/`)

| Asset Type | Directory | Registration in `builder_promax.js` |
| :--- | :--- | :--- |
| **HTML panels / modals** | `src/ui/<partial>.html` | Add 1 line to `uiFiles` (`src/ui/head.html` is loaded via `readSrc`) |
| **Stylesheets** | `src/styles/<sheet>.css` | Add 1 line to `styleFiles` |

Every file under `src/app/`, `src/ui/`, and `src/styles/` must be registered in `builder_promax.js`. Unreferenced files fail the Orphan File Guard in `tests/unit/build_guards.test.js`.

---

## 3. Verification & Runtime Packaging

Run the build, unit guards, full test pyramid, and runtime packager after every feature change:

```bash
# Run unit tests + Duplicate Symbol Guard + Orphan File Guard
npm run test:unit

# Rebuild index.html, sync CSP hashes, and run all tests (Unit + Integration + E2E)
npm run verify

# Stage strictly the 11 runtime files into dist/runtime/ and verify the manifest
npm run package:runtime
```

### Runtime Boundary Checklist
1. `npm run verify` exits `0` with zero failed or skipped tests (`index.html`, `server.js`, and `functions/_middleware.js` CSP hashes stay synced).
2. `npm run package:runtime` exits `0` and stages strictly the **11 runtime files** into `dist/runtime/`:
   `server.js`, `run-server.bat`, `index.html`, `favicon.svg`, `manifest.webmanifest`, `sw.js`, `privacy.html`, `terms.html`, `assets/system.css`, `assets/layout/layout.css`, `assets/system.js`.
3. `.gitattributes` keeps `export-ignore` on `/docs`, `/docs/**`, `/src`, `/src/**`, and `/tests` so release ZIPs (`git archive`) never ship source, test, or documentation files.
