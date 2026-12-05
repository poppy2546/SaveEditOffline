(function (root) {
  'use strict';

  const bin = root.SaveFormatBinaryUtils || (typeof require === 'function' ? require('./formats/binary_utils.js') : null);
  const lsd = root.SaveFormatLsd || (typeof require === 'function' ? require('./formats/lsd_format.js') : null);
  const wolf = root.SaveFormatWolf || (typeof require === 'function' ? require('./formats/wolf_format.js') : null);
  const diffMod = root.SaveFormatDiff || (typeof require === 'function' ? require('./formats/save_diff.js') : null);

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
  const { isWolfMagicBytes, isWolfDatFileName, isWolfDirectFileName, makeWolfResult } = wolf;
  const { computeSaveDiff } = diffMod;

  // ---------------------------------------------------------------------------
  // Pure-JS Recursive-Descent XML Parser & Serializer (Node + Browser)
  // ---------------------------------------------------------------------------

  function unescapeXml(str) {
    return str.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|amp|lt|gt|quot|apos);/g, function (match, entity) {
      if (entity === 'amp') return '&';
      if (entity === 'lt') return '<';
      if (entity === 'gt') return '>';
      if (entity === 'quot') return '"';
      if (entity === 'apos') return "'";
      if (entity.charAt(0) === '#') {
        const code = entity.charAt(1) === 'x' || entity.charAt(1) === 'X'
          ? parseInt(entity.slice(2), 16)
          : parseInt(entity.slice(1), 10);
        if (!Number.isNaN(code)) return String.fromCodePoint(code);
      }
      return match;
    });
  }

  function escapeXmlText(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function escapeXmlAttr(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function parseXml(input) {
    let pos = 0;
    const len = input.length;

    function peek(n) {
      return input.slice(pos, pos + (n || 1));
    }

    function skipWs() {
      const start = pos;
      while (pos < len && /\s/.test(input.charAt(pos))) pos++;
      return input.slice(start, pos);
    }

    function readName() {
      const start = pos;
      while (pos < len && /[A-Za-z0-9_.:-]/.test(input.charAt(pos))) pos++;
      if (pos === start) throw new Error('XML syntax error: expected name at offset ' + pos);
      return input.slice(start, pos);
    }

    function readComment() {
      pos += 4; // '<!--'
      const end = input.indexOf('-->', pos);
      if (end === -1) throw new Error('XML syntax error: unclosed comment.');
      const value = input.slice(pos, end);
      pos = end + 3;
      return { type: 'comment', value };
    }

    function readCdata() {
      pos += 9; // '<![CDATA['
      const end = input.indexOf(']]>', pos);
      if (end === -1) throw new Error('XML syntax error: unclosed CDATA section.');
      const value = input.slice(pos, end);
      pos = end + 3;
      return { type: 'cdata', value };
    }

    function readProcessingInstruction() {
      const start = pos;
      const end = input.indexOf('?>', pos + 2);
      if (end === -1) throw new Error('XML syntax error: unclosed processing instruction.');
      const raw = input.slice(start, end + 2);
      pos = end + 2;
      return raw;
    }

    function parseElement(depth) {
      if (depth > 256) throw new Error('XML nesting depth exceeded.');
      if (input.charAt(pos) !== '<') throw new Error('XML syntax error: expected "<" at offset ' + pos);
      pos++;
      const tag = readName();
      const attrs = {};

      while (pos < len) {
        skipWs();
        if (peek(2) === '/>') {
          pos += 2;
          return { type: 'element', tag, attrs, selfClosing: true, children: [] };
        }
        if (input.charAt(pos) === '>') {
          pos++;
          break;
        }
        const attrName = readName();
        skipWs();
        if (input.charAt(pos) !== '=') {
          throw new Error('XML syntax error: expected "=" after attribute ' + attrName);
        }
        pos++;
        skipWs();
        const quote = input.charAt(pos);
        if (quote !== '"' && quote !== "'") {
          throw new Error('XML syntax error: expected quote for attribute ' + attrName);
        }
        pos++;
        const valStart = pos;
        const valEnd = input.indexOf(quote, pos);
        if (valEnd === -1) {
          throw new Error('XML syntax error: unclosed attribute value for ' + attrName);
        }
        attrs[attrName] = unescapeXml(input.slice(valStart, valEnd));
        pos = valEnd + 1;
      }

      const children = [];
      while (pos < len) {
        if (peek(2) === '</') {
          pos += 2;
          const closeTag = readName();
          skipWs();
          if (input.charAt(pos) !== '>') {
            throw new Error('XML syntax error: expected ">" in closing tag </' + closeTag + '>');
          }
          pos++;
          if (closeTag !== tag) {
            throw new Error('XML syntax error: mismatched closing tag </' + closeTag + '>, expected </' + tag + '>');
          }
          return { type: 'element', tag, attrs, selfClosing: false, children };
        }
        if (peek(4) === '<!--') {
          children.push(readComment());
        } else if (peek(9) === '<![CDATA[') {
          children.push(readCdata());
        } else if (peek(2) === '<?') {
          children.push({ type: 'pi', value: readProcessingInstruction() });
        } else if (input.charAt(pos) === '<') {
          children.push(parseElement(depth + 1));
        } else {
          const nextLt = input.indexOf('<', pos);
          if (nextLt === -1) {
            throw new Error('XML syntax error: unexpected EOF inside <' + tag + '>');
          }
          const rawText = input.slice(pos, nextLt);
          pos = nextLt;
          children.push({ type: 'text', value: unescapeXml(rawText) });
        }
      }
      throw new Error('XML syntax error: unclosed tag <' + tag + '>');
    }

    let declaration = null;
    const prolog = [];
    const epilog = [];

    const leadingWs = skipWs();

    if (peek(5) === '<?xml' && (pos + 5 >= len || /[\s?]/.test(input.charAt(pos + 5)))) {
      declaration = readProcessingInstruction();
    }

    while (pos < len) {
      const ws = skipWs();
      if (ws) prolog.push({ type: 'ws', value: ws });
      if (pos >= len) break;
      if (peek(4) === '<!--') {
        prolog.push(readComment());
      } else if (peek(2) === '<?') {
        prolog.push({ type: 'pi', value: readProcessingInstruction() });
      } else if (peek(9).toUpperCase() === '<!DOCTYPE') {
        const end = input.indexOf('>', pos);
        if (end === -1) throw new Error('XML syntax error: unclosed DOCTYPE.');
        prolog.push({ type: 'doctype', value: input.slice(pos, end + 1) });
        pos = end + 1;
      } else {
        break;
      }
    }

    if (pos >= len || input.charAt(pos) !== '<') {
      throw new Error('XML syntax error: missing root element.');
    }

    const rootEl = parseElement(0);

    while (pos < len) {
      const ws = skipWs();
      if (ws) epilog.push({ type: 'ws', value: ws });
      if (pos >= len) break;
      if (peek(4) === '<!--') {
        epilog.push(readComment());
      } else if (peek(2) === '<?') {
        epilog.push({ type: 'pi', value: readProcessingInstruction() });
      } else {
        throw new Error('XML syntax error: unexpected trailing content at offset ' + pos);
      }
    }

    return {
      __xml__: true,
      leadingWs,
      declaration,
      prolog,
      root: rootEl,
      epilog
    };
  }

  function serializeXmlNode(node) {
    if (!node) return '';
    if (node.type === 'text') return escapeXmlText(node.value);
    if (node.type === 'ws') return node.value;
    if (node.type === 'comment') return '<!--' + node.value + '-->';
    if (node.type === 'cdata') return '<![CDATA[' + node.value + ']]>';
    if (node.type === 'pi' || node.type === 'doctype') return node.value;
    if (node.type === 'element' || node.tag) {
      let attrStr = '';
      if (node.attrs) {
        const keys = Object.keys(node.attrs);
        for (let i = 0; i < keys.length; i++) {
          const k = keys[i];
          attrStr += ' ' + k + '="' + escapeXmlAttr(node.attrs[k]) + '"';
        }
      }
      if (node.selfClosing && (!node.children || node.children.length === 0)) {
        return '<' + node.tag + attrStr + '/>';
      }
      let inner = '';
      if (node.children) {
        for (let i = 0; i < node.children.length; i++) {
          inner += serializeXmlNode(node.children[i]);
        }
      }
      return '<' + node.tag + attrStr + '>' + inner + '</' + node.tag + '>';
    }
    return '';
  }

  function serializeXml(doc) {
    let out = doc.leadingWs || '';
    if (doc.declaration) out += doc.declaration;
    if (doc.prolog) {
      for (let i = 0; i < doc.prolog.length; i++) {
        out += serializeXmlNode(doc.prolog[i]);
      }
    }
    out += serializeXmlNode(doc.root);
    if (doc.epilog) {
      for (let i = 0; i < doc.epilog.length; i++) {
        out += serializeXmlNode(doc.epilog[i]);
      }
    }
    return out;
  }

  function looksLikeXml(trimmed) {
    if (!trimmed) return false;
    return trimmed.startsWith('<?xml') || /^<[A-Za-z_][A-Za-z0-9_.:-]*[\s/>]/.test(trimmed);
  }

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

    // 1b. Ren'Py (.save — ZIP archive containing Pickle `log`)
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

    // 6a. Wolf RPG explicit magic or .sav / savedata / system.sav
    const isWolfDatName = isWolfDatFileName(baseNameLower);
    const isWolfDirectName = isWolfDirectFileName(ext, baseNameLower);
    if (isWolfMagic || isWolfDirectName) {
      return makeWolfResult(rawBytes, name);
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
        if (isWolfDatName) return makeWolfResult(rawBytes, name);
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
        if (isWolfDatName) return makeWolfResult(rawBytes, name);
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

    // 6b. Wolf RPG fallback for Save*.dat
    if (isWolfDatName) {
      return makeWolfResult(rawBytes, name);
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

  // ---------------------------------------------------------------------------
  // Main API: validateSaveData
  // ---------------------------------------------------------------------------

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

  // ---------------------------------------------------------------------------
  // Main API: verifyRoundTripBeforeExport
  // ---------------------------------------------------------------------------

  function verifyRoundTripBeforeExport(fileState, libs) {
    try {
      if (!fileState || typeof fileState !== 'object') {
        return { ok: false, error: 'Invalid fileState passed to verifyRoundTripBeforeExport.' };
      }
      const res = serializeSaveData(fileState.root, fileState.format, fileState.meta || {}, libs);
      const reparsed = parseSaveData(res.bytes, fileState.name || '', libs);
      const diffs = computeSaveDiff(fileState.root, reparsed.root);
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
