# Spec: WOLF RPG Editable Mode (`wolf-editable`) — V1

## Objective
Split WOLF RPG `.sav` detection into Standard (Mode `0x00`, v2.x–v3.279, editable) and Protected/Pro (Mode `0x02`/`0x03`/`0xFF`, v3.31+, strictly Read-Only), implementing seeded XOR PRNG decode, variable/switch/money extraction, checksum recalculation, and round-trip verification before export.

## Prerequisites
- **CRITICAL:** Obtain or generate a verified Mode `0x00` (v2.x–v3.279) `.sav` test fixture before enabling export.

## Commands
- Build: `npm run build`
- Verify: `npm run verify`
- Package: `npm run package:runtime`

## Project Structure
- `src/formats/wolf_format.js` — Mode `0x00` vs Pro (`0x02`/`0x03`/`0xFF`) detection, PRNG decode/encode, checksum, variable/switch/money extraction
- `src/save_formats.js` — route `wolf_rpg_std` (editable) vs `wolf_rpg` (read-only)
- `src/formats/save_validator.js` — allow `wolf_rpg_std` validation; keep `wolf_rpg` (Pro) blocked
- `src/app/save/save_loader.js` — render editable adapter for `wolf_rpg_std`; keep `renderWolfRpgTab` read-only notice for Pro/Protected saves with accurate mode/version label
- `tests/unit/save_formats.test.js` — byte-accurate Mode `0x00` round-trip tests and Pro export-block tests

## Contract
1. **Header & Mode Detection (`wolf_format.js`)**:
   - Detect WOLF RPG save magic/extension, inspect version/encryption mode byte:
     - Mode `0x00` (v2.x–v3.279): `format: 'wolf_rpg_std'`, `engine: 'wolf_std'`, editable.
     - Mode `0x02` / `0x03` / `0xFF` (or `WpDat` / Pro v3.31+): `format: 'wolf_rpg'`, `engine: 'wolf'`, strictly read-only.
2. **Mode `0x00` Decode / Edit / Serialize**:
   - Bounds-checked `DataView` / `Uint8Array` reader (enforce `<= 50MB`, no out-of-bounds reads).
   - Seeded XOR PRNG stream decode from header seeds, preserving untouched binary sections verbatim so round-trip serialization + checksum recalculation is byte-accurate.
   - Extract/write Variables, Switches, and Money into an adapter-compatible structure while keeping raw untouched chunks for lossless re-serialization.
3. **Pro / Protected Guard**:
   - `validateSaveData` and `serializeSaveData` MUST reject `wolf_rpg` (Pro) saves with an explicit read-only error.

## Boundaries
- **Always:** Run `verifyRoundTripBeforeExport` before allowing export of `wolf_rpg_std`.
- **Never:** Enable export for Mode `0x02`/`0x03`/`0xFF` or unverified Mode `0x00` layouts.

## Success Criteria
- Verified Mode `0x00` `.sav` fixture round-trips byte-accurately after variable/money edits.
- Pro/Protected saves remain strictly read-only and fail export tests.
- `npm run verify` and `npm run package:runtime` pass with 0 failures.

## Open Questions
1. Do you have a real WOLF RPG v2.x–v3.279 Mode `0x00` `.sav` sample file to place in `sample/` or `tests/fixtures/`, or should we construct a synthetic Mode `0x00` fixture matching the documented WOLF RPG v2.x/v3.0 binary spec?
2. Which exact WOLF RPG v2.x–v3.279 PRNG (e.g. Xorshift/LCG seed layout) and checksum algorithm should we target if no real `.sav` fixture is provided yet?
