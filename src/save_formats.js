(function (root) {
  'use strict';

  const bin = root.SaveFormatBinaryUtils || (typeof require === 'function' ? require('./formats/binary_utils.js') : null);
  const lsd = root.SaveFormatLsd || (typeof require === 'function' ? require('./formats/lsd_format.js') : null);
  const wolf = root.SaveFormatWolf || (typeof require === 'function' ? require('./formats/wolf_format.js') : null);
  const sugarcube = root.SaveFormatSugarCube || (typeof require === 'function' ? require('./formats/sugarcube_format.js') : null);
  const es3 = root.SaveFormatEs3 || (typeof require === 'function' ? require('./formats/es3_format.js') : null);
  const diffMod = root.SaveFormatDiff || (typeof require === 'function' ? require('./formats/save_diff.js') : null);
  const xmlMod = root.SaveFormatXml || (typeof require === 'function' ? require('./formats/xml_format.js') : null);
  const valMod = root.SaveFormatValidator || (typeof require === 'function' ? require('./formats/save_validator.js') : null);

  const {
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
    isZlibMagic,
    isGzipMagic,
    detectJsonMeta
  } = bin;

  const { parseLsd, serializeLsd } = lsd;
  const { isWolfMagicBytes, isWolfDatFileName, isWolfDirectFileName, parseWolfSave, serializeWolfMode00 } = wolf;
  const { tryParseSugarCube, serializeSugarCube } = sugarcube;
  const { parseEs3Sync } = es3;
  const { computeSaveDiff } = diffMod;
  const { parseXml, serializeXml, looksLikeXml } = xmlMod;
  const { validateSaveData, verifyRoundTripBeforeExport: verifyRoundTripCore } = valMod;

  // ---------------------------------------------------------------------------
  // Format Parsing Helpers
  // ---------------------------------------------------------------------------

  function tryParseRmmzSave(rawBytes, pako) {
    if (!pako) throw new Error('pako library is required to parse .rmmzsave files.');

    // Variant 1: mz_text (UTF-8 encoded Latin-1 string from pako.deflate(..., { to: 'string' }))
    try {
      const utf8Text = utf8Decode(rawBytes, true);
      const inflated = pako.inflate(utf8Text, { to: 'string' });
      const parsed = JSON.parse(inflated);
      if (parsed !== null && typeof parsed === 'object') {
        return {
          root: parsed,
          format: 'rmmzsave',
          formatLabel: 'RPG Maker MZ (.rmmzsave)',
          engine: 'mz',
          meta: { variant: 'mz_text' }
        };
      }
    } catch (_) {
      // fall through to mz_bin
    }

    // Variant 2: mz_bin (raw binary zlib Uint8Array)
    try {
      const inflated = pako.inflate(rawBytes, { to: 'string' });
      const parsed = JSON.parse(inflated);
      if (parsed !== null && typeof parsed === 'object') {
        return {
          root: parsed,
          format: 'rmmzsave_bin',
          formatLabel: 'RPG Maker MZ Binary (.rmmzsave)',
          engine: 'mz',
          meta: { variant: 'mz_bin' }
        };
      }
    } catch (_) {
      // fall through to mz_b64
    }

    // Variant 3: mz_b64 (Base64-encoded zlib bytes)
    try {
      const text = stripBom(utf8Decode(rawBytes, true)).text.trim();
      const decodedBytes = base64ToBytes(text);
      const inflated = pako.inflate(decodedBytes, { to: 'string' });
      const parsed = JSON.parse(inflated);
      if (parsed !== null && typeof parsed === 'object') {
        return {
          root: parsed,
          format: 'rmmzsave',
          formatLabel: 'RPG Maker MZ Base64 (.rmmzsave)',
          engine: 'mz',
          meta: { variant: 'mz_b64' }
        };
      }
    } catch (_) {
      // none matched
    }

    return null;
  }

  function parseCompressedPayload(text, prefix, labelPrefix) {
    const { text: noBom, hasBom } = stripBom(text);
    const trimmed = noBom.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(noBom);
        return {
          root: parsed,
          format: prefix + '_json',
          formatLabel: labelPrefix + ' JSON',
          engine: 'generic',
          meta: detectJsonMeta(noBom, hasBom)
        };
      } catch (_) {
        // not valid JSON
      }
    }
    if (looksLikeXml(trimmed)) {
      try {
        const xmlDoc = parseXml(noBom);
        return {
          root: xmlDoc,
          format: prefix + '_xml',
          formatLabel: labelPrefix + ' XML',
          engine: 'generic',
          meta: { hasBom }
        };
      } catch (_) {
        // not valid XML
      }
    }
    return {
      root: { __raw_text__: true, text: noBom },
      format: prefix + '_text',
      formatLabel: labelPrefix + ' Text',
      engine: 'generic',
      meta: { hasBom }
    };
  }

  // ---------------------------------------------------------------------------
  // Main API: parseSaveData
  // ---------------------------------------------------------------------------

  function parseSaveData(rawInput, fileName, libs) {
    const rawBytes = toUint8Array(rawInput);

    // 1. Input guards
    if (rawBytes.byteLength === 0) {
      throw new Error('Save file is empty (0 bytes).');
    }
    if (rawBytes.byteLength > MAX_FILE_BYTES) {
      throw new Error('File exceeds the 50MB safety limit.');
    }

    const resolvedLibs = resolveLibs(libs);
    const name = fileName ? String(fileName) : '';
    const baseNameLower = getBaseName(name).toLowerCase();
    const ext = getExt(name);

    // Check binary magic headers before whitespace-only check
    const isRubyMagic = rawBytes.length >= 2 && rawBytes[0] === 0x04 && rawBytes[1] === 0x08;
    const isRubyExt = ext === '.rvdata2' || ext === '.rvdata' || ext === '.rxdata';
    const isLsdMagic = startsWithBytes(rawBytes, LSD_HEADER);
    const isLsdExt = ext === '.lsd';
    const isWolfMagic = isWolfMagicBytes(rawBytes);
    const isZipMagic = rawBytes.length >= 4 && rawBytes[0] === 0x50 && rawBytes[1] === 0x4b && rawBytes[2] === 0x03 && rawBytes[3] === 0x04;

    if (!isRubyMagic && !isLsdMagic && !isGzipMagic(rawBytes) && !isZlibMagic(rawBytes) && !isWolfMagic && !isZipMagic) {
      const textCheck = stripBom(utf8Decode(rawBytes, false)).text;
      if (textCheck.trim().length === 0) {
        throw new Error('Save file is empty or contains only whitespace.');
      }
    }

    // 1b. SugarCube 2 (.save when not ZIP) or Ren'Py (.save — ZIP archive containing Pickle `log`)
    if (ext === '.save' && !isZipMagic) {
      const scRes = tryParseSugarCube(rawBytes, resolvedLibs.LZString);
      if (scRes) return scRes;
    }
    if (isZipMagic || ext === '.save') {
      if (!resolvedLibs.RenpyZip || !resolvedLibs.RenpyPickleDecode) {
        throw new Error('RenpyZip and RenpyPickleDecode libraries are required to parse Ren\'Py .save files.');
      }
      const zip = resolvedLibs.RenpyZip.parse(rawBytes, { pako: resolvedLibs.pako });
      if (!zip.byName || !zip.byName.log) {
        throw new Error('Corrupt Ren\'Py .save file: missing log entry.');
      }
      const logBytes = resolvedLibs.RenpyZip.decompressEntry(zip.byName.log, { pako: resolvedLibs.pako });
      const decoded = resolvedLibs.RenpyPickleDecode.decode(logBytes);
      let renpyVer = '';
      if (zip.byName.renpy_version) {
        renpyVer = utf8Decode(resolvedLibs.RenpyZip.decompressEntry(zip.byName.renpy_version, { pako: resolvedLibs.pako }), false).trim();
      }
      return {
        root: decoded.value,
        format: 'renpy_save',
        formatLabel: renpyVer ? ('Ren\'Py (' + renpyVer + ')') : 'Ren\'Py Save (.save)',
        engine: 'renpy',
        meta: { protocol: decoded.protocol || 2, zipEntries: zip.entries, renpyVersion: renpyVer }
      };
    }

    // 2. Ruby Marshal (magic 0x04 0x08 or .rvdata2/.rvdata/.rxdata)
    if (isRubyMagic || isRubyExt) {
      if (!resolvedLibs.RubyMarshal || typeof resolvedLibs.RubyMarshal.decode !== 'function') {
        throw new Error('RubyMarshal library is required to decode Ruby Marshal saves.');
      }
      try {
        const decoded = resolvedLibs.RubyMarshal.decode(rawBytes);
        let formatLabel = 'Ruby Marshal 4.8';
        if (ext === '.rvdata2') formatLabel = 'RPG Maker VX Ace (.rvdata2)';
        else if (ext === '.rvdata') formatLabel = 'RPG Maker VX (.rvdata)';
        else if (ext === '.rxdata') formatLabel = 'RPG Maker XP (.rxdata)';
        return {
          root: decoded,
          format: 'ruby_marshal',
          formatLabel,
          engine: 'ruby',
          meta: {}
        };
      } catch (e) {
        throw new Error('Corrupt Ruby Marshal save (' + (name || 'unknown') + '): ' + (e && e.message ? e.message : String(e)));
      }
    }

    // 3. RPG Maker MZ (.rmmzsave)
    if (ext === '.rmmzsave') {
      const mzRes = tryParseRmmzSave(rawBytes, resolvedLibs.pako);
      if (mzRes) return mzRes;
      throw new Error('Corrupt .rmmzsave file: failed to decompress or parse JSON.');
    }

    // 4. RPG Maker MV (.rpgsave)
    if (ext === '.rpgsave') {
      if (!resolvedLibs.LZString || typeof resolvedLibs.LZString.decompressFromBase64 !== 'function') {
        throw new Error('LZString library is required to parse .rpgsave files.');
      }
      try {
        const trimmed = stripBom(utf8Decode(rawBytes, false)).text.trim();
        const decompressed = resolvedLibs.LZString.decompressFromBase64(trimmed);
        if (!decompressed || typeof decompressed !== 'string') {
          throw new Error('LZ-String returned empty output.');
        }
        const parsed = JSON.parse(decompressed);
        return {
          root: parsed,
          format: 'rpgmaker_lz',
          formatLabel: 'RPG Maker MV (.rpgsave)',
          engine: 'mv',
          meta: {}
        };
      } catch (_) {
        throw new Error('Corrupt .rpgsave file: failed LZ-String decompression or invalid JSON.');
      }
    }

    // 5. RPG Maker 2000/2003 (.lsd — LcfSaveData)
    if (isLsdMagic || isLsdExt) {
      return parseLsd(rawBytes);
    }

    // 5b. Unity Easy Save 3 (.es3 — plain JSON or AES-CBC encrypted)
    if (ext === '.es3') {
      return parseEs3Sync(rawBytes, name);
    }

    // 6a. Wolf RPG explicit magic or .sav / savedata / system.sav
    const isWolfDatName = isWolfDatFileName(baseNameLower);
    const isWolfDirectName = isWolfDirectFileName(ext, baseNameLower);
    if (isWolfMagic || isWolfDirectName) {
      return parseWolfSave(rawBytes, name);
    }

    // 7. Generic formats (checked BEFORE Wolf fallback for Save*.dat)

    // 7a. Gzip (0x1f 0x8b)
    if (isGzipMagic(rawBytes)) {
      if (!resolvedLibs.pako) {
        throw new Error('pako library is required to decompress Gzip files.');
      }
      try {
        const text = resolvedLibs.pako.ungzip(rawBytes, { to: 'string' });
        return parseCompressedPayload(text, 'gzip', 'Gzip-compressed');
      } catch (e) {
        if (isWolfDatName) return parseWolfSave(rawBytes, name);
        throw new Error('Corrupt Gzip file: ' + (e && e.message ? e.message : String(e)));
      }
    }

    // 7b. Zlib (0x78 0x01/0x5e/0x9c/0xda)
    if (isZlibMagic(rawBytes)) {
      if (!resolvedLibs.pako) {
        throw new Error('pako library is required to decompress Zlib files.');
      }
      try {
        const text = resolvedLibs.pako.inflate(rawBytes, { to: 'string' });
        return parseCompressedPayload(text, 'zlib', 'Zlib-compressed');
      } catch (e) {
        if (isWolfDatName) return parseWolfSave(rawBytes, name);
        throw new Error('Corrupt Zlib file: ' + (e && e.message ? e.message : String(e)));
      }
    }

    // Text-based generic formats: JSON, XML, Base64
    let decodedUtf8 = null;
    try {
      decodedUtf8 = utf8Decode(rawBytes, true);
    } catch (_) {
      decodedUtf8 = null;
    }

    if (decodedUtf8 !== null) {
      const { text: noBom, hasBom } = stripBom(decodedUtf8);
      const trimmed = noBom.trim();

      // 7c. JSON
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        try {
          const parsed = JSON.parse(noBom);
          return {
            root: parsed,
            format: 'json',
            formatLabel: 'JSON Save',
            engine: 'generic',
            meta: detectJsonMeta(noBom, hasBom)
          };
        } catch (e) {
          if (ext === '.json') {
            throw new Error('Corrupt JSON file: ' + (e && e.message ? e.message : String(e)));
          }
        }
      }

      // 7d. XML
      if (looksLikeXml(trimmed)) {
        try {
          const xmlDoc = parseXml(noBom);
          return {
            root: xmlDoc,
            format: 'xml',
            formatLabel: 'XML Save',
            engine: 'generic',
            meta: { hasBom }
          };
        } catch (e) {
          if (ext === '.xml') {
            throw new Error('Corrupt XML file: ' + (e && e.message ? e.message : String(e)));
          }
        }
      }

      // 7e. Base64 (decoding to JSON or XML)
      const b64Clean = trimmed.replace(/\s+/g, '');
      if (b64Clean.length >= 4 && b64Clean.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(b64Clean)) {
        try {
          const innerBytes = base64ToBytes(b64Clean);
          const innerText = utf8Decode(innerBytes, true);
          const { text: innerNoBom, hasBom: innerBom } = stripBom(innerText);
          const innerTrimmed = innerNoBom.trim();

          if (innerTrimmed.startsWith('{') || innerTrimmed.startsWith('[')) {
            const parsed = JSON.parse(innerNoBom);
            return {
              root: parsed,
              format: 'base64_json',
              formatLabel: 'Base64-encoded JSON',
              engine: 'generic',
              meta: detectJsonMeta(innerNoBom, innerBom)
            };
          }

          if (looksLikeXml(innerTrimmed)) {
            const xmlDoc = parseXml(innerNoBom);
            return {
              root: xmlDoc,
              format: 'base64_xml',
              formatLabel: 'Base64-encoded XML',
              engine: 'generic',
              meta: { hasBom: innerBom }
            };
          }
        } catch (_) {
          // not Base64 JSON/XML
        }
      }
    }

    // 6b. Twine SugarCube 2 (LZString JSON for .tws/.txt/.json/other)
    const scFallback = tryParseSugarCube(rawBytes, resolvedLibs.LZString);
    if (scFallback) return scFallback;

    // 6c. Wolf RPG fallback for Save*.dat
    if (isWolfDatName) {
      return parseWolfSave(rawBytes, name);
    }

    throw new Error('Unsupported or unrecognized save file format' + (name ? ' (' + name + ')' : '') + '.');
  }

  // ---------------------------------------------------------------------------
  // Main API: serializeSaveData
  // ---------------------------------------------------------------------------

  function serializeJsonWithMeta(rootObj, meta) {
    const m = meta || {};
    const str = m.pretty
      ? JSON.stringify(rootObj, null, m.indent !== undefined ? m.indent : 2)
      : JSON.stringify(rootObj);
    return (m.hasBom ? '\ufeff' : '') + str;
  }

  function serializeSaveData(rootObj, format, metaOrLibs, maybeLibs) {
    let meta = {};
    let libs = {};
    if (maybeLibs !== undefined) {
      meta = metaOrLibs || {};
      libs = maybeLibs || {};
    } else if (
      metaOrLibs &&
      typeof metaOrLibs === 'object' &&
      ('pako' in metaOrLibs || 'LZString' in metaOrLibs || 'RubyMarshal' in metaOrLibs || 'RenpyZip' in metaOrLibs || 'RenpyPickleDecode' in metaOrLibs || 'RenpyPickleEncode' in metaOrLibs) &&
      !('variant' in metaOrLibs) &&
      !('pretty' in metaOrLibs) &&
      !('zipEntries' in metaOrLibs)
    ) {
      libs = metaOrLibs;
    } else {
      meta = metaOrLibs || {};
    }

    const resolvedLibs = resolveLibs(libs);

    if (format === 'wolf_rpg' || (rootObj && rootObj.__wolf_rpg__)) {
      throw new Error('WOLF RPG saves are encrypted/checksummed and read-only in this editor.');
    }
    if (format === 'es3_encrypted' || (rootObj && rootObj.__es3_encrypted__)) {
      throw new Error('Encrypted .es3 file must be unlocked with a password before exporting.');
    }

    switch (format) {
      case 'ruby_marshal': {
        if (!resolvedLibs.RubyMarshal || typeof resolvedLibs.RubyMarshal.encode !== 'function') {
          throw new Error('RubyMarshal library is required to encode Ruby Marshal saves.');
        }
        const encoded = toUint8Array(resolvedLibs.RubyMarshal.encode(rootObj));
        return { bytes: encoded, mimeType: 'application/octet-stream' };
      }

      case 'renpy_save': {
        if (!resolvedLibs.RenpyZip || !resolvedLibs.RenpyPickleEncode) {
          throw new Error('RenpyZip and RenpyPickleEncode libraries are required to serialize Ren\'Py .save files.');
        }
        const logBytes = resolvedLibs.RenpyPickleEncode.encode(rootObj, { protocol: meta.protocol || 2 });
        const outBytes = resolvedLibs.RenpyZip.rebuild({ entries: meta.zipEntries || [] }, logBytes, { pako: resolvedLibs.pako });
        return { bytes: toUint8Array(outBytes), mimeType: 'application/octet-stream' };
      }

      case 'rmmzsave':
      case 'rmmzsave_bin': {
        if (!resolvedLibs.pako) {
          throw new Error('pako library is required to serialize .rmmzsave files.');
        }
        const json = JSON.stringify(rootObj);
        const variant = meta.variant || (format === 'rmmzsave_bin' ? 'mz_bin' : 'mz_text');
        if (variant === 'mz_bin') {
          const bytes = resolvedLibs.pako.deflate(json, { level: 1 });
          return { bytes: toUint8Array(bytes), mimeType: 'application/octet-stream' };
        }
        if (variant === 'mz_b64') {
          const deflated = resolvedLibs.pako.deflate(json, { level: 1 });
          const b64 = bytesToBase64(toUint8Array(deflated));
          return { bytes: utf8Encode(b64), mimeType: 'text/plain;charset=utf-8' };
        }
        // mz_text: pako.deflate(json, { to: 'string', level: 1 }) encoded as UTF-8 bytes
        const zippedStr = resolvedLibs.pako.deflate(json, { to: 'string', level: 1 });
        return { bytes: utf8Encode(zippedStr), mimeType: 'text/plain;charset=utf-8' };
      }

      case 'rpgmaker_lz': {
        if (!resolvedLibs.LZString || typeof resolvedLibs.LZString.compressToBase64 !== 'function') {
          throw new Error('LZString library is required to serialize .rpgsave files.');
        }
        const compressed = resolvedLibs.LZString.compressToBase64(JSON.stringify(rootObj));
        return { bytes: utf8Encode(compressed), mimeType: 'text/plain;charset=utf-8' };
      }

      case 'rpgmaker_lsd':
        return serializeLsd(rootObj);

      case 'wolf_rpg_std':
        return serializeWolfMode00(rootObj);

      case 'gzip_json':
      case 'gzip_xml':
      case 'gzip_text': {
        if (!resolvedLibs.pako) {
          throw new Error('pako library is required to serialize Gzip files.');
        }
        let payloadStr;
        if (format === 'gzip_json') {
          payloadStr = serializeJsonWithMeta(rootObj, meta);
        } else if (format === 'gzip_xml') {
          payloadStr = (meta.hasBom ? '\ufeff' : '') + serializeXml(rootObj);
        } else {
          payloadStr = (meta.hasBom ? '\ufeff' : '') + String(rootObj && rootObj.text !== undefined ? rootObj.text : rootObj);
        }
        const gz = resolvedLibs.pako.gzip(payloadStr);
        return { bytes: toUint8Array(gz), mimeType: 'application/gzip' };
      }

      case 'zlib_json':
      case 'zlib_xml':
      case 'zlib_text': {
        if (!resolvedLibs.pako) {
          throw new Error('pako library is required to serialize Zlib files.');
        }
        let payloadStr;
        if (format === 'zlib_json') {
          payloadStr = serializeJsonWithMeta(rootObj, meta);
        } else if (format === 'zlib_xml') {
          payloadStr = (meta.hasBom ? '\ufeff' : '') + serializeXml(rootObj);
        } else {
          payloadStr = (meta.hasBom ? '\ufeff' : '') + String(rootObj && rootObj.text !== undefined ? rootObj.text : rootObj);
        }
        const deflated = resolvedLibs.pako.deflate(payloadStr);
        return { bytes: toUint8Array(deflated), mimeType: 'application/octet-stream' };
      }

      case 'sugarcube2':
        return serializeSugarCube(rootObj, resolvedLibs.LZString);

      case 'es3_json':
      case 'json': {
        const str = serializeJsonWithMeta(rootObj, meta);
        return { bytes: utf8Encode(str), mimeType: 'application/json;charset=utf-8' };
      }

      case 'xml': {
        const str = (meta.hasBom ? '\ufeff' : '') + serializeXml(rootObj);
        return { bytes: utf8Encode(str), mimeType: 'application/xml;charset=utf-8' };
      }

      case 'base64_json': {
        const str = serializeJsonWithMeta(rootObj, meta);
        const b64 = bytesToBase64(utf8Encode(str));
        return { bytes: utf8Encode(b64), mimeType: 'text/plain;charset=utf-8' };
      }

      case 'base64_xml': {
        const str = (meta.hasBom ? '\ufeff' : '') + serializeXml(rootObj);
        const b64 = bytesToBase64(utf8Encode(str));
        return { bytes: utf8Encode(b64), mimeType: 'text/plain;charset=utf-8' };
      }

      default:
        throw new Error('Unsupported serialize format: ' + format);
    }
  }

  function verifyRoundTripBeforeExport(fileState, libs) {
    return verifyRoundTripCore(fileState, libs, {
      serializeSaveData,
      parseSaveData,
      computeSaveDiff
    });
  }

  // ---------------------------------------------------------------------------
  // Exports
  // ---------------------------------------------------------------------------

  const api = {
    MAX_FILE_BYTES,
    parseSaveData,
    serializeSaveData,
    validateSaveData,
    verifyRoundTripBeforeExport,
    computeSaveDiff
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.SaveFormats = api;
})(typeof window !== 'undefined' ? window : globalThis);
