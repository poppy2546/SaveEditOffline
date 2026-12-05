(function (root) {
  'use strict';

  const bin = root.SaveFormatBinaryUtils || (typeof require === 'function' ? require('./binary_utils.js') : null);
  const {
    LSD_HEADER,
    utf8Encode,
    utf8Decode,
    startsWithBytes,
    concatUint8Arrays,
    arraysShallowEqual,
    objectsShallowEqual,
    readBer,
    encodeBer,
    decodeBerSingle
  } = bin;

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
        const itemIds = [];
        const itemCounts = [];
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

  const api = {
    parseSubchunks,
    encodeSubchunks,
    setOrAddSubchunk,
    parseLsd,
    serializeLsd
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.SaveFormatLsd = api;
})(typeof window !== 'undefined' ? window : globalThis);
