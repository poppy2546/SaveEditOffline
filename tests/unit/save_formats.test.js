const assert = require('assert');
const path = require('path');
const pako = require(path.resolve(__dirname, '../../pako.min.js'));
const LZString = require(path.resolve(__dirname, '../../node_modules/lz-string/libs/lz-string.min.js'));
const { RubyMarshal } = require(path.resolve(__dirname, '../../ruby_marshal.js'));
const SaveFormats = require(path.resolve(__dirname, '../../src/save_formats.js'));

const libs = { pako, LZString, RubyMarshal };

function encodeBer(n) {
  if (n === 0) return Buffer.from([0]);
  const out = [n & 0x7f];
  n = Math.floor(n / 128);
  while (n > 0) {
    out.push((n & 0x7f) | 0x80);
    n = Math.floor(n / 128);
  }
  out.reverse();
  return Buffer.from(out);
}

function makeChunk(id, dataBuf) {
  return Buffer.concat([encodeBer(id), encodeBer(dataBuf.length), dataBuf]);
}

function buildSampleLsd({ includeSystem = true, includeInventory = true } = {}) {
  const header = Buffer.from([0x0b, 0x4c, 0x63, 0x66, 0x53, 0x61, 0x76, 0x65, 0x44, 0x61, 0x74, 0x61]);
  const chunks = [];

  if (includeSystem) {
    const swBytes = Buffer.from([1, 0, 1]);
    const varBuf = Buffer.alloc(8);
    varBuf.writeInt32LE(42, 0);
    varBuf.writeInt32LE(-7, 4);
    const sysBody = Buffer.concat([
      makeChunk(0x20, encodeBer(3)),
      makeChunk(0x21, swBytes),
      makeChunk(0x22, encodeBer(2)),
      makeChunk(0x23, varBuf),
      Buffer.from([0x00])
    ]);
    chunks.push(makeChunk(0x65, sysBody));
  }

  // 0x6C SaveActor: 1 actor (id 1: Alex, lv 5, hp 120, mp 30)
  const actor1Subs = Buffer.concat([
    makeChunk(0x01, Buffer.from('Alex', 'utf8')),
    makeChunk(0x1f, encodeBer(5)),
    makeChunk(0x47, encodeBer(120)),
    makeChunk(0x48, encodeBer(30)),
    Buffer.from([0x00])
  ]);
  const actorsBody = Buffer.concat([encodeBer(1), encodeBer(1), actor1Subs]);
  chunks.push(makeChunk(0x6c, actorsBody));

  if (includeInventory) {
    const itemIds = Buffer.alloc(4);
    itemIds.writeInt16LE(1, 0);
    itemIds.writeInt16LE(5, 2);
    const itemCounts = Buffer.from([3, 9]);
    const invBody = Buffer.concat([
      makeChunk(0x0a, encodeBer(2)),
      makeChunk(0x0b, itemIds),
      makeChunk(0x0c, itemCounts),
      makeChunk(0x15, encodeBer(1500)),
      Buffer.from([0x00])
    ]);
    chunks.push(makeChunk(0x6d, invBody));
  }

  // Unknown chunk 0x6F to verify untouched preservation
  chunks.push(makeChunk(0x6f, Buffer.from([0xde, 0xad, 0xbe, 0xef])));

  return new Uint8Array(Buffer.concat([header, ...chunks, Buffer.from([0x00])]));
}

