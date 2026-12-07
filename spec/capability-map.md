# Capability Map: SaveEditOffline 3-Phase Expansion

| Module id | Responsibility | Depends on |
|---|---|---|
| compare-scan | Multi-round variable comparison modes (`all`, `changed`, `increased`, `decreased`, `unchanged`) and `Old`/`Gap` display | — |
| sugarcube-es3 | Twine SugarCube 2 (LZString JSON) and Unity Easy Save 3 (`.es3` plain JSON + WebCrypto AES-CBC) parse/serialize | — |
| wolf-editable | WOLF RPG Mode `0x00` (v2.x–v3.279) decode/edit/checksum/serialize + Pro (`0x02`/`0x03`/`0xFF`) read-only split | — |

Build order: `compare-scan` → `sugarcube-es3` → `wolf-editable` (independent modules, delivered sequentially one phase at a time).
