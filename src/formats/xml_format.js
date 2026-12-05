(function (root) {
  'use strict';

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
      pos += 4;
      const end = input.indexOf('-->', pos);
      if (end === -1) throw new Error('XML syntax error: unclosed comment.');
      const value = input.slice(pos, end);
      pos = end + 3;
      return { type: 'comment', value };
    }

    function readCdata() {
      pos += 9;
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

  const api = {
    unescapeXml,
    escapeXmlText,
    escapeXmlAttr,
    parseXml,
    serializeXmlNode,
    serializeXml,
    looksLikeXml
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.SaveFormatXml = api;
})(typeof window !== 'undefined' ? window : globalThis);
