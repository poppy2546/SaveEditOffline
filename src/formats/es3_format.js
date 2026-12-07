(function (root) {
  'use strict';

  const bin = root.SaveFormatBinaryUtils || (typeof require === 'function' ? require('./binary_utils.js') : null);
  const { toUint8Array, utf8Encode, utf8Decode, stripBom, isGzipMagic, detectJsonMeta } = bin;

  function normalizeEs3Json(str) {
    // Easy Save 3 serializes Dictionary<int, T> with unquoted numeric keys (e.g. {501:13,502:23}).
    let out = '';
    let i = 0;
    const n = str.length;
    while (i < n) {
      const ch = str[i];
      if (ch === '"') {
        out += ch;
        i++;
        while (i < n) {
          const c = str[i];
          out += c;
          if (c === '\\') {
            if (i + 1 < n) out += str[++i];
          } else if (c === '"') {
            i++;
            break;
          }
          i++;
        }
        continue;
      }
      if (ch === '{' || ch === ',') {
        out += ch;
        i++;
        while (i < n && (str[i] === ' ' || str[i] === '\t' || str[i] === '\r' || str[i] === '\n')) {
          out += str[i++];
        }
        if (i < n && (str[i] === '-' || (str[i] >= '0' && str[i] <= '9'))) {
          let j = i;
          if (str[j] === '-') j++;
          const numStart = j;
          while (j < n && str[j] >= '0' && str[j] <= '9') j++;
          if (j > numStart) {
            let k = j;
            while (k < n && (str[k] === ' ' || str[k] === '\t' || str[k] === '\r' || str[k] === '\n')) k++;
            if (k < n && str[k] === ':') {
              out += '"' + str.slice(i, j) + '"';
              i = j;
              continue;
            }
          }
        }
        continue;
      }
      out += ch;
      i++;
    }
    return out;
  }

  function safeJsonParse(str) {
    const normalized = normalizeEs3Json(str);
    return JSON.parse(normalized, (k, v) => {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') return undefined;
      return v;
    });
  }

  function getWebCrypto() {
    if (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.subtle) {
      return globalThis.crypto;
    }
    if (typeof require === 'function') {
      try {
        const nodeCrypto = require('crypto');
        if (nodeCrypto && nodeCrypto.webcrypto && nodeCrypto.webcrypto.subtle) {
          return nodeCrypto.webcrypto;
        }
      } catch (_) {
        // ignore
      }
    }
    return null;
  }

  async function deriveEs3AesKey(cryptoObj, password, iv, usage) {
    const keyMaterial = await cryptoObj.subtle.importKey(
      'raw',
      utf8Encode(String(password || '')),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );
    return cryptoObj.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: iv,
        iterations: 100,
        hash: 'SHA-1'
      },
      keyMaterial,
      { name: 'AES-CBC', length: 128 },
      false,
      [usage]
    );
  }

  function parseEs3Sync(rawBytes, fileName) {
    const bytes = toUint8Array(rawBytes);
    let decoded = null;
    try {
      decoded = utf8Decode(bytes, true);
    } catch (_) {
      decoded = null;
    }

    if (decoded !== null) {
      const { text: noBom, hasBom } = stripBom(decoded);
      const trimmed = noBom.trim();
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        try {
          const parsed = safeJsonParse(noBom);
          if (parsed !== null && typeof parsed === 'object') {
            return {
              root: parsed,
              format: 'es3_json',
              formatLabel: 'Unity Easy Save 3 (.es3)',
              engine: 'generic',
              meta: detectJsonMeta(noBom, hasBom)
            };
          }
        } catch (e) {
          throw new Error('Corrupt .es3 JSON file: ' + (e && e.message ? e.message : String(e)));
        }
      }
    }

    // Encrypted .es3: 16-byte IV + 16-byte-aligned AES-CBC ciphertext
    if (bytes.byteLength > 16 && (bytes.byteLength - 16) % 16 === 0) {
      return {
        root: {
          __es3_encrypted__: true,
          fileName: fileName || 'SaveFile.es3',
          fileSizeBytes: bytes.byteLength,
          rawBytes: bytes
        },
        format: 'es3_encrypted',
        formatLabel: 'Unity Easy Save 3 (Encrypted .es3)',
        engine: 'generic',
        meta: { encrypted: true }
      };
    }

    throw new Error('Corrupt .es3 file: neither valid JSON nor valid AES-CBC block payload.');
  }

  async function decryptEs3Bytes(rawInput, password, pako) {
    const bytes = toUint8Array(rawInput);
    if (bytes.byteLength <= 16 || (bytes.byteLength - 16) % 16 !== 0) {
      throw new Error('Corrupt encrypted .es3 payload.');
    }
    const cryptoObj = getWebCrypto();
    if (!cryptoObj) {
      throw new Error('WebCrypto subtle API is required to decrypt .es3 files.');
    }
    const iv = bytes.slice(0, 16);
    const ciphertext = bytes.slice(16);
    const key = await deriveEs3AesKey(cryptoObj, password, iv, 'decrypt');

    let plainBuf;
    try {
      plainBuf = await cryptoObj.subtle.decrypt({ name: 'AES-CBC', iv }, key, ciphertext);
    } catch (_) {
      throw new Error('Failed to decrypt .es3 file (wrong password or corrupt ciphertext).');
    }

    const plainBytes = new Uint8Array(plainBuf);
    let text;
    let wasGzip = false;
    if (isGzipMagic(plainBytes)) {
      if (!pako) throw new Error('pako library is required to decompress Gzipped .es3 payload.');
      text = pako.ungzip(plainBytes, { to: 'string' });
      wasGzip = true;
    } else {
      text = utf8Decode(plainBytes, true);
    }

    const { text: noBom, hasBom } = stripBom(text);
    const parsed = safeJsonParse(noBom);
    if (parsed === null || typeof parsed !== 'object') {
      throw new Error('Decrypted .es3 payload is not a JSON object or array.');
    }
    const meta = detectJsonMeta(noBom, hasBom);
    meta.encrypted = true;
    meta.gzip = wasGzip;

    return {
      root: parsed,
      format: 'es3_json',
      formatLabel: 'Unity Easy Save 3 (Decrypted .es3)',
      engine: 'generic',
      meta
    };
  }

  async function encryptEs3Bytes(jsonStr, password, pako, useGzip) {
    const cryptoObj = getWebCrypto();
    if (!cryptoObj) {
      throw new Error('WebCrypto subtle API is required to encrypt .es3 files.');
    }
    let payloadBytes;
    if (useGzip) {
      if (!pako) throw new Error('pako library is required to compress .es3 payload.');
      payloadBytes = toUint8Array(pako.gzip(String(jsonStr)));
    } else {
      payloadBytes = utf8Encode(String(jsonStr));
    }
    const iv = new Uint8Array(16);
    cryptoObj.getRandomValues(iv);
    const key = await deriveEs3AesKey(cryptoObj, password, iv, 'encrypt');
    const cipherBuf = await cryptoObj.subtle.encrypt({ name: 'AES-CBC', iv }, key, payloadBytes);
    const cipherBytes = new Uint8Array(cipherBuf);

    const out = new Uint8Array(16 + cipherBytes.byteLength);
    out.set(iv, 0);
    out.set(cipherBytes, 16);
    return out;
  }

  const api = {
    parseEs3Sync,
    decryptEs3Bytes,
    encryptEs3Bytes
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.SaveFormatEs3 = api;
})(typeof window !== 'undefined' ? window : globalThis);
