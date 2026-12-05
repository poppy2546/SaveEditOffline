// Pure JavaScript Python Pickle Protocol 2-5 Encoder for Ren'Py saves
(function (root) {
  'use strict';

  const utf8Encoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;

  function encodeUtf8(str) {
    if (utf8Encoder) return utf8Encoder.encode(str);
    if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(str, 'utf8'));
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        c = 0x10000 + ((c - 0xd800) << 10) + (str.charCodeAt(++i) - 0xdc00);
        out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 0x3f), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      } else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return new Uint8Array(out);
  }

  function encodeBigIntBytes(n) {
    if (n === 0n) return [];
    const bytes = [];
    let x = n;
    while (true) {
      const b = Number(x & 0xffn);
      bytes.push(b);
      x >>= 8n;
      if ((x === 0n && (b & 0x80) === 0) || (x === -1n && (b & 0x80) !== 0)) break;
    }
    return bytes;
  }

  function getDictEntries(dict) {
    if (!dict.__pickle_entries__) {
      const keys = Object.keys(dict);
      const entries = new Array(keys.length);
      for (let i = 0; i < keys.length; i++) entries[i] = [keys[i], dict[keys[i]]];
      return entries;
    }
    const entries = [];
    const seen = new Set();
    const raw = dict.__pickle_entries__;
    for (let i = 0; i < raw.length; i++) {
      const k = raw[i][0];
      if (typeof k === 'string' && k !== '__proto__') {
        if (Object.prototype.hasOwnProperty.call(dict, k)) {
          entries.push([k, dict[k]]);
          seen.add(k);
        }
      } else {
        entries.push([k, raw[i][1]]);
      }
    }
    const keys = Object.keys(dict);
    for (let i = 0; i < keys.length; i++) {
      if (!seen.has(keys[i])) entries.push([keys[i], dict[keys[i]]]);
    }
    return entries;
  }

  class PickleWriter {
    constructor(protocol) {
      this.proto = protocol >= 2 && protocol <= 5 ? protocol : 2;
      this.buf = new Uint8Array(65536);
      this.view = new DataView(this.buf.buffer);
      this.pos = 0;
      this.memoCount = 0;
      this.objMemo = new Map();
      this.strMemo = new Map();
      this.globalMemo = new Map();
    }

    ensure(n) {
      if (this.pos + n <= this.buf.length) return;
      let cap = this.buf.length;
      while (cap < this.pos + n) cap *= 2;
      const next = new Uint8Array(cap);
      next.set(this.buf.subarray(0, this.pos));
      this.buf = next;
      this.view = new DataView(this.buf.buffer);
    }

    u8(v) { this.ensure(1); this.buf[this.pos++] = v & 0xff; }
    u16(v) { this.ensure(2); this.view.setUint16(this.pos, v, true); this.pos += 2; }
    i32(v) { this.ensure(4); this.view.setInt32(this.pos, v, true); this.pos += 4; }
    u32(v) { this.ensure(4); this.view.setUint32(this.pos, v, true); this.pos += 4; }
    u64(v) {
      this.ensure(8);
      this.view.setUint32(this.pos, v >>> 0, true);
      this.view.setUint32(this.pos + 4, Math.floor(v / 4294967296) >>> 0, true);
      this.pos += 8;
    }
    f64be(v) { this.ensure(8); this.view.setFloat64(this.pos, v, false); this.pos += 8; }
    writeBytes(bytes) {
      this.ensure(bytes.length);
      this.buf.set(bytes, this.pos);
      this.pos += bytes.length;
    }

    putMemo(ref, keyMap, key) {
      const id = this.memoCount++;
      if (keyMap) keyMap.set(key, id);
      else if (ref !== null && ref !== undefined) this.objMemo.set(ref, id);
      if (this.proto >= 4) { this.u8(0x94); } // MEMOIZE
      else if (id <= 0xff) { this.u8(0x71); this.u8(id); } // BINPUT
      else { this.u8(0x72); this.u32(id); } // LONG_BINPUT
    }

    writeGet(id) {
      if (id <= 0xff) { this.u8(0x68); this.u8(id); } // BINGET
      else { this.u8(0x6a); this.u32(id); } // LONG_BINGET
    }

    writeString(str) {
      const memoId = this.strMemo.get(str);
      if (memoId !== undefined) { this.writeGet(memoId); return; }
      const bytes = encodeUtf8(str);
      if (this.proto >= 4 && bytes.length <= 0xff) {
        this.u8(0x8c); this.u8(bytes.length); // SHORT_BINUNICODE
      } else if (bytes.length <= 0xffffffff) {
        this.u8(0x58); this.u32(bytes.length); // BINUNICODE
      } else {
        this.u8(0x8d); this.u64(bytes.length); // BINUNICODE8
      }
      this.writeBytes(bytes);
      this.putMemo(null, this.strMemo, str);
    }

    writeLong(n) {
      const bytes = encodeBigIntBytes(n);
      if (bytes.length <= 0xff) { this.u8(0x8a); this.u8(bytes.length); } // LONG1
      else { this.u8(0x8b); this.i32(bytes.length); } // LONG4
      this.writeBytes(bytes);
    }

    writeBytesOp(bytes) {
      const len = bytes.length;
      if (len <= 0xff) { this.u8(0x43); this.u8(len); } // SHORT_BINBYTES
      else if (len <= 0xffffffff) { this.u8(0x42); this.u32(len); } // BINBYTES
      else { this.u8(0x8e); this.u64(len); } // BINBYTES8
      this.writeBytes(bytes);
    }

    writeGlobal(module, name, ref) {
      const gKey = module + '\0' + name;
      const memoId = this.globalMemo.get(gKey);
      if (memoId !== undefined) { this.writeGet(memoId); return; }
      if (this.proto >= 4) {
        this.writeString(module);
        this.writeString(name);
        this.u8(0x93); // STACK_GLOBAL
      } else {
        this.u8(0x63); // GLOBAL
        this.writeBytes(encodeUtf8(module + '\n' + name + '\n'));
      }
      this.putMemo(null, this.globalMemo, gKey);
      if (ref) this.objMemo.set(ref, this.globalMemo.get(gKey));
    }

    writeTuple(arr) {
      const len = arr.length;
      if (len === 0) { this.u8(0x29); return; } // EMPTY_TUPLE
      if (len <= 3) {
        for (let i = 0; i < len; i++) this.writeValue(arr[i]);
        this.u8(len === 1 ? 0x85 : len === 2 ? 0x86 : 0x87); // TUPLE1/2/3
      } else {
        this.u8(0x28); // MARK
        for (let i = 0; i < len; i++) this.writeValue(arr[i]);
        this.u8(0x74); // TUPLE
      }
      this.putMemo(arr);
    }

    writeAppends(items, isSet) {
      if (!items || items.length === 0) return;
      if (!isSet && items.length === 1) {
        this.writeValue(items[0]);
        this.u8(0x61); // APPEND
        return;
      }
      const op = isSet ? 0x90 : 0x65; // ADDITEMS : APPENDS
      for (let i = 0; i < items.length; i += 1000) {
        const end = Math.min(i + 1000, items.length);
        this.u8(0x28); // MARK
        for (let j = i; j < end; j++) this.writeValue(items[j]);
        this.u8(op);
      }
    }

    writeSetItems(entries) {
      if (!entries || entries.length === 0) return;
      if (entries.length === 1) {
        this.writeValue(entries[0][0]);
        this.writeValue(entries[0][1]);
        this.u8(0x73); // SETITEM
        return;
      }
      for (let i = 0; i < entries.length; i += 1000) {
        const end = Math.min(i + 1000, entries.length);
        this.u8(0x28); // MARK
        for (let j = i; j < end; j++) {
          this.writeValue(entries[j][0]);
          this.writeValue(entries[j][1]);
        }
        this.u8(0x75); // SETITEMS
      }
    }

    writeObject(val) {
      this.writeValue(val.cls);
      this.writeValue(val.args);
      if (val.op === 'newobj_ex') { this.writeValue(val.kwargs || {}); this.u8(0x92); }
      else if (val.op === 'newobj') { this.u8(0x81); }
      else { this.u8(0x52); }
      this.putMemo(val);
      if (val.items && val.items.length > 0) {
        this.writeAppends(val.items, val.cls && val.cls.name === 'RevertableSet' && this.proto >= 4);
      }
      if (val.dictItems && val.dictItems.length > 0) this.writeSetItems(val.dictItems);
      if (Object.prototype.hasOwnProperty.call(val, 'state') && val.state !== undefined) {
        this.writeValue(val.state);
        this.u8(0x62); // BUILD
      }
    }

    writeValue(val) {
      if (val === null || val === undefined) { this.u8(0x4e); return; } // NONE
      const t = typeof val;
      if (t === 'boolean') { this.u8(val ? 0x88 : 0x89); return; } // NEWTRUE / NEWFALSE
      if (t === 'number') {
        if (Number.isInteger(val) && !Object.is(val, -0)) {
          if (val >= 0 && val <= 0xff) { this.u8(0x4b); this.u8(val); } // BININT1
          else if (val >= 0 && val <= 0xffff) { this.u8(0x4d); this.u16(val); } // BININT2
          else if (val >= -0x80000000 && val <= 0x7fffffff) { this.u8(0x4a); this.i32(val); } // BININT
          else { this.writeLong(BigInt(val)); }
        } else {
          this.u8(0x47); this.f64be(val); // BINFLOAT
        }
        return;
      }
      if (t === 'bigint') { this.writeLong(val); return; }
      if (t === 'string') { this.writeString(val); return; }

      const memoId = this.objMemo.get(val);
      if (memoId !== undefined) { this.writeGet(memoId); return; }

      if (Array.isArray(val)) {
        if (val.__pickle_tuple__ === true) { this.writeTuple(val); return; }
        this.u8(0x5d); // EMPTY_LIST
        this.putMemo(val);
        this.writeAppends(val, false);
        return;
      }

      const tag = val.__pickle__;
      if (tag === 'bigint') { this.writeLong(BigInt(val.value)); return; }
      if (tag === 'bytes') {
        const b = val.data instanceof Uint8Array ? val.data : new Uint8Array(val.data);
        this.writeBytesOp(b);
        this.putMemo(val);
        return;
      }
      if (tag === 'bytearray') {
        const b = val.data instanceof Uint8Array ? val.data : new Uint8Array(val.data);
        if (this.proto >= 5) {
          this.u8(0x96); this.u64(b.length); this.writeBytes(b); // BYTEARRAY8
        } else {
          this.writeGlobal('builtins', 'bytearray');
          this.writeBytesOp(b);
          this.u8(0x85); this.u8(0x52); // TUPLE1, REDUCE
        }
        this.putMemo(val);
        return;
      }
      if (tag === 'global') { this.writeGlobal(val.module, val.name, val); return; }
      if (tag === 'set') {
        if (this.proto >= 4) {
          this.u8(0x8f); // EMPTY_SET
          this.putMemo(val);
          this.writeAppends(val.items, true);
        } else {
          this.writeGlobal('builtins', 'set');
          this.u8(0x5d); // EMPTY_LIST
          this.writeAppends(val.items, false);
          this.u8(0x85); this.u8(0x52); // TUPLE1, REDUCE
          this.putMemo(val);
        }
        return;
      }
      if (tag === 'frozenset') {
        if (this.proto >= 4) {
          this.u8(0x28); // MARK
          for (let i = 0; i < val.items.length; i++) this.writeValue(val.items[i]);
          this.u8(0x91); // FROZENSET
        } else {
          this.writeGlobal('builtins', 'frozenset');
          this.u8(0x5d); // EMPTY_LIST
          this.writeAppends(val.items, false);
          this.u8(0x85); this.u8(0x52); // TUPLE1, REDUCE
        }
        this.putMemo(val);
        return;
      }
      if (tag === 'object') { this.writeObject(val); return; }

      // Plain dict (with optional __pickle_entries__)
      this.u8(0x7d); // EMPTY_DICT
      this.putMemo(val);
      this.writeSetItems(getDictEntries(val));
    }

    encode(rootValue) {
      this.u8(0x80); this.u8(this.proto); // PROTO
      this.writeValue(rootValue);
      this.u8(0x2e); // STOP
      return this.buf.slice(0, this.pos);
    }
  }

  const RenpyPickleEncode = {
    encode(value, options) {
      let proto = 2;
      if (typeof options === 'number') proto = options;
      else if (options && typeof options.protocol === 'number') proto = options.protocol;
      return new PickleWriter(proto).encode(value);
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RenpyPickleEncode;
  root.RenpyPickleEncode = RenpyPickleEncode;
})(typeof window !== 'undefined' ? window : globalThis);