module.exports = async function runSaveFormatsUnitTests(it) {
  await it('SaveFormats: RPG Maker MZ text, binary, and base64 variants round-trip', () => {
    const data = { party: { _gold: 500, _items: { 1: 2 } }, actors: { _data: [null, { _name: 'Reid', _level: 10 }] } };
    const json = JSON.stringify(data);

    // mz_text
    const textBytes = Buffer.from(pako.deflate(json, { to: 'string', level: 1 }), 'utf8');
    const pText = SaveFormats.parseSaveData(textBytes, 'file1.rmmzsave', libs);
    assert.strictEqual(pText.format, 'rmmzsave');
    assert.strictEqual(pText.meta.variant, 'mz_text');
    assert.strictEqual(pText.root.party._gold, 500);
    pText.root.party._gold = 9999;
    const rtText = SaveFormats.verifyRoundTripBeforeExport({ root: pText.root, format: pText.format, meta: pText.meta, name: 'file1.rmmzsave' }, libs);
    assert.strictEqual(rtText.ok, true);

    // mz_bin
    const binBytes = pako.deflate(json, { level: 1 });
    const pBin = SaveFormats.parseSaveData(binBytes, 'file2.rmmzsave', libs);
    assert.strictEqual(pBin.format, 'rmmzsave_bin');
    assert.strictEqual(pBin.meta.variant, 'mz_bin');
    const rtBin = SaveFormats.verifyRoundTripBeforeExport({ root: pBin.root, format: pBin.format, meta: pBin.meta, name: 'file2.rmmzsave' }, libs);
    assert.strictEqual(rtBin.ok, true);

    // mz_b64
    const b64Bytes = Buffer.from(Buffer.from(binBytes).toString('base64'), 'utf8');
    const pB64 = SaveFormats.parseSaveData(b64Bytes, 'file3.rmmzsave', libs);
    assert.strictEqual(pB64.format, 'rmmzsave');
    assert.strictEqual(pB64.meta.variant, 'mz_b64');
    const rtB64 = SaveFormats.verifyRoundTripBeforeExport({ root: pB64.root, format: pB64.format, meta: pB64.meta, name: 'file3.rmmzsave' }, libs);
    assert.strictEqual(rtB64.ok, true);
  });

  await it('SaveFormats: RPG Maker MV (.rpgsave) and Ruby Marshal (.rvdata2) round-trip', () => {
    const mvData = { party: { _gold: 1234 }, switches: { _data: [null, true, false] } };
    const mvBytes = Buffer.from(LZString.compressToBase64(JSON.stringify(mvData)), 'utf8');
    const pMv = SaveFormats.parseSaveData(mvBytes, 'file1.rpgsave', libs);
    assert.strictEqual(pMv.format, 'rpgmaker_lz');
    assert.strictEqual(pMv.engine, 'mv');
    assert.strictEqual(pMv.root.party._gold, 1234);
    assert.strictEqual(SaveFormats.verifyRoundTripBeforeExport({ root: pMv.root, format: pMv.format, meta: pMv.meta, name: 'file1.rpgsave' }, libs).ok, true);

    const rubyObj = { __ruby_class__: 'Game_Party', '@gold': 777, '@steps': 42 };
    const rubyBytes = RubyMarshal.encode(rubyObj);
    const pRuby = SaveFormats.parseSaveData(rubyBytes, 'Save01.rvdata2', libs);
    assert.strictEqual(pRuby.format, 'ruby_marshal');
    assert.strictEqual(pRuby.engine, 'ruby');
    assert.strictEqual(pRuby.root['@gold'], 777);
    assert.strictEqual(SaveFormats.verifyRoundTripBeforeExport({ root: pRuby.root, format: pRuby.format, meta: pRuby.meta, name: 'Save01.rvdata2' }, libs).ok, true);
  });

  await it('SaveFormats: RPG Maker 2000/2003 (.lsd) byte-exact untouched, edited round-trip, and missing chunk synthesis', () => {
    const rawLsd = buildSampleLsd();
    const parsed = SaveFormats.parseSaveData(rawLsd, 'Save01.lsd', libs);
    assert.strictEqual(parsed.format, 'rpgmaker_lsd');
    assert.strictEqual(parsed.engine, 'lsd');
    assert.strictEqual(parsed.root.party._gold, 1500);
    assert.strictEqual(parsed.root.party._items['1'], 3);
    assert.strictEqual(parsed.root.party._items['5'], 9);
    assert.strictEqual(parsed.root.actors._data[1]._name, 'Alex');
    assert.strictEqual(parsed.root.actors._data[1]._level, 5);
    assert.strictEqual(parsed.root.variables._data[1], 42);
    assert.strictEqual(parsed.root.variables._data[2], -7);
    assert.strictEqual(parsed.root.switches._data[1], true);
    assert.strictEqual(parsed.root.switches._data[2], false);

    // Byte-exact untouched round-trip
    const untouched = SaveFormats.serializeSaveData(parsed.root, parsed.format, parsed.meta, libs);
    assert.deepStrictEqual(Buffer.from(untouched.bytes), Buffer.from(rawLsd), 'Untouched .lsd must serialize byte-identically');

    // Edited round-trip
    parsed.root.party._gold = 99999;
    parsed.root.party._items['1'] = 50;
    parsed.root.actors._data[1]._level = 99;
    parsed.root.actors._data[1]._hp = 999;
    parsed.root.variables._data[1] = -12345;
    parsed.root.switches._data[2] = true;
    const edited = SaveFormats.serializeSaveData(parsed.root, parsed.format, parsed.meta, libs);
    const reparsed = SaveFormats.parseSaveData(edited.bytes, 'Save01.lsd', libs);
    assert.strictEqual(reparsed.root.party._gold, 99999);
    assert.strictEqual(reparsed.root.party._items['1'], 50);
    assert.strictEqual(reparsed.root.actors._data[1]._level, 99);
    assert.strictEqual(reparsed.root.actors._data[1]._hp, 999);
    assert.strictEqual(reparsed.root.variables._data[1], -12345);
    assert.strictEqual(reparsed.root.switches._data[2], true);

    // Missing chunk synthesis (0x65 & 0x6D absent originally)
    const minimalLsd = buildSampleLsd({ includeSystem: false, includeInventory: false });
    const pMin = SaveFormats.parseSaveData(minimalLsd, 'Save02.lsd', libs);
    pMin.root.party._gold = 555;
    pMin.root.variables._data[1] = 88;
    pMin.root.switches._data[1] = true;
    const synth = SaveFormats.serializeSaveData(pMin.root, pMin.format, pMin.meta, libs);
    const pSynth = SaveFormats.parseSaveData(synth.bytes, 'Save02.lsd', libs);
    assert.strictEqual(pSynth.root.party._gold, 555);
    assert.strictEqual(pSynth.root.variables._data[1], 88);
    assert.strictEqual(pSynth.root.switches._data[1], true);
  });

  await it('SaveFormats: WOLF RPG read-only detection and export block', () => {
    const wolf = SaveFormats.parseSaveData(Buffer.from('WOLF_SAVE_DATA', 'utf8'), 'SaveData01.sav', libs);
    assert.strictEqual(wolf.format, 'wolf_rpg');
    assert.strictEqual(wolf.engine, 'wolf');
    assert.throws(() => SaveFormats.serializeSaveData(wolf.root, wolf.format, wolf.meta, libs), /read-only/i);

    const wolfDat = SaveFormats.parseSaveData(Buffer.from([0x01, 0x02, 0x03, 0x04]), 'Save01.dat', libs);
    assert.strictEqual(wolfDat.format, 'wolf_rpg');

    // Pro/Protected modes (0x02, 0x03, 0xFF) must stay strictly read-only
    for (const proMode of [0x02, 0x03, 0xff]) {
      const proHdr = Buffer.from([0x57, 0x4f, 0x4c, 0x46, 0x00, proMode, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);
      const pPro = SaveFormats.parseSaveData(proHdr, 'SaveData02.sav', libs);
      assert.strictEqual(pPro.format, 'wolf_rpg');
      assert.strictEqual(pPro.engine, 'wolf');
      assert.strictEqual(pPro.meta.wolfMode, proMode);
      assert.strictEqual(SaveFormats.validateSaveData(pPro.root, pPro.format, pPro.engine).valid, false);
      assert.throws(() => SaveFormats.serializeSaveData(pPro.root, pPro.format, pPro.meta, libs), /read-only/i);
    }
  });

  await it('SaveFormats: WOLF RPG Mode 0x00 (v2.x-v3.279) decode, edit, checksum, and round-trip', () => {
    const Wolf = require(path.resolve(__dirname, '../../src/formats/wolf_format.js'));
    const fixture = Wolf.buildWolfMode00Fixture({
      money: 1250,
      variables: [0, 10, 20, -5],
      switches: [false, true, false, true]
    });
    const parsed = SaveFormats.parseSaveData(fixture, 'SaveData01.sav', libs);
    assert.strictEqual(parsed.format, 'wolf_rpg_std');
    assert.strictEqual(parsed.engine, 'wolf_std');
    assert.strictEqual(parsed.root.party._gold, 1250);
    assert.strictEqual(parsed.root.variables._data[1], 10);
    assert.strictEqual(parsed.root.variables._data[3], -5);
    assert.strictEqual(parsed.root.switches._data[1], true);

    parsed.root.party._gold = 99999;
    parsed.root.variables._data[2] = 777;
    parsed.root.switches._data[2] = true;

    const rt = SaveFormats.verifyRoundTripBeforeExport({
      root: parsed.root,
      format: parsed.format,
      meta: parsed.meta,
      name: 'SaveData01.sav'
    }, libs);
    assert.strictEqual(rt.ok, true);

    const out = SaveFormats.serializeSaveData(parsed.root, parsed.format, parsed.meta, libs);
    const reparsed = SaveFormats.parseSaveData(out.bytes, 'SaveData01.sav', libs);
    assert.strictEqual(reparsed.root.party._gold, 99999);
    assert.strictEqual(reparsed.root.variables._data[2], 777);
    assert.strictEqual(reparsed.root.switches._data[2], true);
  });

  await it('SaveFormats: Generic Gzip, Zlib, JSON, XML, and Base64 formats round-trip', () => {
    const obj = { gold: 250, hero: 'Kira', flags: [true, false] };
    const xmlStr = '<?xml version="1.0" encoding="utf-8"?>\n<!-- note --><save version="1"><gold>250</gold><bio><![CDATA[A & B]]></bio></save>';

    // Gzip JSON
    const gzJson = pako.gzip(JSON.stringify(obj, null, 2));
    const pGz = SaveFormats.parseSaveData(gzJson, 'save.gz', libs);
    assert.strictEqual(pGz.format, 'gzip_json');
    assert.strictEqual(SaveFormats.verifyRoundTripBeforeExport({ root: pGz.root, format: pGz.format, meta: pGz.meta, name: 'save.gz' }, libs).ok, true);

    // Zlib XML
    const zlXml = pako.deflate(xmlStr);
    const pZl = SaveFormats.parseSaveData(zlXml, 'save.zlib', libs);
    assert.strictEqual(pZl.format, 'zlib_xml');
    assert.strictEqual(SaveFormats.verifyRoundTripBeforeExport({ root: pZl.root, format: pZl.format, meta: pZl.meta, name: 'save.zlib' }, libs).ok, true);

    // Plain JSON with BOM & pretty indent
    const pJson = SaveFormats.parseSaveData(Buffer.from('\ufeff' + JSON.stringify(obj, null, 4), 'utf8'), 'save.json', libs);
    assert.strictEqual(pJson.format, 'json');
    assert.strictEqual(pJson.meta.hasBom, true);
    assert.strictEqual(pJson.meta.indent, 4);
    const sJson = SaveFormats.serializeSaveData(pJson.root, pJson.format, pJson.meta, libs);
    assert.ok(Buffer.from(sJson.bytes).toString('utf8').startsWith('\ufeff'));

    // Plain XML
    const pXml = SaveFormats.parseSaveData(Buffer.from(xmlStr, 'utf8'), 'save.xml', libs);
    assert.strictEqual(pXml.format, 'xml');
    assert.strictEqual(SaveFormats.verifyRoundTripBeforeExport({ root: pXml.root, format: pXml.format, meta: pXml.meta, name: 'save.xml' }, libs).ok, true);

    // Base64 JSON & Base64 XML
    const b64Json = Buffer.from(Buffer.from(JSON.stringify(obj), 'utf8').toString('base64'), 'utf8');
    const pB64Json = SaveFormats.parseSaveData(b64Json, 'save.b64', libs);
    assert.strictEqual(pB64Json.format, 'base64_json');
    assert.strictEqual(SaveFormats.verifyRoundTripBeforeExport({ root: pB64Json.root, format: pB64Json.format, meta: pB64Json.meta, name: 'save.b64' }, libs).ok, true);

    const b64Xml = Buffer.from(Buffer.from(xmlStr, 'utf8').toString('base64'), 'utf8');
    const pB64Xml = SaveFormats.parseSaveData(b64Xml, 'save_xml.b64', libs);
    assert.strictEqual(pB64Xml.format, 'base64_xml');
    assert.strictEqual(SaveFormats.verifyRoundTripBeforeExport({ root: pB64Xml.root, format: pB64Xml.format, meta: pB64Xml.meta, name: 'save_xml.b64' }, libs).ok, true);
  });

  await it('SaveFormats: Rejects empty, whitespace, corrupt, unknown, and >50MB inputs', () => {
    assert.throws(() => SaveFormats.parseSaveData(new Uint8Array(0), 'empty.json', libs), /empty/i);
    assert.throws(() => SaveFormats.parseSaveData(Buffer.from('   \n\t  ', 'utf8'), 'ws.json', libs), /empty|whitespace/i);
    assert.throws(() => SaveFormats.parseSaveData(Buffer.from('not valid mz', 'utf8'), 'bad.rmmzsave', libs), /corrupt/i);
    assert.throws(() => SaveFormats.parseSaveData(Buffer.from('!!!not-lz!!!', 'utf8'), 'bad.rpgsave', libs), /corrupt/i);
    assert.throws(() => SaveFormats.parseSaveData(Buffer.from('BADHEADER', 'utf8'), 'bad.lsd', libs), /corrupt/i);
    assert.throws(() => SaveFormats.parseSaveData(Buffer.from([0xde, 0xad, 0xbe, 0xef]), 'mystery.bin', libs), /unsupported|unrecognized/i);

    const huge = new Uint8Array(SaveFormats.MAX_FILE_BYTES + 1);
    assert.throws(() => SaveFormats.parseSaveData(huge, 'huge.json', libs), /50MB/i);
  });

  await it('SaveFormats: validateSaveData, computeSaveDiff (circular-safe), and verifyRoundTripBeforeExport', () => {
    // Validation errors & warnings
    const vNull = SaveFormats.validateSaveData(null, 'json', 'generic');
    assert.strictEqual(vNull.valid, false);
    assert.ok(vNull.errors.length > 0);

    const vNaN = SaveFormats.validateSaveData({ party: { _gold: NaN } }, 'rmmzsave', 'mz');
    assert.strictEqual(vNaN.valid, false);
    assert.ok(vNaN.errors.some(e => /non-finite/i.test(e)));

    const vLsdErr = SaveFormats.validateSaveData({ party: { _gold: -5, _items: { '1': 300 } } }, 'rpgmaker_lsd', 'lsd');
    assert.strictEqual(vLsdErr.valid, false);
    assert.ok(vLsdErr.errors.some(e => /LSD BER/i.test(e)));
    assert.ok(vLsdErr.errors.some(e => /uint8/i.test(e)));

    const vWarn = SaveFormats.validateSaveData({ party: { _gold: 200000000, _items: { '1': 150 } }, actors: { _data: [null, { _level: 120, _hp: 2000000 }] } }, 'rmmzsave', 'mz');
    assert.strictEqual(vWarn.valid, true);
    assert.ok(vWarn.warnings.length >= 4);

    // Circular-safe computeSaveDiff
    const a = { gold: 100, items: { 1: 2 }, arr: [1, 2] };
    a.self = a;
    const b = { gold: 500, items: { 1: 2, 2: 5 }, arr: [1] };
    b.self = b;
    const diffs = SaveFormats.computeSaveDiff(a, b);
    assert.ok(diffs.some(d => d.path === 'gold' && d.type === 'changed' && d.before === 100 && d.after === 500));
    assert.ok(diffs.some(d => d.path === 'items.2' && d.type === 'added' && d.after === 5));
    assert.ok(diffs.some(d => d.path === 'arr[1]' && d.type === 'removed' && d.before === 2));

    // verifyRoundTripBeforeExport failure on read-only / invalid format
    const badRt = SaveFormats.verifyRoundTripBeforeExport({ root: { __wolf_rpg__: true }, format: 'wolf_rpg', meta: {}, name: 'SaveData.sav' }, libs);
    assert.strictEqual(badRt.ok, false);
  });

  await it('SaveFormats: Twine SugarCube 2 round-trip and malformed rejection', () => {
    const scSave = {
      id: 'twine-story-1',
      state: {
        history: [{ title: 'Start', variables: { gold: 50, hp: 100 } }],
        index: 0,
        delta: { 0: { variables: { gold: 50 } } }
      }
    };
    const scBytes = Buffer.from(LZString.compressToBase64(JSON.stringify(scSave)), 'utf8');
    const parsed = SaveFormats.parseSaveData(scBytes, 'slot0.save', libs);
    assert.strictEqual(parsed.format, 'sugarcube2');
    assert.strictEqual(parsed.root.state.history[0].variables.gold, 50);

    parsed.root.state.history[0].variables.gold = 999;
    const rt = SaveFormats.verifyRoundTripBeforeExport({ root: parsed.root, format: parsed.format, meta: parsed.meta, name: 'slot0.save' }, libs);
    assert.strictEqual(rt.ok, true);

    const nonScLz = Buffer.from(LZString.compressToBase64(JSON.stringify({ hello: 'world' })), 'utf8');
    assert.throws(() => SaveFormats.parseSaveData(nonScLz, 'not_sc.tws', libs), /unsupported|unrecognized/i);
  });

  await it('SaveFormats: Unity .es3 plain JSON and AES-CBC encrypted round-trip', async () => {
    const es3Obj = {
      playerGold: { __type: 'int', value: 250 },
      playerName: { __type: 'string', value: 'Hero' }
    };
    const plainBytes = Buffer.from(JSON.stringify(es3Obj, null, 2), 'utf8');
    const pPlain = SaveFormats.parseSaveData(plainBytes, 'SaveFile.es3', libs);
    assert.strictEqual(pPlain.format, 'es3_json');
    assert.strictEqual(pPlain.root.playerGold.value, 250);
    pPlain.root.playerGold.value = 9999;
    assert.strictEqual(SaveFormats.verifyRoundTripBeforeExport({ root: pPlain.root, format: pPlain.format, meta: pPlain.meta, name: 'SaveFile.es3' }, libs).ok, true);

    // Encrypted .es3 (16-byte IV + AES-CBC)
    const Es3 = require(path.resolve(__dirname, '../../src/formats/es3_format.js'));
    const encBytes = await Es3.encryptEs3Bytes(JSON.stringify(es3Obj), 'secret123', pako, true);
    const pEnc = SaveFormats.parseSaveData(encBytes, 'Encrypted.es3', libs);
    assert.strictEqual(pEnc.format, 'es3_encrypted');
    assert.strictEqual(SaveFormats.validateSaveData(pEnc.root, pEnc.format, pEnc.engine).valid, false);

    const dec = await Es3.decryptEs3Bytes(encBytes, 'secret123', pako);
    assert.strictEqual(dec.format, 'es3_json');
    assert.strictEqual(dec.root.playerGold.value, 250);
    assert.strictEqual(dec.meta.gzip, true);

    await assert.rejects(() => Es3.decryptEs3Bytes(encBytes, 'wrong-password', pako), /decrypt|password/i);
    assert.throws(() => SaveFormats.parseSaveData(Buffer.from([1, 2, 3, 4, 5]), 'corrupt.es3', libs), /corrupt/i);

    // Easy Save 3 unquoted numeric Dictionary<int, int> keys
    const dictEs3 = Buffer.from('{\n\t"ownedItem" : {501:13,502:23},\n\t"note" : "keep 501:13 in string"\n}', 'utf8');
    const pDict = SaveFormats.parseSaveData(dictEs3, 'SaveFile01.es3', libs);
    assert.strictEqual(pDict.format, 'es3_json');
    assert.strictEqual(pDict.root.ownedItem['501'], 13);
    assert.strictEqual(pDict.root.note, 'keep 501:13 in string');
    assert.strictEqual(SaveFormats.verifyRoundTripBeforeExport({ root: pDict.root, format: pDict.format, meta: pDict.meta, name: 'SaveFile01.es3' }, libs).ok, true);
  });
};
