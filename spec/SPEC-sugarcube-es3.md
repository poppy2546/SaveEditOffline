# Spec: Twine SugarCube 2 & Unity Easy Save 3 (`sugarcube-es3`) — V1

## Objective
Add parse, validate, and round-trip serialize support for Twine SugarCube 2 save files and Unity Easy Save 3 (`.es3`) files (plain JSON immediately; optional password decryption/re-encryption for AES-CBC encrypted `.es3` using `crypto.subtle`).

## Commands
- Build: `npm run build`
- Verify: `npm run verify`
- Package: `npm run package:runtime`

## Project Structure
- `src/formats/sugarcube_format.js` — SugarCube 2 detection, parse, serialize
- `src/formats/es3_format.js` — `.es3` plain JSON + AES-CBC WebCrypto helpers
- `src/save_formats.js` — integrate SugarCube 2 & `.es3` into `parseSaveData` / `serializeSaveData`
- `src/formats/save_validator.js` — validation & round-trip checks
- `builder_promax.js` — register `src/formats/sugarcube_format.js` and `src/formats/es3_format.js` in `saveFormatBundleCode`
- `tests/unit/save_formats.test.js` — round-trip and malformed-input unit tests

## Contract
1. **SugarCube 2 (`sugarcube_format.js`)**:
   - **Detection:** Text payload (or `.save` / `.tws` / `.json` / `.txt` when not ZIP/Ruby/JSON) that `LZString.decompressFromBase64(trimmed)` decodes to JSON containing `state.history` (array) or `id` + `delta` (SugarCube 2 save object).
   - **Parse:** Returns `{ root: parsed, format: 'sugarcube2', formatLabel: 'Twine SugarCube 2', engine: 'generic', meta: {} }`.
   - **Serialize:** `LZString.compressToBase64(JSON.stringify(rootObj))` as UTF-8 bytes.
2. **Unity Easy Save 3 (`es3_format.js`)**:
   - **Plain JSON `.es3`:** Extension `.es3` whose UTF-8 (BOM-stripped) text parses as JSON object/array. Returns `{ root: parsed, format: 'es3_json', formatLabel: 'Unity Easy Save 3 (.es3)', engine: 'generic', meta: detectJsonMeta(...) }`. Round-trips via `serializeJsonWithMeta`.
   - **Encrypted `.es3`:** Extension `.es3` that is not valid UTF-8 JSON and has length `> 16` bytes (16-byte IV + AES-CBC ciphertext, multiple of 16 bytes).
     - `parseSaveData` (synchronous) returns a locked placeholder or throws/marks `meta.encrypted = true` so `save_loader.js` prompts the user for the password and calls async `decryptEs3(rawBytes, password, pako)` using `globalThis.crypto.subtle` (PBKDF2-HMAC-SHA1, 100 iterations, salt = 16-byte IV, AES-CBC 128-bit, optional Gzip inflate).
     - Re-encryption on export uses a fresh random 16-byte IV (`crypto.getRandomValues`) + stored password in memory only (never persisted).

## Boundaries
- **Always:** Enforce 50MB max file size, guard against prototype-polluting keys (`__proto__`, `constructor`, `prototype`), and use zero external crypto libraries.
- **Never:** Persist user passwords to `localStorage`/`sessionStorage`; edit `index.html` directly.

## Success Criteria
- SugarCube 2 round-trip and malformed-input tests pass in `tests/unit/save_formats.test.js`.
- Plain `.es3` round-trip and AES-CBC encrypted `.es3` (WebCrypto) decrypt/encrypt round-trip + wrong-password/malformed tests pass.
- `npm run verify` and `npm run package:runtime` pass with 0 failures.

## Open Questions
1. For encrypted `.es3`: confirm Easy Save 3's exact KDF parameters (PBKDF2-HMAC-SHA1, 100 iterations, salt = 16-byte IV, 128-bit AES-CBC, optional Gzip inside).
2. Should `parseSaveData` return a `{ format: 'es3_encrypted', root: { __es3_encrypted__: true, ... } }` descriptor that `save_loader.js` unlocks via modal/prompt, keeping `parseSaveData` synchronous for all existing callers?
