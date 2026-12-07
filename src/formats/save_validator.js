(function (root) {
  'use strict';

  const MAX_VALIDATE_DEPTH = 40;
  const MAX_VALIDATE_ENTRIES = 50000;
  const INT32_MIN = -2147483648;
  const INT32_MAX = 2147483647;
  const RUBY_FIXNUM_MIN = -1073741824;
  const RUBY_FIXNUM_MAX = 1073741823;

  const GOLD_KEYS = { _gold: true, '@gold': true, gold: true };
  const LEVEL_KEYS = { _level: true, '@level': true };
  const HP_MP_KEYS = { _hp: true, _mp: true, '@hp': true, '@mp': true, '@sp': true };
  const INV_CONTAINER_KEYS = {
    _items: true, '@items': true, items: true,
    _weapons: true, '@weapons': true, weapons: true,
    _armors: true, '@armors': true, armors: true
  };

  function validateSaveData(rootObj, format, engine) {
    const errors = [];
    const warnings = [];

    if (rootObj === null || rootObj === undefined) {
      errors.push('Save data root is null or undefined.');
      return { valid: false, errors, warnings };
    }

    if (format === 'wolf_rpg' || engine === 'wolf' || rootObj.__wolf_rpg__) {
      errors.push('WOLF RPG saves are encrypted/checksummed and read-only in this editor.');
      return { valid: false, errors, warnings };
    }
    if (format === 'es3_encrypted' || rootObj.__es3_encrypted__) {
      errors.push('Encrypted .es3 file must be unlocked with a password before exporting.');
      return { valid: false, errors, warnings };
    }
    if (format === 'wolf_rpg_std' || engine === 'wolf_std') {
      const gold = rootObj.party && rootObj.party._gold;
      if (gold !== undefined && (!Number.isFinite(gold) || gold < INT32_MIN || gold > INT32_MAX)) {
        errors.push('WOLF RPG money (' + gold + ') must be within 32-bit signed integer range.');
      }
    }

    const visited = new Set();
    let entries = 0;

    function walk(val, path, keyName, parentKey, depth) {
      if (entries >= MAX_VALIDATE_ENTRIES) return;
      entries++;

      if (typeof val === 'number') {
        if (!Number.isFinite(val)) {
          errors.push('Invalid non-finite number (' + String(val) + ') at ' + path + '.');
          return;
        }
        if (keyName) {
          if ((engine === 'lsd' || format === 'rpgmaker_lsd') && (GOLD_KEYS[keyName] || LEVEL_KEYS[keyName] || HP_MP_KEYS[keyName])) {
            if (val < 0 || val > INT32_MAX) {
              errors.push('LSD BER field ' + keyName + ' (' + val + ') must be within [0..' + INT32_MAX + '] at ' + path + '.');
            }
          }
          if (GOLD_KEYS[keyName] && (val < 0 || val > 99999999)) {
            warnings.push('Gold value (' + val + ') out of normal range [0..99999999] at ' + path + '.');
          }
          if (LEVEL_KEYS[keyName] && (val < 1 || val > 99)) {
            warnings.push('Level value (' + val + ') out of normal range [1..99] at ' + path + '.');
          }
          if (HP_MP_KEYS[keyName] && (val < 0 || val > 999999)) {
            warnings.push('HP/MP value (' + val + ') out of normal range [0..999999] at ' + path + '.');
          }
        }
        if (parentKey && INV_CONTAINER_KEYS[parentKey]) {
          if ((engine === 'lsd' || format === 'rpgmaker_lsd') && (val < 0 || val > 255)) {
            errors.push('LSD item count (' + val + ') must be within uint8 range [0..255] at ' + path + '.');
          } else if (val < 0 || val > 99) {
            warnings.push('Inventory count (' + val + ') out of normal range [0..99] at ' + path + '.');
          }
        }
        if (Number.isInteger(val)) {
          if (val < INT32_MIN || val > INT32_MAX) {
            warnings.push('Integer (' + val + ') exceeds 32-bit signed range at ' + path + '.');
          } else if (engine === 'ruby' && (val < RUBY_FIXNUM_MIN || val > RUBY_FIXNUM_MAX)) {
            warnings.push('Integer (' + val + ') exceeds Ruby Fixnum range at ' + path + '.');
          }
        }
        return;
      }

      if (val === null || typeof val !== 'object') return;
      if (val instanceof Uint8Array || ArrayBuffer.isView(val)) return;
      if (depth >= MAX_VALIDATE_DEPTH) return;
      if (visited.has(val)) return;
      visited.add(val);

      if (Array.isArray(val)) {
        for (let i = 0; i < val.length; i++) {
          if (entries >= MAX_VALIDATE_ENTRIES) break;
          walk(val[i], path + '[' + i + ']', null, keyName, depth + 1);
        }
      } else {
        const keys = Object.keys(val);
        for (let i = 0; i < keys.length; i++) {
          if (entries >= MAX_VALIDATE_ENTRIES) break;
          const k = keys[i];
          const childPath = path === '$' ? k : path + '.' + k;
          walk(val[k], childPath, k, keyName, depth + 1);
        }
      }
    }

    walk(rootObj, '$', null, null, 0);

    return {
      valid: errors.length === 0,
      errors,
      warnings
    };
  }

  function verifyRoundTripBeforeExport(fileState, libs, deps) {
    try {
      if (!fileState || typeof fileState !== 'object') {
        return { ok: false, error: 'Invalid fileState passed to verifyRoundTripBeforeExport.' };
      }
      const d = deps || root.SaveFormats;
      const res = d.serializeSaveData(fileState.root, fileState.format, fileState.meta || {}, libs);
      const reparsed = d.parseSaveData(res.bytes, fileState.name || '', libs);
      const diffs = d.computeSaveDiff(fileState.root, reparsed.root);
      if (diffs.length === 0) {
        return { ok: true };
      }
      return {
        ok: false,
        error: 'Round-trip verification failed: ' + diffs.length + ' difference(s) detected (first at ' + diffs[0].path + ').',
        diffs
      };
    } catch (err) {
      return {
        ok: false,
        error: err && err.message ? err.message : String(err)
      };
    }
  }

  const api = {
    validateSaveData,
    verifyRoundTripBeforeExport
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.SaveFormatValidator = api;
})(typeof window !== 'undefined' ? window : globalThis);
