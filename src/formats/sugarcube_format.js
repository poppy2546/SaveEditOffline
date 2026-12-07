(function (root) {
  'use strict';

  const bin = root.SaveFormatBinaryUtils || (typeof require === 'function' ? require('./binary_utils.js') : null);
  const { utf8Encode, utf8Decode, stripBom } = bin;

  function safeJsonParse(str) {
    return JSON.parse(str, (k, v) => {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') return undefined;
      return v;
    });
  }

  function isSugarCubePayload(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
    if (obj.state && typeof obj.state === 'object' && Array.isArray(obj.state.history)) return true;
    if (typeof obj.id === 'string' && obj.state && typeof obj.state === 'object' && obj.state.delta && typeof obj.state.delta === 'object') return true;
    if (typeof obj.id === 'string' && obj.delta && typeof obj.delta === 'object') return true;
    return false;
  }

  function tryParseSugarCube(rawBytes, LZString) {
    if (!LZString || typeof LZString.decompressFromBase64 !== 'function') return null;
    let text;
    try {
      text = stripBom(utf8Decode(rawBytes, true)).text.trim();
    } catch (_) {
      return null;
    }
    if (!text || text.startsWith('{') || text.startsWith('[') || text.startsWith('<')) return null;

    let decompressed;
    try {
      decompressed = LZString.decompressFromBase64(text);
    } catch (_) {
      return null;
    }
    if (!decompressed || typeof decompressed !== 'string') return null;
    const trimmed = decompressed.trim();
    if (!trimmed.startsWith('{')) return null;

    let parsed;
    try {
      parsed = safeJsonParse(trimmed);
    } catch (_) {
      return null;
    }
    if (!isSugarCubePayload(parsed)) return null;

    return {
      root: parsed,
      format: 'sugarcube2',
      formatLabel: 'Twine SugarCube 2',
      engine: 'generic',
      meta: {}
    };
  }

  function serializeSugarCube(rootObj, LZString) {
    if (!LZString || typeof LZString.compressToBase64 !== 'function') {
      throw new Error('LZString library is required to serialize SugarCube 2 saves.');
    }
    const compressed = LZString.compressToBase64(JSON.stringify(rootObj));
    return {
      bytes: utf8Encode(compressed),
      mimeType: 'text/plain;charset=utf-8'
    };
  }

  const api = {
    isSugarCubePayload,
    tryParseSugarCube,
    serializeSugarCube
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.SaveFormatSugarCube = api;
})(typeof window !== 'undefined' ? window : globalThis);
