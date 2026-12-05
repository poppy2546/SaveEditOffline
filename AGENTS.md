# SaveEditOffline — Project Rules

## Folder & File Discipline
- **Do not clutter root:** Never place temporary scripts, notes, or scratch files in the repository root. Put scripts in `scripts/`, docs in `docs/`, tests in `tests/`, and source modules in `src/`.
- **Never edit `index.html` directly:** Always edit files under `src/` (or `ruby_marshal.js`) and regenerate `index.html` with `npm run build`.
- **Module placement (`src/app/`):**
  - `src/app/core/` — shared state, UI helpers, modals, file routing, bootstrap
  - `src/app/save/` — save loaders, worker, adapters, tab renderers, presets/export
  - `src/app/db/` — database loader, bulk actions, traits, detail/editor
- **Register every source file:** Any file added under `src/app/`, `src/ui/`, or `src/styles/` must be registered in `builder_promax.js` (otherwise `build_guards.test.js` fails).

## Coding & Build Constraints
- Follow [docs/ADDING_FEATURES.md](docs/ADDING_FEATURES.md):
  - `src/app/**/*.js` files are concatenated inside a single non-strict IIFE (`(function() { ... })();`). Do not add `'use strict';`, `import`/`export`, or duplicate top-level declarations across `src/app/`.
  - Keep each `src/app/` module **<= 600 lines** (split into focused helpers before exceeding the limit).
  - Keep zero external runtime dependencies unless strictly justified; offline PWA (`sw.js`) and strict SHA-256 CSP (`builder_promax.js`, `server.js`, `functions/_middleware.js`) must remain intact.

## Verification Before Finishing
1. Run `npm run verify` (`npm run build && npm test`) after the final edit and confirm 0 failures.
2. Run `npm run package:runtime` when changing runtime files, `sw.js`, or `server.js`.
3. Check `git status -s` to ensure no untracked scratch files remain.
