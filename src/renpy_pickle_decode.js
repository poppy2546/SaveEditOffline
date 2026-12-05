// Pure JavaScript Python Pickle Protocol 2-5 Decoder for Ren'Py saves
(function (root) {
  'use strict';

  const utf8Decoder = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8') : null;

  function decodeUtf8(bytes, start, end) {
    const slice = bytes.subarray(start, end);
    if (utf8Decoder) return utf8Decoder.decode(slice);
    if (typeof Buffer !== 'undefined') return Buffer.from(slice).toString('utf8');
    let out = '';
    for (let i = 0; i < slice.length; i++) out += String.fromCharCode(slice[i]);
    return out;
  }

  function makeTuple(items) {
    Object.defineProperty(items, '__pickle_tuple__', {
      value: true,
      enumerable: false,
      configurable: true
    });
    return items;
  }

  function setDictItem(dict, key, val) {
    if (dict && dict.__pickle__ === 'object') {
      if (!dict.dictItems) dict.dictItems = [];
      dict.dictItems.push([key, val]);
      return;
    }
    if (dict.__pickle_entries__) {
      const entries = dict.__pickle_entries__;
      const isPrim = key === null || typeof key === 'string' || typeof key === 'number' || typeof key === 'boolean';
      if (isPrim) {
        for (let i = 0; i < entries.length; i++) {
          if (entries[i][0] === key) {
            entries[i][1] = val;
            if (typeof key === 'string' && key !== '__proto__') dict[key] = val;
            return;
          }
        }
      }
      entries.push([key, val]);
      if (typeof key === 'string' && key !== '__proto__') dict[key] = val;
      return;
    }
    if (typeof key === 'string' && key !== '__proto__') {
      dict[key] = val;
      return;
    }
    // Upgrade plain dict to preserve non-string / __proto__ keys losslessly
    const entries = Object.keys(dict).map(k => [k, dict[k]]);
    entries.push([key, val]);
    Object.defineProperty(dict, '__pickle_entries__', {
      value: entries,
      enumerable: false,
      configurable: true,
      writable: true
    });
  }

  function appendItem(target, item) {
    if (Array.isArray(target)) {
      target.push(item);
    } else if (target && target.__pickle__ === 'object') {
      if (!target.items) target.items = [];
      target.items.push(item);
    } else {
      throw new Error('Pickle APPEND target is not a list or object');
    }
  }

  function addSetItems(target, items) {
    if (target && (target.__pickle__ === 'set' || target.__pickle__ === 'object')) {
      if (!target.items) target.items = [];
      for (let i = 0; i < items.length; i++) target.items.push(items[i]);
    } else {
      throw new Error('Pickle ADDITEMS target is not a set or object');
    }
  }

  function decodeLong(bytes, start, len) {
    if (len === 0) return 0;
    let val = 0n;
    for (let i = len - 1; i >= 0; i--) {
      val = (val << 8n) | BigInt(bytes[start + i]);
    }
    if (bytes[start + len - 1] & 0x80) {
      val -= 1n << BigInt(len * 8);
    }
    if (val >= -9007199254740991n && val <= 9007199254740991n) {
      return Number(val);
    }
    return { __pickle__: 'bigint', value: val.toString() };
  }

  class PickleReader {
    constructor(buffer) {
      this.bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
      this.view = new DataView(this.bytes.buffer, this.bytes.byteOffset, this.bytes.byteLength);
      this.pos = 0;
      this.stack = [];
      this.metastack = [];
      this.memo = [];
      this.protocol = 0;
    }

    u8() { return this.bytes[this.pos++]; }
    u16() { const v = this.view.getUint16(this.pos, true); this.pos += 2; return v; }
    i32() { const v = this.view.getInt32(this.pos, true); this.pos += 4; return v; }
    u32() { const v = this.view.getUint32(this.pos, true); this.pos += 4; return v; }
    u64() {
      const lo = this.view.getUint32(this.pos, true);
      const hi = this.view.getUint32(this.pos + 4, true);
      this.pos += 8;
      return lo + hi * 4294967296;
    }
    f64be() { const v = this.view.getFloat64(this.pos, false); this.pos += 8; return v; }

    readLine() {
      const start = this.pos;
      while (this.pos < this.bytes.length && this.bytes[this.pos] !== 0x0a) this.pos++;
      if (this.pos >= this.bytes.length) throw new Error('Pickle unexpected EOF reading line');
      const s = decodeUtf8(this.bytes, start, this.pos);
      this.pos++; // skip \n
      return s;
    }

    readStr(len) {
      const s = decodeUtf8(this.bytes, this.pos, this.pos + len);
      this.pos += len;
      return s;
    }

    readBytes(len) {
      const out = this.bytes.slice(this.pos, this.pos + len);
      this.pos += len;
      return out;
    }

    popMark() {
      if (this.metastack.length === 0) throw new Error('Pickle metastack underflow');
      const mark = this.metastack.pop();
      return this.stack.splice(mark);
    }

    top() {
      if (this.stack.length === 0) throw new Error('Pickle stack underflow');
      return this.stack[this.stack.length - 1];
    }

    pop() {
      if (this.stack.length === 0) throw new Error('Pickle stack underflow');
      return this.stack.pop();
    }

    read() {
      const len = this.bytes.length;
      while (this.pos < len) {
        const op = this.bytes[this.pos++];
        switch (op) {
          case 0x80: this.protocol = this.u8(); break; // PROTO
          case 0x95: this.pos += 8; break; // FRAME
          case 0x2e: return { protocol: this.protocol, value: this.pop() }; // STOP
          case 0x28: this.metastack.push(this.stack.length); break; // MARK
          case 0x30: this.pop(); break; // POP
          case 0x31: this.popMark(); break; // POP_MARK
          case 0x32: this.stack.push(this.top()); break; // DUP
          case 0x4e: this.stack.push(null); break; // NONE
          case 0x88: this.stack.push(true); break; // NEWTRUE
          case 0x89: this.stack.push(false); break; // NEWFALSE
          case 0x4a: this.stack.push(this.i32()); break; // BININT
          case 0x4b: this.stack.push(this.u8()); break; // BININT1
          case 0x4d: this.stack.push(this.u16()); break; // BININT2
          case 0x8a: { // LONG1
            const n = this.u8();
            this.stack.push(decodeLong(this.bytes, this.pos, n));
            this.pos += n;
            break;
          }
          case 0x8b: { // LONG4
            const n = this.i32();
            if (n < 0) throw new Error('Pickle negative LONG4 length');
            this.stack.push(decodeLong(this.bytes, this.pos, n));
            this.pos += n;
            break;
          }
          case 0x47: this.stack.push(this.f64be()); break; // BINFLOAT
          case 0x8c: this.stack.push(this.readStr(this.u8())); break; // SHORT_BINUNICODE
          case 0x58: this.stack.push(this.readStr(this.u32())); break; // BINUNICODE
          case 0x8d: this.stack.push(this.readStr(this.u64())); break; // BINUNICODE8
          case 0x43: this.stack.push({ __pickle__: 'bytes', data: this.readBytes(this.u8()) }); break; // SHORT_BINBYTES
          case 0x42: this.stack.push({ __pickle__: 'bytes', data: this.readBytes(this.u32()) }); break; // BINBYTES
          case 0x8e: this.stack.push({ __pickle__: 'bytes', data: this.readBytes(this.u64()) }); break; // BINBYTES8
          case 0x96: this.stack.push({ __pickle__: 'bytearray', data: this.readBytes(this.u64()) }); break; // BYTEARRAY8
          case 0x29: this.stack.push(makeTuple([])); break; // EMPTY_TUPLE
          case 0x74: this.stack.push(makeTuple(this.popMark())); break; // TUPLE
          case 0x85: this.stack.push(makeTuple([this.pop()])); break; // TUPLE1
          case 0x86: { const b = this.pop(); this.stack.push(makeTuple([this.pop(), b])); break; } // TUPLE2
          case 0x87: { const c = this.pop(), b = this.pop(); this.stack.push(makeTuple([this.pop(), b, c])); break; } // TUPLE3
          case 0x5d: this.stack.push([]); break; // EMPTY_LIST
          case 0x61: { const item = this.pop(); appendItem(this.top(), item); break; } // APPEND
          case 0x65: { // APPENDS
            const items = this.popMark();
            const target = this.top();
            for (let i = 0; i < items.length; i++) appendItem(target, items[i]);
            break;
          }
          case 0x7d: this.stack.push({}); break; // EMPTY_DICT
          case 0x73: { const v = this.pop(), k = this.pop(); setDictItem(this.top(), k, v); break; } // SETITEM
          case 0x75: { // SETITEMS
            const items = this.popMark();
            const dict = this.top();
            for (let i = 0; i < items.length; i += 2) setDictItem(dict, items[i], items[i + 1]);
            break;
          }
          case 0x8f: this.stack.push({ __pickle__: 'set', items: [] }); break; // EMPTY_SET
          case 0x90: { const items = this.popMark(); addSetItems(this.top(), items); break; } // ADDITEMS
          case 0x91: this.stack.push({ __pickle__: 'frozenset', items: this.popMark() }); break; // FROZENSET
          case 0x63: { // GLOBAL
            const module = this.readLine(), name = this.readLine();
            this.stack.push({ __pickle__: 'global', module, name });
            break;
          }
          case 0x93: { // STACK_GLOBAL
            const name = this.pop(), module = this.pop();
            this.stack.push({ __pickle__: 'global', module, name });
            break;
          }
          case 0x52: { const args = this.pop(), cls = this.pop(); this.stack.push({ __pickle__: 'object', cls, op: 'reduce', args }); break; } // REDUCE
          case 0x81: { const args = this.pop(), cls = this.pop(); this.stack.push({ __pickle__: 'object', cls, op: 'newobj', args }); break; } // NEWOBJ
          case 0x92: { const kwargs = this.pop(), args = this.pop(), cls = this.pop(); this.stack.push({ __pickle__: 'object', cls, op: 'newobj_ex', args, kwargs }); break; } // NEWOBJ_EX
          case 0x62: { // BUILD
            const state = this.pop(), inst = this.top();
            if (inst && inst.__pickle__ === 'object') inst.state = state;
            else throw new Error('Pickle BUILD target is not an object');
            break;
          }
          case 0x71: this.memo[this.u8()] = this.top(); break; // BINPUT
          case 0x72: this.memo[this.u32()] = this.top(); break; // LONG_BINPUT
          case 0x94: this.memo.push(this.top()); break; // MEMOIZE
          case 0x68: this.stack.push(this.memo[this.u8()]); break; // BINGET
          case 0x6a: this.stack.push(this.memo[this.u32()]); break; // LONG_BINGET
          default:
            throw new Error(`Unsupported Pickle opcode 0x${op.toString(16)} at offset ${this.pos - 1}`);
        }
      }
      throw new Error('Pickle stream ended without STOP opcode');
    }
  }

  const RenpyPickleDecode = {
    decode(buffer) {
      return new PickleReader(buffer).read();
    },
    isTuple(val) {
      return Array.isArray(val) && val.__pickle_tuple__ === true;
    },
    getDictEntries(dict) {
      if (!dict) return [];
      if (dict.__pickle__ === 'object') return dict.dictItems || [];
      if (dict.__pickle_entries__) return dict.__pickle_entries__;
      return Object.keys(dict).map(k => [k, dict[k]]);
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RenpyPickleDecode;
  root.RenpyPickleDecode = RenpyPickleDecode;
})(typeof window !== 'undefined' ? window : globalThis);
