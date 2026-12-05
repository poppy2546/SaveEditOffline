'use strict';

const assert = require('assert');
const path = require('path');
const pako = require(path.resolve(__dirname, '../../pako.min.js'));
const LZString = require(path.resolve(__dirname, '../../node_modules/lz-string/libs/lz-string.min.js'));
const { RubyMarshal } = require(path.resolve(__dirname, '../../ruby_marshal.js'));
const RenpyZip = require(path.resolve(__dirname, '../../src/renpy_zip.js'));
const RenpyPickleDecode = require(path.resolve(__dirname, '../../src/renpy_pickle_decode.js'));
const RenpyPickleEncode = require(path.resolve(__dirname, '../../src/renpy_pickle_encode.js'));
const SaveFormats = require(path.resolve(__dirname, '../../src/save_formats.js'));
const { createAppHarness } = require(path.resolve(__dirname, 'app_harness.js'));

const libs = { pako, LZString, RubyMarshal, RenpyZip, RenpyPickleDecode, RenpyPickleEncode };

function makeTuple(items) {
  const arr = items.slice();
  Object.defineProperty(arr, '__pickle_tuple__', { value: true, enumerable: false, configurable: true });
  return arr;
}

function makeRevertableFixture() {
  const shared = {
    __pickle__: 'object',
    cls: { __pickle__: 'global', module: 'renpy.revertable', name: 'RevertableObject' },
    op: 'newobj',
    args: makeTuple([{ __pickle__: 'global', module: 'renpy.revertable', name: 'RevertableObject' }]),
    state: { hp: 100, tag: 'hero' }
  };
  shared.state.selfRef = shared;

  const revDict = {
    __pickle__: 'object',
    cls: { __pickle__: 'global', module: 'renpy.revertable', name: 'RevertableDict' },
    op: 'newobj',
    args: makeTuple([{ __pickle__: 'global', module: 'renpy.revertable', name: 'RevertableDict' }]),
    dictItems: [['strKey', 'val'], [1, 'intKeyVal'], [null, 'noneKeyVal']]
  };

  const revList = {
    __pickle__: 'object',
    cls: { __pickle__: 'global', module: 'renpy.revertable', name: 'RevertableList' },
    op: 'newobj',
    args: makeTuple([{ __pickle__: 'global', module: 'renpy.revertable', name: 'RevertableList' }]),
    items: [10, 20, 'thirty']
  };

  const revSet = {
    __pickle__: 'object',
    cls: { __pickle__: 'global', module: 'renpy.revertable', name: 'RevertableSet' },
    op: 'newobj',
    args: makeTuple([{ __pickle__: 'global', module: 'renpy.revertable', name: 'RevertableSet' }]),
    items: ['alpha', 'beta'],
    state: makeTuple([1])
  };

  const roots = {
    'store.gold': 500,
    'store.player_name': 'Alya ☆',
    'store.flag': true,
    'store.ratio': 3.5,
    'store.neg_zero': -0,
    'store.none_val': null,
    'store.big_int': { __pickle__: 'bigint', value: '9007199254740993123' },
    'store.raw_bytes': { __pickle__: 'bytes', data: new Uint8Array([1, 2, 3, 255]) },
    'store.tup': makeTuple([1, 'two', false]),
    'store.tags': { __pickle__: 'set', items: ['route_a', 7] },
    'store.frozen': { __pickle__: 'frozenset', items: ['x', 'y'] },
    'store.rev_dict': revDict,
    'store.rev_list': revList,
    'store.rev_set': revSet,
    'store.hero': shared
  };

  const logObj = {
    __pickle__: 'object',
    cls: { __pickle__: 'global', module: 'renpy.rollback', name: 'RollbackLog' },
    op: 'newobj',
    args: makeTuple([{ __pickle__: 'global', module: 'renpy.rollback', name: 'RollbackLog' }]),
    state: { current: shared, log: [makeTuple(['label_start', 1])] }
  };

  return makeTuple([roots, logObj]);
}

