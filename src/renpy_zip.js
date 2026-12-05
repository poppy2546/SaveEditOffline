(function (root) {
  'use strict';

  const SIG_LOCAL = 0x04034b50;
  const SIG_CENTRAL = 0x02014b50;
  const SIG_EOCD = 0x06054b50;
  const FLAG_UTF8 = 0x0800;
  const METHOD_STORE = 0;
  const METHOD_DEFLATE = 8;

  const textEncoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
  const textDecoder = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8', { fatal: false }) : null;

  const CRC_TABLE = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    CRC_TABLE[i] = c >>> 0;
  }

  /** Compute IEEE 802.3 CRC-32 checksum. @param {Uint8Array} bytes @returns {number} */
  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function toUint8(input) {
    if (input instanceof Uint8Array) return input;
    if (typeof ArrayBuffer !== 'undefined') {
      if (input instanceof ArrayBuffer) return new Uint8Array(input);
      if (ArrayBuffer.isView(input)) return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
    }
    if (typeof input === 'string') return encodeUtf8(input);
    throw new TypeError('RenpyZip: expected Uint8Array, ArrayBuffer, or string');
  }

  function encodeUtf8(str) {
    if (textEncoder) return textEncoder.encode(str);
    if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(str, 'utf8'));
    const out = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xff;
    return out;
  }

  function decodeUtf8(bytes) {
    if (textDecoder) return textDecoder.decode(bytes);
    if (typeof Buffer !== 'undefined') return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('utf8');
    let s = '';
    for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return s;
  }

  function getPako(opts) {
    if (opts && opts.pako) return opts.pako;
    if (root && root.pako) return root.pako;
    if (typeof globalThis !== 'undefined' && globalThis.pako) return globalThis.pako;
    if (typeof require === 'function') {
      try { return require('pako'); } catch (_) { return null; }
    }
    return null;
  }

  const readU16 = (b, p) => b[p] | (b[p + 1] << 8);
  const readU32 = (b, p) => (b[p] | (b[p + 1] << 8) | (b[p + 2] << 16) | (b[p + 3] << 24)) >>> 0;
  const writeU16 = (b, p, v) => { b[p] = v & 0xff; b[p + 1] = (v >>> 8) & 0xff; };
  const writeU32 = (b, p, v) => {
    b[p] = v & 0xff; b[p + 1] = (v >>> 8) & 0xff; b[p + 2] = (v >>> 16) & 0xff; b[p + 3] = (v >>> 24) & 0xff;
  };

  function findEocd(bytes) {
    const minPos = Math.max(0, bytes.length - 65557);
    for (let i = bytes.length - 22; i >= minPos; i--) {
      if (bytes[i] === 0x50 && bytes[i + 1] === 0x4b && bytes[i + 2] === 0x05 && bytes[i + 3] === 0x06) {
        if (i + 22 + readU16(bytes, i + 20) === bytes.length) return i;
      }
    }
    throw new Error('RenpyZip: End of Central Directory not found');
  }

  /** Decompress a parsed ZIP entry into a Uint8Array and verify CRC32. */
  function decompressEntry(entry, opts) {
    const comp = entry.compressedData;
    let out;
    if (entry.method === METHOD_STORE) {
      out = comp.slice();
    } else if (entry.method === METHOD_DEFLATE) {
      const pako = getPako(opts);
      if (!pako || typeof pako.inflateRaw !== 'function') {
        throw new Error('RenpyZip: pako.inflateRaw is required to decompress deflate entries');
      }
      out = toUint8(pako.inflateRaw(comp));
    } else {
      throw new Error(`RenpyZip: unsupported compression method ${entry.method} for "${entry.name}"`);
    }
    if (!opts || opts.verifyCrc !== false) {
      const actual = crc32(out);
      if (actual !== entry.crc) {
        throw new Error(`RenpyZip: CRC32 mismatch for "${entry.name}" (expected ${entry.crc.toString(16)}, got ${actual.toString(16)})`);
      }
    }
    return out;
  }

  /**
   * Parse a ZIP archive (such as a Ren'Py .save file).
   * @param {Uint8Array|ArrayBuffer} input
   * @param {object} [opts] - { pako, lazy, verifyCrc }
   * @returns {{ entries: Array<object>, byName: Object<string, object> }}
   */
  function parse(input, opts) {
    const bytes = toUint8(input);
    if (bytes.length < 22) throw new Error('RenpyZip: buffer too small to be a ZIP archive');
    const eocdPos = findEocd(bytes);
    const totalEntries = readU16(bytes, eocdPos + 10);
    const cdSize = readU32(bytes, eocdPos + 12);
    const cdOffset = readU32(bytes, eocdPos + 16);
    if (cdOffset + cdSize > eocdPos) throw new Error('RenpyZip: invalid Central Directory bounds');

    const entries = [];
    const byName = Object.create(null);
    let pos = cdOffset;

    for (let i = 0; i < totalEntries; i++) {
      if (pos + 46 > cdOffset + cdSize || readU32(bytes, pos) !== SIG_CENTRAL) {
        throw new Error(`RenpyZip: invalid Central Directory header at ${pos}`);
      }
      const flags = readU16(bytes, pos + 8);
      const method = readU16(bytes, pos + 10);
      const modTime = readU16(bytes, pos + 12);
      const modDate = readU16(bytes, pos + 14);
      const crc = readU32(bytes, pos + 16);
      const compSize = readU32(bytes, pos + 20);
      const uncompSize = readU32(bytes, pos + 24);
      const nameLen = readU16(bytes, pos + 28);
      const extraLen = readU16(bytes, pos + 30);
      const commentLen = readU16(bytes, pos + 32);
      const localOffset = readU32(bytes, pos + 42);
      const name = decodeUtf8(bytes.subarray(pos + 46, pos + 46 + nameLen));
      pos += 46 + nameLen + extraLen + commentLen;

      if (localOffset + 30 > cdOffset || readU32(bytes, localOffset) !== SIG_LOCAL) {
        throw new Error(`RenpyZip: invalid Local File Header for "${name}" at ${localOffset}`);
      }
      const dataStart = localOffset + 30 + readU16(bytes, localOffset + 26) + readU16(bytes, localOffset + 28);
      if (dataStart + compSize > cdOffset) {
        throw new Error(`RenpyZip: entry "${name}" data exceeds archive bounds`);
      }

      const entry = {
        name, method, flags, modTime, modDate, crc, compSize, uncompSize,
        compressedData: bytes.slice(dataStart, dataStart + compSize),
        data: null,
        _origData: null
      };
      if (!opts || !opts.lazy) {
        entry.data = decompressEntry(entry, opts);
        entry._origData = entry.data;
      }
      entries.push(entry);
      byName[name] = entry;
    }

    return { entries, byName };
  }

  function prepareEntry(entry, pako) {
    const nameBytes = encodeUtf8(entry.name);
    const reuse = entry.compressedData instanceof Uint8Array &&
      !entry.modified && entry.data === entry._origData &&
      (entry.method === METHOD_STORE || entry.method === METHOD_DEFLATE);

    if (reuse) {
      return {
        nameBytes, method: entry.method, modTime: entry.modTime || 0, modDate: entry.modDate || 0,
        crc: entry.crc >>> 0, compBytes: entry.compressedData, uncompSize: entry.uncompSize >>> 0
      };
    }

    const raw = entry.data !== null && entry.data !== undefined ? toUint8(entry.data) : new Uint8Array(0);
    const crc = crc32(raw);
    let method = entry.method;
    if (method !== METHOD_STORE && method !== METHOD_DEFLATE) method = pako ? METHOD_DEFLATE : METHOD_STORE;

    let compBytes = raw;
    if (method === METHOD_DEFLATE) {
      if (!pako || typeof pako.deflateRaw !== 'function') {
        throw new Error('RenpyZip: pako.deflateRaw is required to write deflate entries');
      }
      compBytes = toUint8(pako.deflateRaw(raw));
    }
    return {
      nameBytes, method, modTime: entry.modTime || 0, modDate: entry.modDate || 0,
      crc, compBytes, uncompSize: raw.length >>> 0
    };
  }

  /**
   * Build a ZIP archive Uint8Array from an array of entry descriptors.
   * Unmodified parsed entries reuse their original compressed bytes.
   * @param {Array<object>} entries
   * @param {object} [opts] - { pako, stripSignatures }
   * @returns {Uint8Array}
   */
  function build(entries, opts) {
    const pako = getPako(opts);
    const stripSignatures = Boolean(opts && opts.stripSignatures);
    const prepared = [];
    let localTotal = 0;
    let cdTotal = 0;

    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      if (!entry || typeof entry.name !== 'string') continue;
      if (stripSignatures && entry.name === 'signatures') continue;
      const rec = prepareEntry(entry, pako);
      rec.localOffset = localTotal;
      localTotal += 30 + rec.nameBytes.length + rec.compBytes.length;
      cdTotal += 46 + rec.nameBytes.length;
      prepared.push(rec);
    }

    const out = new Uint8Array(localTotal + cdTotal + 22);
    let pos = 0;
    for (let i = 0; i < prepared.length; i++) {
      const r = prepared[i];
      writeU32(out, pos, SIG_LOCAL);
      writeU16(out, pos + 4, 20);
      writeU16(out, pos + 6, FLAG_UTF8);
      writeU16(out, pos + 8, r.method);
      writeU16(out, pos + 10, r.modTime);
      writeU16(out, pos + 12, r.modDate);
      writeU32(out, pos + 14, r.crc);
      writeU32(out, pos + 18, r.compBytes.length);
      writeU32(out, pos + 22, r.uncompSize);
      writeU16(out, pos + 26, r.nameBytes.length);
      writeU16(out, pos + 28, 0);
      out.set(r.nameBytes, pos + 30);
      out.set(r.compBytes, pos + 30 + r.nameBytes.length);
      pos += 30 + r.nameBytes.length + r.compBytes.length;
    }

    const cdStart = pos;
    for (let i = 0; i < prepared.length; i++) {
      const r = prepared[i];
      writeU32(out, pos, SIG_CENTRAL);
      writeU16(out, pos + 4, 20);
      writeU16(out, pos + 6, 20);
      writeU16(out, pos + 8, FLAG_UTF8);
      writeU16(out, pos + 10, r.method);
      writeU16(out, pos + 12, r.modTime);
      writeU16(out, pos + 14, r.modDate);
      writeU32(out, pos + 16, r.crc);
      writeU32(out, pos + 20, r.compBytes.length);
      writeU32(out, pos + 24, r.uncompSize);
      writeU16(out, pos + 28, r.nameBytes.length);
      writeU16(out, pos + 30, 0);
      writeU16(out, pos + 32, 0);
      writeU16(out, pos + 34, 0);
      writeU16(out, pos + 36, 0);
      writeU32(out, pos + 38, 0);
      writeU32(out, pos + 42, r.localOffset);
      out.set(r.nameBytes, pos + 46);
      pos += 46 + r.nameBytes.length;
    }

    writeU32(out, pos, SIG_EOCD);
    writeU16(out, pos + 4, 0);
    writeU16(out, pos + 6, 0);
    writeU16(out, pos + 8, prepared.length);
    writeU16(out, pos + 10, prepared.length);
    writeU32(out, pos + 12, cdTotal);
    writeU32(out, pos + 16, cdStart);
    writeU16(out, pos + 20, 0);
    return out;
  }

  /**
   * Rebuild a parsed Ren'Py .save archive with updated `log` bytes,
   * stripping stale `signatures` by default so Ren'Py does not reject the edited `log`.
   */
  function rebuild(parsed, newLogBytes, opts) {
    const entries = (parsed && parsed.entries ? parsed.entries : []).map(e => Object.assign({}, e));
    const logBytes = toUint8(newLogBytes);
    const method = opts && opts.method !== undefined ? opts.method : METHOD_DEFLATE;
    let foundLog = false;
    for (let i = 0; i < entries.length; i++) {
      if (entries[i].name === 'log') {
        entries[i].data = logBytes;
        entries[i].method = method;
        entries[i].modified = true;
        foundLog = true;
        break;
      }
    }
    if (!foundLog) entries.push({ name: 'log', data: logBytes, method, modified: true });
    return build(entries, { pako: opts && opts.pako, stripSignatures: !(opts && opts.keepSignatures) });
  }

  const RenpyZip = { crc32, parse, build, rebuild, decompressEntry, METHOD_STORE, METHOD_DEFLATE };
  if (typeof module !== 'undefined' && module.exports) module.exports = RenpyZip;
  root.RenpyZip = RenpyZip;
})(typeof window !== 'undefined' ? window : globalThis);
