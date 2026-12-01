(function (root) {
  'use strict';

  const MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB
  const LSD_HEADER = new Uint8Array([
    0x0b, 0x4c, 0x63, 0x66, 0x53, 0x61, 0x76, 0x65, 0x44, 0x61, 0x74, 0x61 // \x0BLcfSaveData
  ]);

  const textEncoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
  const textDecoderUtf8 = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8', { fatal: false, ignoreBOM: true }) : null;
  const textDecoderUtf8Fatal = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }) : null;

  // ---------------------------------------------------------------------------
  // Byte / String / Base64 Utilities
  // ---------------------------------------------------------------------------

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
    // Pure JS fallback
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
      RubyMarshal: src.RubyMarshal || (root && root.RubyMarshal) || null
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
  // RPG Maker 2000/2003 (.lsd — LcfSaveData) BER Binary Parser & Serializer
  // ---------------------------------------------------------------------------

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

  function parseSubchunks(bytes) {
    const subchunks = [];
    const state = { pos: 0 };
    let hasTerminator = false;
    while (state.pos < bytes.length) {
      const id = readBer(bytes, state);
      if (id === 0) {
        hasTerminator = true;
        break;
      }
      const len = readBer(bytes, state);
      if (state.pos + len > bytes.length) {
        throw new Error('Corrupt .lsd file: subchunk 0x' + id.toString(16) + ' truncated.');
      }
      const data = bytes.slice(state.pos, state.pos + len);
      state.pos += len;
      subchunks.push({ id, data });
    }
    const trailing = state.pos < bytes.length ? bytes.slice(state.pos) : new Uint8Array(0);
    return { subchunks, hasTerminator, trailing };
  }

  function encodeSubchunks(subchunks, hasTerminator, trailing) {
    const parts = [];
    for (let i = 0; i < subchunks.length; i++) {
      const sc = subchunks[i];
      parts.push(encodeBer(sc.id));
      parts.push(encodeBer(sc.data.length));
      parts.push(sc.data);
    }
    if (hasTerminator !== false) {
      parts.push(new Uint8Array([0x00]));
    }
    if (trailing && trailing.length > 0) {
      parts.push(trailing);
    }
    return concatUint8Arrays(parts);
  }

  function setOrAddSubchunk(subchunks, id, data) {
    for (let i = 0; i < subchunks.length; i++) {
      if (subchunks[i].id === id) {
        subchunks[i] = { id, data };
        return;
      }
    }
    subchunks.push({ id, data });
  }

  function parseLsd(rawBytes) {
    if (!startsWithBytes(rawBytes, LSD_HEADER)) {
      throw new Error('Corrupt .lsd file: missing LcfSaveData header.');
    }

    const state = { pos: LSD_HEADER.length };
    const topChunks = [];
    let hasTerminator = false;

    while (state.pos < rawBytes.length) {
      const chunkId = readBer(rawBytes, state);
      if (chunkId === 0) {
        hasTerminator = true;
        break;
      }
      const chunkLen = readBer(rawBytes, state);
      if (state.pos + chunkLen > rawBytes.length) {
        throw new Error('Corrupt .lsd file: top-level chunk 0x' + chunkId.toString(16) + ' truncated.');
      }
      const chunkBytes = rawBytes.slice(state.pos, state.pos + chunkLen);
      state.pos += chunkLen;
      topChunks.push({ id: chunkId, data: chunkBytes });
    }

    const trailingBytes = state.pos < rawBytes.length ? rawBytes.slice(state.pos) : new Uint8Array(0);

    // Default editable view
    const switchesData = [null];
    const variablesData = [null];
    const actorsData = [null];
    const partyItems = {};
    let partyGold = 0;

    let systemParsed = null;
    let actorsParsed = null;
    let inventoryParsed = null;

    for (let i = 0; i < topChunks.length; i++) {
      const ch = topChunks[i];

      // 0x65: SaveSystem (switches 0x20/0x21, variables 0x22/0x23)
      if (ch.id === 0x65) {
        systemParsed = parseSubchunks(ch.data);
        for (let j = 0; j < systemParsed.subchunks.length; j++) {
          const sc = systemParsed.subchunks[j];
          if (sc.id === 0x21) {
            for (let k = 0; k < sc.data.length; k++) {
              switchesData[k + 1] = sc.data[k] !== 0;
            }
          } else if (sc.id === 0x23) {
            const view = new DataView(sc.data.buffer, sc.data.byteOffset, sc.data.byteLength);
            const count = Math.floor(sc.data.byteLength / 4);
            for (let k = 0; k < count; k++) {
              variablesData[k + 1] = view.getInt32(k * 4, true);
            }
          }
        }
      }

      // 0x6C: SaveActor 2D array
      if (ch.id === 0x6c) {
        const aState = { pos: 0 };
        const actorCount = readBer(ch.data, aState);
        const actorEntries = [];
        for (let a = 0; a < actorCount; a++) {
          const actorId = readBer(ch.data, aState);
          const subchunks = [];
          let actorTerm = false;
          while (aState.pos < ch.data.length) {
            const subId = readBer(ch.data, aState);
            if (subId === 0) {
              actorTerm = true;
              break;
            }
            const subLen = readBer(ch.data, aState);
            if (aState.pos + subLen > ch.data.length) {
              throw new Error('Corrupt .lsd file: SaveActor subchunk truncated.');
            }
            const subData = ch.data.slice(aState.pos, aState.pos + subLen);
            aState.pos += subLen;
            subchunks.push({ id: subId, data: subData });
          }

          let name = '';
          let level = 1;
          let hp = 0;
          let mp = 0;
          for (let s = 0; s < subchunks.length; s++) {
            const sc = subchunks[s];
            if (sc.id === 0x01) name = utf8Decode(sc.data, false);
            else if (sc.id === 0x1f) level = decodeBerSingle(sc.data);
            else if (sc.id === 0x47) hp = decodeBerSingle(sc.data);
            else if (sc.id === 0x48) mp = decodeBerSingle(sc.data);
          }

          while (actorsData.length < actorId) actorsData.push(null);
          actorsData[actorId] = {
            _actorId: actorId,
            _name: name,
            _level: level,
            _hp: hp,
            _mp: mp
          };

          actorEntries.push({
            actorId,
            subchunks,
            hasTerminator: actorTerm,
            orig: { _name: name, _level: level, _hp: hp, _mp: mp }
          });
        }
        const actorTrailing = aState.pos < ch.data.length ? ch.data.slice(aState.pos) : new Uint8Array(0);
        actorsParsed = { entries: actorEntries, trailing: actorTrailing };
      }

      // 0x6D: SaveInventory (0x0A items_size, 0x0B item_ids int16 LE, 0x0C item_counts uint8, 0x15 gold BER)
      if (ch.id === 0x6d) {
        inventoryParsed = parseSubchunks(ch.data);
        let itemIds = [];
        let itemCounts = [];
        for (let j = 0; j < inventoryParsed.subchunks.length; j++) {
          const sc = inventoryParsed.subchunks[j];
          if (sc.id === 0x0b) {
            const view = new DataView(sc.data.buffer, sc.data.byteOffset, sc.data.byteLength);
            const count = Math.floor(sc.data.byteLength / 2);
            for (let k = 0; k < count; k++) {
              itemIds.push(view.getInt16(k * 2, true));
            }
          } else if (sc.id === 0x0c) {
            for (let k = 0; k < sc.data.length; k++) {
              itemCounts.push(sc.data[k]);
            }
          } else if (sc.id === 0x15) {
            partyGold = decodeBerSingle(sc.data);
          }
        }
        const n = Math.min(itemIds.length, itemCounts.length);
        for (let k = 0; k < n; k++) {
          partyItems[String(itemIds[k])] = itemCounts[k];
        }
      }
    }

    const origSnapshot = {
      switches: switchesData.slice(),
      variables: variablesData.slice(),
      gold: partyGold,
      items: Object.assign({}, partyItems)
    };

    const rootObj = {
      __lsd__: true,
      party: {
        _gold: partyGold,
        _items: partyItems
      },
      actors: {
        _data: actorsData
      },
      variables: {
        _data: variablesData
      },
      switches: {
        _data: switchesData
      }
    };

    Object.defineProperty(rootObj, '__lsd_chunks__', {
      value: topChunks,
      enumerable: false,
      writable: true,
      configurable: true
    });

    Object.defineProperty(rootObj, '__lsd_state__', {
      value: {
        hasTerminator,
        trailingBytes,
        systemParsed,
        actorsParsed,
        inventoryParsed,
        origSnapshot
      },
      enumerable: false,
      writable: true,
      configurable: true
    });

    return {
      root: rootObj,
      format: 'rpgmaker_lsd',
      formatLabel: 'RPG Maker 2000/2003 (.lsd)',
      engine: 'lsd',
      meta: {}
    };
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

  function serializeLsd(rootObj) {
    if (!rootObj || !rootObj.__lsd_chunks__ || !rootObj.__lsd_state__) {
      throw new Error('Cannot serialize .lsd: missing internal LCF chunk state.');
    }

    const topChunks = rootObj.__lsd_chunks__;
    const st = rootObj.__lsd_state__;
    const orig = st.origSnapshot;

    const currSwitches = (rootObj.switches && Array.isArray(rootObj.switches._data)) ? rootObj.switches._data : [null];
    const currVariables = (rootObj.variables && Array.isArray(rootObj.variables._data)) ? rootObj.variables._data : [null];
    const currGold = rootObj.party && rootObj.party._gold !== undefined ? rootObj.party._gold : 0;
    const currItems = (rootObj.party && rootObj.party._items) ? rootObj.party._items : {};
    const currActors = (rootObj.actors && Array.isArray(rootObj.actors._data)) ? rootObj.actors._data : [null];

    const switchesChanged = !arraysShallowEqual(orig.switches, currSwitches);
    const variablesChanged = !arraysShallowEqual(orig.variables, currVariables);
    const goldChanged = orig.gold !== currGold;
    const itemsChanged = !objectsShallowEqual(orig.items, currItems);

    let actorsChanged = false;
    if (st.actorsParsed) {
      for (let i = 0; i < st.actorsParsed.entries.length; i++) {
        const entry = st.actorsParsed.entries[i];
        const curr = currActors[entry.actorId];
        if (!curr) continue;
        if (
          curr._name !== entry.orig._name ||
          curr._level !== entry.orig._level ||
          curr._hp !== entry.orig._hp ||
          curr._mp !== entry.orig._mp
        ) {
          actorsChanged = true;
          break;
        }
      }
    }

    const parts = [LSD_HEADER];
    let wroteSystem = false;
    let wroteInventory = false;

    function buildSystemSubchunks(baseSubchunks) {
      const subchunks = baseSubchunks.slice();
      if (switchesChanged) {
        const swCount = Math.max(0, currSwitches.length - 1);
        const swBytes = new Uint8Array(swCount);
        for (let k = 0; k < swCount; k++) {
          swBytes[k] = currSwitches[k + 1] ? 1 : 0;
        }
        setOrAddSubchunk(subchunks, 0x20, encodeBer(swCount));
        setOrAddSubchunk(subchunks, 0x21, swBytes);
      }
      if (variablesChanged) {
        const varCount = Math.max(0, currVariables.length - 1);
        const varBytes = new Uint8Array(varCount * 4);
        const view = new DataView(varBytes.buffer);
        for (let k = 0; k < varCount; k++) {
          view.setInt32(k * 4, Number(currVariables[k + 1] || 0) | 0, true);
        }
        setOrAddSubchunk(subchunks, 0x22, encodeBer(varCount));
        setOrAddSubchunk(subchunks, 0x23, varBytes);
      }
      return subchunks;
    }

    function buildInventorySubchunks(baseSubchunks) {
      const subchunks = baseSubchunks.slice();
      if (itemsChanged) {
        const keys = Object.keys(currItems)
          .map(Number)
          .filter(function (id) { return Number.isFinite(id) && currItems[String(id)] > 0; })
          .sort(function (a, b) { return a - b; });
        const idBytes = new Uint8Array(keys.length * 2);
        const idView = new DataView(idBytes.buffer);
        const countBytes = new Uint8Array(keys.length);
        for (let k = 0; k < keys.length; k++) {
          idView.setInt16(k * 2, keys[k], true);
          const cnt = Math.max(0, Math.min(255, Math.floor(Number(currItems[String(keys[k])]) || 0)));
          countBytes[k] = cnt;
        }
        setOrAddSubchunk(subchunks, 0x0a, encodeBer(keys.length));
        setOrAddSubchunk(subchunks, 0x0b, idBytes);
        setOrAddSubchunk(subchunks, 0x0c, countBytes);
      }
      if (goldChanged) {
        setOrAddSubchunk(subchunks, 0x15, encodeBer(currGold));
      }
      return subchunks;
    }

    for (let i = 0; i < topChunks.length; i++) {
      const ch = topChunks[i];
      let chunkData = ch.data;

      if (ch.id === 0x65) {
        wroteSystem = true;
        if ((switchesChanged || variablesChanged) && st.systemParsed) {
          const subchunks = buildSystemSubchunks(st.systemParsed.subchunks);
          chunkData = encodeSubchunks(subchunks, st.systemParsed.hasTerminator, st.systemParsed.trailing);
        }
      } else if (ch.id === 0x6c && actorsChanged && st.actorsParsed) {
        const aParts = [encodeBer(st.actorsParsed.entries.length)];
        for (let j = 0; j < st.actorsParsed.entries.length; j++) {
          const entry = st.actorsParsed.entries[j];
          const curr = currActors[entry.actorId];
          const subchunks = entry.subchunks.slice();
          if (curr) {
            if (curr._name !== entry.orig._name) {
              setOrAddSubchunk(subchunks, 0x01, utf8Encode(String(curr._name || '')));
            }
            if (curr._level !== entry.orig._level) {
              setOrAddSubchunk(subchunks, 0x1f, encodeBer(curr._level));
            }
            if (curr._hp !== entry.orig._hp) {
              setOrAddSubchunk(subchunks, 0x47, encodeBer(curr._hp));
            }
            if (curr._mp !== entry.orig._mp) {
              setOrAddSubchunk(subchunks, 0x48, encodeBer(curr._mp));
            }
          }
          aParts.push(encodeBer(entry.actorId));
          aParts.push(encodeSubchunks(subchunks, entry.hasTerminator, null));
        }
        if (st.actorsParsed.trailing && st.actorsParsed.trailing.length > 0) {
          aParts.push(st.actorsParsed.trailing);
        }
        chunkData = concatUint8Arrays(aParts);
      } else if (ch.id === 0x6d) {
        wroteInventory = true;
        if ((goldChanged || itemsChanged) && st.inventoryParsed) {
          const subchunks = buildInventorySubchunks(st.inventoryParsed.subchunks);
          chunkData = encodeSubchunks(subchunks, st.inventoryParsed.hasTerminator, st.inventoryParsed.trailing);
        }
      }

      parts.push(encodeBer(ch.id));
      parts.push(encodeBer(chunkData.length));
      parts.push(chunkData);
    }

    if ((switchesChanged || variablesChanged) && !wroteSystem) {
      const sysData = encodeSubchunks(buildSystemSubchunks([]), true, null);
      parts.push(encodeBer(0x65));
      parts.push(encodeBer(sysData.length));
      parts.push(sysData);
    }

    if ((goldChanged || itemsChanged) && !wroteInventory) {
      const invData = encodeSubchunks(buildInventorySubchunks([]), true, null);
      parts.push(encodeBer(0x6d));
      parts.push(encodeBer(invData.length));
      parts.push(invData);
    }

    if (st.hasTerminator) {
      parts.push(new Uint8Array([0x00]));
    }
    if (st.trailingBytes && st.trailingBytes.length > 0) {
      parts.push(st.trailingBytes);
    }

    return {
      bytes: concatUint8Arrays(parts),
      mimeType: 'application/octet-stream'
    };
  }

  // ---------------------------------------------------------------------------
  // Format Parsing Helpers
  // ---------------------------------------------------------------------------

  function makeWolfResult(rawBytes, fileName) {
    return {
      format: 'wolf_rpg',
      formatLabel: 'WOLF RPG Editor (Read-Only)',
      engine: 'wolf',
      root: {
        __wolf_rpg__: true,
        fileName: fileName || 'SaveData.sav',
        fileSizeBytes: rawBytes.byteLength,
        engine: 'WOLF RPG Editor'
      },
      meta: {}
    };
  }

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
    const isWolfMagic = startsWithAscii(rawBytes, 'WOLF') || startsWithAscii(rawBytes, 'WpDat');

    if (!isRubyMagic && !isLsdMagic && !isGzipMagic(rawBytes) && !isZlibMagic(rawBytes) && !isWolfMagic) {
      const textCheck = stripBom(utf8Decode(rawBytes, false)).text;
      if (textCheck.trim().length === 0) {
        throw new Error('Save file is empty or contains only whitespace.');
      }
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
    const isWolfDatName = /^save.*\.dat$/i.test(baseNameLower);
    const isWolfDirectName = ext === '.sav' || baseNameLower === 'savedata' || baseNameLower === 'system.sav';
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
      ('pako' in metaOrLibs || 'LZString' in metaOrLibs || 'RubyMarshal' in metaOrLibs) &&
      !('variant' in metaOrLibs) &&
      !('pretty' in metaOrLibs)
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
  // Main API: computeSaveDiff
  // ---------------------------------------------------------------------------

  function formatPath(tokens) {
    if (tokens.length === 0) return '$';
    let out = '';
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (typeof t === 'number') {
        out += '[' + t + ']';
      } else {
        out += (i === 0 ? '' : '.') + t;
      }
    }
    return out;
  }

  function isSamePrimitive(a, b) {
    if (a === b) return true; // handles -0 === 0
    return Number.isNaN(a) && Number.isNaN(b);
  }

  function computeSaveDiff(origRoot, currRoot, maxEntries) {
    const limit = typeof maxEntries === 'number' && maxEntries > 0 ? maxEntries : 500;
    const diffs = [];
    const activeOrig = new Set();
    const activeCurr = new Set();

    function pushDiff(tokens, before, after, type) {
      if (diffs.length >= limit) return;
      diffs.push({
        path: formatPath(tokens),
        pathTokens: tokens.slice(),
        before,
        after,
        type
      });
    }

    function compare(a, b, tokens) {
      if (diffs.length >= limit) return;
      if (isSamePrimitive(a, b)) return;

      const aIsObj = a !== null && typeof a === 'object';
      const bIsObj = b !== null && typeof b === 'object';

      if (!aIsObj || !bIsObj) {
        const type = a === undefined ? 'added' : (b === undefined ? 'removed' : 'changed');
        pushDiff(tokens, a, b, type);
        return;
      }

      // Typed arrays / Uint8Array
      const aIsBin = a instanceof Uint8Array;
      const bIsBin = b instanceof Uint8Array;
      if (aIsBin || bIsBin) {
        if (!(aIsBin && bIsBin) || !uint8Equal(a, b)) {
          pushDiff(tokens, a, b, 'changed');
        }
        return;
      }

      // Array vs plain object mismatch
      const aIsArr = Array.isArray(a);
      const bIsArr = Array.isArray(b);
      if (aIsArr !== bIsArr) {
        pushDiff(tokens, a, b, 'changed');
        return;
      }

      // Circular reference guard (active ancestor tracking)
      if (activeOrig.has(a) || activeCurr.has(b)) {
        return;
      }
      activeOrig.add(a);
      activeCurr.add(b);

      try {
        if (aIsArr) {
          const maxLen = Math.max(a.length, b.length);
          for (let i = 0; i < maxLen; i++) {
            if (diffs.length >= limit) break;
            const hasA = i < a.length;
            const hasB = i < b.length;
            tokens.push(i);
            if (!hasA && hasB) {
              pushDiff(tokens, undefined, b[i], 'added');
            } else if (hasA && !hasB) {
              pushDiff(tokens, a[i], undefined, 'removed');
            } else {
              compare(a[i], b[i], tokens);
            }
            tokens.pop();
          }
        } else {
          const keysA = Object.keys(a);
          const keysB = Object.keys(b);
          const seen = new Set();

          for (let i = 0; i < keysA.length; i++) {
            if (diffs.length >= limit) break;
            const k = keysA[i];
            seen.add(k);
            tokens.push(k);
            if (!Object.prototype.hasOwnProperty.call(b, k)) {
              pushDiff(tokens, a[k], undefined, 'removed');
            } else {
              compare(a[k], b[k], tokens);
            }
            tokens.pop();
          }

          for (let i = 0; i < keysB.length; i++) {
            if (diffs.length >= limit) break;
            const k = keysB[i];
            if (seen.has(k)) continue;
            tokens.push(k);
            pushDiff(tokens, undefined, b[k], 'added');
            tokens.pop();
          }
        }
      } finally {
        activeOrig.delete(a);
        activeCurr.delete(b);
      }
    }

    compare(origRoot, currRoot, []);
    return diffs;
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