function buildSyntheticSaveBytes(protocol) {
  const fixture = makeRevertableFixture();
  const logBytes = RenpyPickleEncode.encode(fixture, { protocol });
  const pngStub = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const jsonBytes = new TextEncoder().encode(JSON.stringify({ _save_name: 'Test Slot', _renpy_version: '8.5.0' }));
  const verBytes = new TextEncoder().encode(protocol === 5 ? "Ren'Py 8.5.0.25010101" : "Ren'Py 8.2.1.24030402");
  const sigBytes = new Uint8Array(64).fill(0xab);

  return RenpyZip.build([
    { name: 'screenshot.png', data: pngStub, method: RenpyZip.METHOD_STORE },
    { name: 'extra_info', data: new Uint8Array(0), method: RenpyZip.METHOD_DEFLATE },
    { name: 'json', data: jsonBytes, method: RenpyZip.METHOD_DEFLATE },
    { name: 'renpy_version', data: verBytes, method: RenpyZip.METHOD_DEFLATE },
    { name: 'log', data: logBytes, method: RenpyZip.METHOD_DEFLATE },
    { name: 'signatures', data: sigBytes, method: RenpyZip.METHOD_DEFLATE }
  ], { pako });
}

module.exports = async function runRenpyPickleUnitTests(it) {
  await it('RenpyZip: CRC32, store/deflate build & parse, and rebuild strips stale signatures', () => {
    const sample = new TextEncoder().encode('hello renpy');
    assert.strictEqual(RenpyZip.crc32(sample), 978982145);

    const zipBytes = buildSyntheticSaveBytes(2);
    const parsed = RenpyZip.parse(zipBytes, { pako });
    assert.strictEqual(parsed.entries.length, 6);
    assert.ok(parsed.byName.log);
    assert.ok(parsed.byName.signatures);
    assert.strictEqual(parsed.byName.screenshot_png || parsed.byName['screenshot.png'] ? true : false, true);

    const newLog = new Uint8Array([0x80, 0x02, 0x4e, 0x2e]); // PROTO 2, NONE, STOP
    const rebuilt = RenpyZip.rebuild(parsed, newLog, { pako });
    const reparsed = RenpyZip.parse(rebuilt, { pako });
    assert.strictEqual(reparsed.byName.signatures, undefined, 'signatures should be stripped on rebuild');
    assert.deepStrictEqual(reparsed.byName.log.data, newLog);
    assert.deepStrictEqual(reparsed.byName['screenshot.png'].data, parsed.byName['screenshot.png'].data);
    assert.deepStrictEqual(reparsed.byName.renpy_version.data, parsed.byName.renpy_version.data);
  });

  for (const proto of [2, 5]) {
    await it(`RenpyPickle: Protocol ${proto} encode -> decode -> edit -> re-encode round-trip`, () => {
      const fixture = makeRevertableFixture();
      const encoded = RenpyPickleEncode.encode(fixture, { protocol: proto });
      const decoded = RenpyPickleDecode.decode(encoded);
      assert.strictEqual(decoded.protocol, proto);
      assert.strictEqual(RenpyPickleDecode.isTuple(decoded.value), true);

      const [roots, logObj] = decoded.value;
      assert.strictEqual(roots['store.gold'], 500);
      assert.strictEqual(roots['store.player_name'], 'Alya ☆');
      assert.strictEqual(roots['store.flag'], true);
      assert.strictEqual(roots['store.ratio'], 3.5);
      assert.strictEqual(Object.is(roots['store.neg_zero'], -0), true);
      assert.strictEqual(roots['store.none_val'], null);
      assert.strictEqual(roots['store.big_int'].value, '9007199254740993123');
      assert.deepStrictEqual(Array.from(roots['store.raw_bytes'].data), [1, 2, 3, 255]);
      assert.strictEqual(RenpyPickleDecode.isTuple(roots['store.tup']), true);
      if (proto >= 4) {
        assert.strictEqual(roots['store.tags'].__pickle__, 'set');
        assert.strictEqual(roots['store.frozen'].__pickle__, 'frozenset');
      } else {
        assert.strictEqual(roots['store.tags'].__pickle__, 'object');
        assert.strictEqual(roots['store.tags'].cls.name, 'set');
        assert.strictEqual(roots['store.frozen'].__pickle__, 'object');
        assert.strictEqual(roots['store.frozen'].cls.name, 'frozenset');
      }
      assert.strictEqual(roots['store.rev_dict'].dictItems.length, 3);
      assert.deepStrictEqual(roots['store.rev_list'].items, [10, 20, 'thirty']);
      assert.deepStrictEqual(roots['store.rev_set'].items, ['alpha', 'beta']);

      // Shared & cyclic memo identity preserved
      assert.strictEqual(roots['store.hero'], logObj.state.current);
      assert.strictEqual(roots['store.hero'].state.selfRef, roots['store.hero']);

      // Edit store.* values and re-encode
      roots['store.gold'] = 99999;
      roots['store.flag'] = false;
      roots['store.player_name'] = 'Edited Hero';
      const reencoded = RenpyPickleEncode.encode(decoded.value, { protocol: proto });
      const redecoded = RenpyPickleDecode.decode(reencoded);
      const [roots2, logObj2] = redecoded.value;
      assert.strictEqual(roots2['store.gold'], 99999);
      assert.strictEqual(roots2['store.flag'], false);
      assert.strictEqual(roots2['store.player_name'], 'Edited Hero');
      assert.strictEqual(roots2['store.hero'], logObj2.state.current);
      assert.strictEqual(roots2['store.hero'].state.selfRef, roots2['store.hero']);
    });

    await it(`SaveFormats: synthetic .save (Protocol ${proto}) parse -> edit -> verify -> serialize -> re-parse`, () => {
      const saveBytes = buildSyntheticSaveBytes(proto);
      const parsed = SaveFormats.parseSaveData(saveBytes, `slot${proto}.save`, libs);
      assert.strictEqual(parsed.format, 'renpy_save');
      assert.strictEqual(parsed.engine, 'renpy');
      assert.strictEqual(parsed.meta.protocol, proto);
      assert.strictEqual(parsed.root[0]['store.gold'], 500);

      parsed.root[0]['store.gold'] = 7777;
      parsed.root[0]['store.flag'] = false;
      const rt = SaveFormats.verifyRoundTripBeforeExport(
        { root: parsed.root, format: parsed.format, meta: parsed.meta, name: `slot${proto}.save` },
        libs
      );
      assert.strictEqual(rt.ok, true, rt.error || 'Round-trip check failed');

      const out = SaveFormats.serializeSaveData(parsed.root, parsed.format, parsed.meta, libs);
      const outZip = RenpyZip.parse(out.bytes, { pako });
      assert.strictEqual(outZip.byName.signatures, undefined);
      assert.ok(outZip.byName['screenshot.png']);

      const reparsed = SaveFormats.parseSaveData(out.bytes, `slot${proto}.save`, libs);
      assert.strictEqual(reparsed.meta.protocol, proto);
      assert.strictEqual(reparsed.root[0]['store.gold'], 7777);
      assert.strictEqual(reparsed.root[0]['store.flag'], false);
    });
  }

  await it('RenpyUI (save_renpy.js): default filter hides _* and complex objects, toggles work, and priority sort + card wrap apply', () => {
    const harness = createAppHarness();
    const saveBytes = buildSyntheticSaveBytes(5);
    const parsed = SaveFormats.parseSaveData(saveBytes, '1-1-LT1.save', libs);
    const origParsed = SaveFormats.parseSaveData(saveBytes, '1-1-LT1.save', libs);
    parsed.root[0]['store._history'] = true;
    parsed.root[0]['store._last_say_who'] = 'narrator';
    parsed.root[0]['store.alpha_misc'] = 'abc';
    parsed.root[0]['store.zeta_love'] = 42;
    parsed.root[0]['store.very_long_variable_name_without_truncation'] = 99;

    harness.setCurrentFile({
      name: '1-1-LT1.save',
      size: saveBytes.length,
      format: parsed.format,
      engine: parsed.engine,
      meta: parsed.meta,
      parsedRoot: parsed.root,
      originalRoot: origParsed.root
    });
    harness.renderRenpyEditor();

    const container = harness.elementsById['variables-cards-container'];
    const badge = harness.elementsById['badge-var-count'];
    const summary = harness.elementsById['renpy-vars-summary'];
    const charStats = harness.elementsById['char-stats-container'];
    assert.ok(charStats.innerHTML.includes("Ren'Py Save Loaded"));

    // Default: _* hidden, complex objects hidden -> 5 fixture editable + 3 non-engine editable = 8
    assert.strictEqual(Number(badge.textContent), 8);
    assert.ok(summary.textContent.includes('Showing 8 (10 editable / 20 total store.*)'));

    // First child is filter bar, followed by cards; priority keys (gold, zeta_love) come before alpha_misc
    const cardKeys = container.children.slice(1).map(c => c.children[0].innerHTML);
    const goldIdx = cardKeys.findIndex(h => h.includes('>gold<'));
    const loveIdx = cardKeys.findIndex(h => h.includes('>zeta_love<'));
    const alphaIdx = cardKeys.findIndex(h => h.includes('>alpha_misc<'));
    assert.ok(goldIdx !== -1 && loveIdx !== -1 && alphaIdx !== -1);
    assert.ok(goldIdx < alphaIdx && loveIdx < alphaIdx, 'Priority keys must sort before non-priority keys');
    assert.ok(goldIdx < loveIdx, 'Priority keys must sort alphabetically');

    // Card readability: flex:1 1 140px + word-break:break-word, no nowrap/ellipsis/anywhere
    assert.ok(cardKeys[0].includes('flex:1 1 140px') && cardKeys[0].includes('word-break:break-word'));
    assert.ok(!cardKeys[0].includes('text-overflow:ellipsis') && !cardKeys[0].includes('overflow-wrap:anywhere'));

    // Toggle Show engine (_*) ON -> adds _history, _last_say_who (8 -> 10)
    const showEng = harness.elementsById['renpy-show-engine'];
    assert.strictEqual(showEng.checked, false);
    showEng.checked = true;
    showEng.onchange();
    assert.strictEqual(Number(badge.textContent), 10);

    // Toggle Editable only OFF -> shows all 20 store.* entries
    const edOnly = harness.elementsById['renpy-editable-only'];
    assert.strictEqual(edOnly.checked, true);
    edOnly.checked = false;
    edOnly.onchange();
    assert.strictEqual(Number(badge.textContent), 20);

    // Quick-filter Priority only -> shows only priority keys (gold, zeta_love)
    harness.elementsById['renpy-priority-only'].click();
    assert.strictEqual(Number(badge.textContent), 2);

    // Quick Gold bar wired to store.gold + Max Money & Affection + Max Affection
    const goldInput = harness.elementsById['quick-gold-input'];
    assert.strictEqual(Number(goldInput.value), 500);
    harness.elementsById['btn-gold-add-10k'].click();
    assert.strictEqual(parsed.root[0]['store.gold'], 10500);
    assert.strictEqual(harness.elementsById['btn-secret-godmode'].textContent, 'Max Money & Affection');
    harness.elementsById['btn-renpy-max-affection'].click();
    assert.strictEqual(parsed.root[0]['store.zeta_love'], 99);
  });

  await it('RenpyMeta (save_renpy_meta.js): QOL badges, General Quick Edit, and Characters (object + prefix)', () => {
    const harness = createAppHarness();
    const saveBytes = buildSyntheticSaveBytes(5);
    const parsed = SaveFormats.parseSaveData(saveBytes, '1-1-LT1.save', libs);
    const origParsed = SaveFormats.parseSaveData(saveBytes, '1-1-LT1.save', libs);
    parsed.root[0]['store.g_day'] = 12;
    parsed.root[0]['store.g_helen_level'] = 3;
    parsed.root[0]['store.g_helen_love'] = 55;

    assert.strictEqual(harness.getRenpyVarBadge('gold').tag, 'Money');
    assert.strictEqual(harness.getRenpyVarBadge('g_day').tag, 'Time / Day');
    assert.strictEqual(harness.getRenpyVarBadge('g_helen_love').tag, 'Affection / Relation');
    assert.strictEqual(harness.getRenpyVarBadge('alpha_misc'), null);

    harness.setCurrentFile({
      name: '1-1-LT1.save',
      size: saveBytes.length,
      format: parsed.format,
      engine: parsed.engine,
      meta: parsed.meta,
      parsedRoot: parsed.root,
      originalRoot: origParsed.root
    });
    harness.renderRenpyEditor();

    const charSkills = harness.elementsById['char-skills-panel'];
    const charDropdown = harness.elementsById['char-dropdown'];
    assert.ok(charDropdown.innerHTML.includes('Helen (2)'));
    assert.ok(!charDropdown.innerHTML.includes('Hero (2)'), 'Non-romance Hero hidden by default');
    assert.ok(charSkills.children.length >= 2);

    // Toggle Show all NPCs ON reveals Hero (2)
    const showAllNpcs = harness.elementsById['renpy-show-all-npcs'];
    showAllNpcs.checked = true;
    showAllNpcs.onchange();
    assert.ok(charDropdown.innerHTML.includes('Hero (2)'));

    const quick = harness.extractRenpyQuickEdit(parsed.root[0], origParsed.root[0]);
    assert.ok(quick.some(q => q.label === 'gold'));
    assert.ok(quick.some(q => q.label === 'g_day'));

    // RevertableDict of character ActorData objects
    const actorAmelia = {
      __pickle__: 'object',
      cls: { __pickle__: 'global', module: 'store', name: 'ActorData' },
      op: 'newobj',
      args: makeTuple([{ __pickle__: 'global', module: 'store', name: 'ActorData' }]),
      state: { love: 6, max_love: 12, pKey: 'amelia' }
    };
    const dictChars = harness.extractRenpyCharacters({
      'store.gd_InventoryActor': {
        __pickle__: 'object',
        cls: { __pickle__: 'global', module: 'renpy.revertable', name: 'RevertableDict' },
        dictItems: [['amelia', actorAmelia]]
      }
    }, null);
    assert.strictEqual(dictChars.length, 1);
    assert.strictEqual(dictChars[0].name, 'Amelia');
    assert.strictEqual(dictChars[0].entries[0].label, 'love');
    dictChars[0].entries[0].set(99);
    assert.strictEqual(actorAmelia.state.love, 99);

    // Combat Cards (MainChara.charactersInventory) + Inventory auto-detect + ADVCharacter exclusion
    const card0 = {
      __pickle__: 'object',
      cls: { __pickle__: 'global', module: 'store', name: 'CharacterSIMG' },
      state: { charID: 0, level: 15, star: 3, affinity: 7, experience: 0, maxExperience: 175 }
    };
    const mcObj = {
      __pickle__: 'object',
      cls: { __pickle__: 'global', module: 'store', name: 'MainChara' },
      state: { money: 2209, summonToken: 5, level: 43, charactersInventory: { __pickle__: 'object', cls: { __pickle__: 'global', module: 'renpy.revertable', name: 'RevertableList' }, items: [card0] } }
    };
    const advSpeaker = { __pickle__: 'object', cls: { __pickle__: 'global', module: 'renpy.character', name: 'ADVCharacter' }, state: { name: 'Ahri', who_prefix: '' } };
    const bagObj = {
      __pickle__: 'object',
      cls: { __pickle__: 'global', module: 'renpy.revertable', name: 'RevertableDict' },
      dictItems: [['gloves', { __pickle__: 'object', cls: { __pickle__: 'global', module: 'renpy.revertable', name: 'RevertableDict' }, dictItems: [['amount', 11]] }]]
    };
    const g4Roots = { 'store.mc': mcObj, 'store.ahri': advSpeaker, 'store.items_inventory': bagObj };
    assert.strictEqual(harness.findRenpyMoneyTarget(g4Roots, null).get(), 2209);
    assert.strictEqual(harness.extractRenpyCharacters(g4Roots, null).some(c => c.name === 'Ahri'), false);
    const combatCards = harness.extractRenpyCombatCards(g4Roots, null);
    assert.strictEqual(combatCards.length, 1);
    assert.ok(combatCards[0].entries.some(e => e.label === 'level' && e.get() === 15));
    const inv = harness.extractRenpyInventory(g4Roots, null);
    assert.strictEqual(inv.length, 1);
    assert.strictEqual(inv[0].name, 'gloves');
    assert.strictEqual(inv[0].get(), 11);
    inv[0].set(99);
    assert.strictEqual(bagObj.dictItems[0][1].dictItems[0][1], 99);
  });
};
