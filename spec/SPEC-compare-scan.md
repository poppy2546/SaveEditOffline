# Spec: Unknown Value Scan & Gap View (`compare-scan`) — V1

## Objective
Extend the `Compare save` workflow in the Variables tab so users can narrow down unknown variable IDs across multiple save snapshots (Cheat Engine style) using comparison modes (`all`, `changed`, `increased`, `decreased`, `unchanged`) and see `Old` and numeric `Gap` (`current - old`) values inline.

## Commands
- Build: `npm run build`
- Unit & full test suite: `npm run verify`
- Runtime package: `npm run package:runtime`

## Project Structure
- `src/ui/save-editor.html` — `#vars-compare-mode` `<select>` next to `#btn-compare-save-vars`
- `src/app/save/save_loader.js` — `compareBaseline` state initialization, multi-round narrowing, clear handler
- `src/app/save/save_tabs.js` — `renderVariablesTab` filtering by mode + rendering `Old` and `Gap`
- `tests/unit/` — unit tests for comparison filtering, `Gap` calculation, and multi-round narrowing

## Code Style & Constraints
- All `src/app/**/*.js` run inside a single non-strict IIFE (`<= 600` lines per file, no `import`/`export`, no `'use strict';`).
- Escape all rendered strings with `escapeHtml(...)`.

## Contract
1. **UI Controls (`src/ui/save-editor.html`)**:
   - Add `<select id="vars-compare-mode" class="toolbar-select" aria-label="Comparison filter mode">` next to `#btn-compare-save-vars` with options: `all`, `changed` (default), `increased`, `decreased`, `unchanged`.
2. **State (`compareBaseline` in `save_loader.js`)**:
   - Shape: `{ fileName: string, vars: Array, switches: Array, matchedIds: Set<number> | null, round: number }`.
   - On first comparison, `round = 1`, `matchedIds = null` (or populated from the initial mode filter).
   - On subsequent comparisons while `compareBaseline` is active, compute the new matching variable IDs against the new baseline and intersect with the previous `matchedIds` set (`round++`), preserving narrowed candidates until `#btn-clear-compare-vars` is clicked or a new main save is loaded.
3. **Filtering & Display (`renderVariablesTab` in `save_tabs.js`)**:
   - Pure helper (testable in Node unit tests) evaluates `(val, baseVal, mode)`:
     - `all`: include all variables (respecting search query / non-zero toggle as applicable).
     - `changed`: `(val ?? 0) !== (baseVal ?? 0)`
     - `increased`: `Number(val) > Number(baseVal ?? 0)` (only when both are finite numbers)
     - `decreased`: `Number(val) < Number(baseVal ?? 0)` (only when both are finite numbers)
     - `unchanged`: `(val ?? 0) === (baseVal ?? 0)`
   - When `compareBaseline` is active, display `Old: <baseVal>` and numeric `Gap: <+/-diff>` (when both `val` and `baseVal ?? 0` are finite numbers).

## Boundaries
- **Always:** Keep `save_loader.js` and `save_tabs.js` `<= 600` lines; enforce 50MB limit on comparison file input.
- **Never:** Modify `index.html` directly; break existing `switches-filter` (`diff` mode).

## Success Criteria
- `increased`, `decreased`, `unchanged`, `changed`, `all` filters and multi-round narrowing pass unit tests.
- `Old` and `Gap` render safely in `renderVariablesTab`.
- `npm run verify` and `npm run package:runtime` pass with 0 failures.

## Open Questions
1. In `all` mode while `compareBaseline` is active, should it show all variables (ignoring `Non-zero only`) or respect `Non-zero only`?
2. On round 2+ narrowing, should `matchedIds` intersect `(currentSave vs newBaseline)` with previous `matchedIds`, or `(previousBaseline vs newBaseline)`?
