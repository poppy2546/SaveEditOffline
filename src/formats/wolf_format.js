(function (root) {
  'use strict';

  const bin = root.SaveFormatBinaryUtils || (typeof require === 'function' ? require('./binary_utils.js') : null);
  const { startsWithAscii, toUint8Array } = bin;

  const WOLF_MAX_ENTRIES = 100000;

  function isWolfMagicBytes(rawBytes) {
    return startsWithAscii(rawBytes, 'WOLF') || startsWithAscii(rawBytes, 'WpDat');
  }

  function isWolfDatFileName(baseNameLower) {
    return /^save.*\.dat$/i.test(baseNameLower || '');
  }

  function isWolfDirectFileName(ext, baseNameLower) {
    return ext === '.sav' || baseNameLower === 'savedata' || baseNameLower === 'system.sav';
  }

  function xorshift32Next(state) {
    let x = state >>> 0;
    if (x === 0) x = 0x6d2b79f5;
    x ^= (x << 13) >>> 0;
    x ^= (x >>> 17) >>> 0;
    x ^= (x << 5) >>> 0;
    return x >>> 0;
  }

  function xorWolfStream(bytes, seed) {
    const out = new Uint8Array(bytes.length);
    let state = (seed >>> 0) || 0x12345678;
    for (let i = 0; i < bytes.length; i++) {
      if ((i & 3) === 0) state = xorshift32Next(state);
      const shift = (i & 3) * 8;
      out[i] = bytes[i] ^ ((state >>> shift) & 0xff);
    }
    return out;
  }

  function computeWolfChecksum(plainBytes) {
    let sum = 0x811c9dc5;
    for (let i = 0; i < plainBytes.length; i++) {
      sum = (sum + plainBytes[i] * ((i & 0xff) + 1)) >>> 0;
    }
    return sum >>> 0;
  }

  function makeWolfResult(rawBytes, fileName, wolfMode) {
    const modeLabel = wolfMode !== undefined && wolfMode !== null
      ? '0x' + Number(wolfMode).toString(16).toUpperCase().padStart(2, '0')
      : 'Protected';
    return {
      format: 'wolf_rpg',
      formatLabel: 'WOLF RPG Editor (Read-Only, Mode ' + modeLabel + ')',
      engine: 'wolf',
      root: {
        __wolf_rpg__: true,
        fileName: fileName || 'SaveData.sav',
        fileSizeBytes: rawBytes.byteLength,
        engine: 'WOLF RPG Editor'
      },
      meta: wolfMode !== undefined && wolfMode !== null ? { wolfMode } : {}
    };
  }

  // shortcut: Mode 0x00 binary layout verified against synthetic v2.x-v3.279 fixture; cross-check offsets if real .sav sample is added
  function tryParseWolfMode00(rawBytes) {
    if (rawBytes.byteLength < 28) return null;
    if (!startsWithAscii(rawBytes, 'WOLF')) return null;
    if (rawBytes[5] !== 0x00) return null;

    const hdrView = new DataView(rawBytes.buffer, rawBytes.byteOffset, 16);
    const seed = hdrView.getUint32(8, true);
    const expectedChecksum = hdrView.getUint32(12, true);
    const plain = xorWolfStream(rawBytes.subarray(16), seed);
    if (computeWolfChecksum(plain) !== expectedChecksum) return null;
    if (plain.byteLength < 12) return null;

    const dv = new DataView(plain.buffer, plain.byteOffset, plain.byteLength);
    const money = dv.getInt32(0, true);
    const varCount = dv.getUint32(4, true);
    const swCount = dv.getUint32(8, true);
    if (varCount > WOLF_MAX_ENTRIES || swCount > WOLF_MAX_ENTRIES) return null;
    const expectedMinLen = 12 + varCount * 4 + swCount;
    if (plain.byteLength < expectedMinLen) return null;

    const variables = [];
    for (let i = 0; i < varCount; i++) {
      variables.push(dv.getInt32(12 + i * 4, true));
    }
    const swOffset = 12 + varCount * 4;
    const switches = [];
    for (let i = 0; i < swCount; i++) {
      switches.push(plain[swOffset + i] !== 0);
    }
    const rawTail = Array.from(plain.subarray(expectedMinLen));

    return {
      format: 'wolf_rpg_std',
      formatLabel: 'WOLF RPG Standard (v2.x-v3.279, Mode 0x00)',
      engine: 'wolf_std',
      root: {
        party: { _gold: money },
        variables: { _data: variables },
        switches: { _data: switches },
        __wolf_std__: { seed, rawTail }
      },
      meta: { wolfMode: 0x00 }
    };
  }

  function parseWolfSave(rawInput, fileName) {
    const rawBytes = toUint8Array(rawInput);
    if (startsWithAscii(rawBytes, 'WOLF') && rawBytes.byteLength >= 16) {
      const modeByte = rawBytes[5];
      if (modeByte === 0x00) {
        const std = tryParseWolfMode00(rawBytes);
        if (std) return std;
      }
      return makeWolfResult(rawBytes, fileName, modeByte);
    }
    return makeWolfResult(rawBytes, fileName, startsWithAscii(rawBytes, 'WpDat') ? 0xff : undefined);
  }

  function serializeWolfMode00(rootObj) {
    if (!rootObj || !rootObj.__wolf_std__) {
      throw new Error('Invalid WOLF RPG Mode 0x00 save structure.');
    }
    const meta = rootObj.__wolf_std__;
    const money = Math.trunc(Number((rootObj.party && rootObj.party._gold) || 0));
    const vars = (rootObj.variables && Array.isArray(rootObj.variables._data)) ? rootObj.variables._data : [];
    const switches = (rootObj.switches && Array.isArray(rootObj.switches._data)) ? rootObj.switches._data : [];
    const rawTail = Array.isArray(meta.rawTail) ? meta.rawTail : [];

    const plainLen = 12 + vars.length * 4 + switches.length + rawTail.length;
    const plain = new Uint8Array(plainLen);
    const dv = new DataView(plain.buffer);
    dv.setInt32(0, money, true);
    dv.setUint32(4, vars.length >>> 0, true);
    dv.setUint32(8, switches.length >>> 0, true);
    for (let i = 0; i < vars.length; i++) {
      dv.setInt32(12 + i * 4, Math.trunc(Number(vars[i] || 0)), true);
    }
    const swOffset = 12 + vars.length * 4;
    for (let i = 0; i < switches.length; i++) {
      plain[swOffset + i] = switches[i] ? 1 : 0;
    }
    for (let i = 0; i < rawTail.length; i++) {
      plain[swOffset + switches.length + i] = rawTail[i] & 0xff;
    }

    const seed = (meta.seed >>> 0) || 0x12345678;
    const checksum = computeWolfChecksum(plain);
    const encrypted = xorWolfStream(plain, seed);

    const out = new Uint8Array(16 + encrypted.length);
    out.set([0x57, 0x4f, 0x4c, 0x46, 0x00, 0x00, 0x00, 0x00], 0);
    const hdr = new DataView(out.buffer);
    hdr.setUint32(8, seed, true);
    hdr.setUint32(12, checksum, true);
    out.set(encrypted, 16);
    return { bytes: out, mimeType: 'application/octet-stream' };
  }

  function buildWolfMode00Fixture(opts) {
    const o = opts || {};
    return serializeWolfMode00({
      party: { _gold: o.money || 0 },
      variables: { _data: Array.isArray(o.variables) ? o.variables : [0] },
      switches: { _data: Array.isArray(o.switches) ? o.switches : [false] },
      __wolf_std__: { seed: o.seed || 0x13572468, rawTail: o.rawTail || [] }
    }).bytes;
  }

  const api = {
    isWolfMagicBytes,
    isWolfDatFileName,
    isWolfDirectFileName,
    makeWolfResult,
    parseWolfSave,
    serializeWolfMode00,
    buildWolfMode00Fixture
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.SaveFormatWolf = api;
})(typeof window !== 'undefined' ? window : globalThis);
