(function (root) {
  'use strict';

  const MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB
  const LSD_HEADER = new Uint8Array([
    0x0b, 0x4c, 0x63, 0x66, 0x53, 0x61, 0x76, 0x65, 0x44, 0x61, 0x74, 0x61 // \x0BLcfSaveData
  ]);

  const textEncoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
  const textDecoderUtf8 = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8', { fatal: false, ignoreBOM: true }) : null;
  const textDecoderUtf8Fatal = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }) : null;

  function toUint8Array(input) {
    if (input === null || input === undefined) {
      return new Uint8Array(0);
    }
    if (input instanceof Uint8Array) {
      return input;
    }
    if (typeof ArrayBuffer !== 'undefined' && input instanceof ArrayBuffer) {
      return new Uint8Array(input);
    }
    if (typeof ArrayBuffer !== 'undefined' && ArrayBuffer.isView(input)) {
      return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
    }
    if (typeof input === 'string') {
      return utf8Encode(input);
    }
    throw new Error('Unsupported input type for save data.');
  }

  function utf8Encode(str) {
    if (textEncoder) {
      return textEncoder.encode(str);
    }
    if (typeof Buffer !== 'undefined') {
      const buf = Buffer.from(str, 'utf8');
      return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    }
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c < 0x80) {
        out.push(c);
      } else if (c < 0x800) {
        out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      } else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        const c2 = str.charCodeAt(++i);
        const cp = 0x10000 + (((c & 0x3ff) << 10) | (c2 & 0x3ff));
        out.push(
          0xf0 | (cp >> 18),
          0x80 | ((cp >> 12) & 0x3f),
          0x80 | ((cp >> 6) & 0x3f),
          0x80 | (cp & 0x3f)
        );
      } else {
        out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      }
    }
    return new Uint8Array(out);
  }

  function utf8Decode(bytes, fatal) {
    if (fatal && textDecoderUtf8Fatal) {
      return textDecoderUtf8Fatal.decode(bytes);
    }
    if (!fatal && textDecoderUtf8) {
      return textDecoderUtf8.decode(bytes);
    }
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('utf8');
    }
    let s = '';
    for (let i = 0; i < bytes.length; i++) {
      s += String.fromCharCode(bytes[i]);
    }
    return s;
  }

  function stripBom(str) {
    if (str.length > 0 && str.charCodeAt(0) === 0xfeff) {
      return { text: str.slice(1), hasBom: true };
    }
    return { text: str, hasBom: false };
  }

  function bytesToBase64(bytes) {
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');
    }
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const sub = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
      binary += String.fromCharCode.apply(null, sub);
    }
    return btoa(binary);
  }

  function base64ToBytes(b64) {
    const clean = b64.replace(/\s+/g, '');
    if (clean.length === 0 || clean.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(clean)) {
      throw new Error('Invalid Base64 string.');
    }
    if (typeof Buffer !== 'undefined') {
      const buf = Buffer.from(clean, 'base64');
      return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    }
    const binary = atob(clean);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  }

  function resolveLibs(libs) {
    const src = libs || {};
    return {
      pako: src.pako || (root && root.pako) || null,
      LZString: src.LZString || (root && root.LZString) || null,
      RubyMarshal: src.RubyMarshal || (root && root.RubyMarshal) || null,
      RenpyZip: src.RenpyZip || (root && root.RenpyZip) || null,
      RenpyPickleDecode: src.RenpyPickleDecode || (root && root.RenpyPickleDecode) || null,
      RenpyPickleEncode: src.RenpyPickleEncode || (root && root.RenpyPickleEncode) || null
    };
  }

  function getBaseName(fileName) {
    if (!fileName) return '';
    const parts = String(fileName).split(/[\\/]/);
    return parts[parts.length - 1] || '';
  }

  function getExt(fileName) {
    const base = getBaseName(fileName).toLowerCase();
    const dot = base.lastIndexOf('.');
    return dot >= 0 ? base.slice(dot) : '';
  }

  function startsWithBytes(bytes, prefix) {
    if (bytes.length < prefix.length) return false;
    for (let i = 0; i < prefix.length; i++) {
      if (bytes[i] !== prefix[i]) return false;
    }
    return true;
  }

  function startsWithAscii(bytes, str) {
    if (bytes.length < str.length) return false;
    for (let i = 0; i < str.length; i++) {
      if (bytes[i] !== str.charCodeAt(i)) return false;
    }
    return true;
  }

  function isZlibMagic(bytes) {
    if (bytes.length < 2 || bytes[0] !== 0x78) return false;
    const b1 = bytes[1];
    return b1 === 0x01 || b1 === 0x5e || b1 === 0x9c || b1 === 0xda;
  }

  function isGzipMagic(bytes) {
    return bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
  }

  function detectJsonMeta(noBomText, hasBom) {
    const pretty = noBomText.includes('\n');
    let indent = 2;
    if (pretty) {
      const m = noBomText.match(/\n([ \t]+)"/);
      if (m) {
        indent = m[1].startsWith('\t') ? '\t' : m[1].length;
      }
    }
    return { pretty, indent, hasBom: !!hasBom };
  }

  function concatUint8Arrays(arrays) {
    let total = 0;
    for (let i = 0; i < arrays.length; i++) total += arrays[i].length;
    const out = new Uint8Array(total);
    let offset = 0;
    for (let i = 0; i < arrays.length; i++) {
      out.set(arrays[i], offset);
      offset += arrays[i].length;
    }
    return out;
  }

  function uint8Equal(a, b) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }

  function arraysShallowEqual(a, b) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }

  function objectsShallowEqual(a, b) {
    const ka = Object.keys(a);
    const kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    for (let i = 0; i < ka.length; i++) {
      const k = ka[i];
      if (a[k] !== b[k]) return false;
    }
    return true;
  }

  function readBer(bytes, state) {
    let val = 0;
    let count = 0;
    while (true) {
      if (state.pos >= bytes.length) {
        throw new Error('Corrupt .lsd file: unexpected end of data while reading BER integer.');
      }
      const b = bytes[state.pos++];
      count++;
      if (count > 5) {
        throw new Error('Corrupt .lsd file: BER integer exceeds 5 bytes.');
      }
      val = val * 128 + (b & 0x7f);
      if ((b & 0x80) === 0) break;
    }
    return val;
  }

  function encodeBer(value) {
    let n = Math.max(0, Math.floor(Number(value) || 0)) >>> 0;
    if (n === 0) return new Uint8Array([0]);
    const parts = [n & 0x7f];
    n = Math.floor(n / 128);
    while (n > 0) {
      parts.push((n & 0x7f) | 0x80);
      n = Math.floor(n / 128);
    }
    parts.reverse();
    return new Uint8Array(parts);
  }

  function decodeBerSingle(bytes) {
    const state = { pos: 0 };
    return readBer(bytes, state);
  }

  const api = {
    MAX_FILE_BYTES,
    LSD_HEADER,
    toUint8Array,
    utf8Encode,
    utf8Decode,
    stripBom,
    bytesToBase64,
    base64ToBytes,
    resolveLibs,
    getBaseName,
    getExt,
    startsWithBytes,
    startsWithAscii,
    isZlibMagic,
    isGzipMagic,
    detectJsonMeta,
    concatUint8Arrays,
    uint8Equal,
    arraysShallowEqual,
    objectsShallowEqual,
    readBer,
    encodeBer,
    decodeBerSingle
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.SaveFormatBinaryUtils = api;
})(typeof window !== 'undefined' ? window : globalThis);
