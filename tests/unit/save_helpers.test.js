'use strict';

const assert = require('assert');
const { createAppHarness } = require('./app_harness');

module.exports = function runSaveHelpersUnitTests(it) {
  const app = createAppHarness();

  it('save_loader: getGameAdapters extracts RMMZ/MV, Ruby Marshal (class + positional + single-root), and .lsd adapters', () => {
    // Falsy root (copy into host object for cross-realm deepStrictEqual)
    assert.deepStrictEqual({ ...app.getGameAdapters(null, 'mz') }, {
      party: null, actors: null, variables: null, switches: null, system: null, player: null
    });

    // RMMZ / RMMV plain object root
    const mzRoot = {
      party: { _gold: 500 },
      actors: { _data: [null, { _name: 'Reid' }] },
      variables: { _data: [0, 42] },
      switches: { _data: [false, true] },
      system: { _saveEnabled: true },
      player: { _mapId: 3 }
    };
    const mzAdapt = app.getGameAdapters(mzRoot, 'mz');
    assert.strictEqual(mzAdapt.party, mzRoot.party);
    assert.strictEqual(mzAdapt.actors, mzRoot.actors);
    assert.strictEqual(mzAdapt.variables, mzRoot.variables);
    assert.strictEqual(mzAdapt.switches, mzRoot.switches);
    assert.strictEqual(mzAdapt.system, mzRoot.system);
    assert.strictEqual(mzAdapt.player, mzRoot.player);

    const sparseMv = app.getGameAdapters({}, 'mv');
    assert.deepStrictEqual(Object.keys(sparseMv.party), []);
    assert.deepStrictEqual(Object.keys(sparseMv.actors), []);
    assert.deepStrictEqual(Object.keys(sparseMv.variables), []);
    assert.deepStrictEqual(Object.keys(sparseMv.switches), []);
    assert.strictEqual(sparseMv.system, null);
    assert.strictEqual(sparseMv.player, null);

    // Ruby Marshal array with __ruby_class__
    const rubyClassRoot = [
      { __ruby_class__: 'Game_System', '@save_disabled': false },
      { __ruby_class__: 'Game_Switches', '@data': [false, true] },
      { __ruby_class__: 'Game_Variables', '@data': [0, 7] },
      { __ruby_class__: 'Game_Actors', '@data': [null, { '@name': 'Aluxes' }] },
      { __ruby_class__: 'Game_Party', '@gold': 1234 },
      { __ruby_class__: 'Game_Player', '@map_id': 2 }
    ];
    const rubyClassAdapt = app.getGameAdapters(rubyClassRoot, 'ruby');
    assert.strictEqual(rubyClassAdapt.party['@gold'], 1234);
    assert.strictEqual(rubyClassAdapt.actors['@data'][1]['@name'], 'Aluxes');
    assert.strictEqual(rubyClassAdapt.variables['@data'][1], 7);
    assert.strictEqual(rubyClassAdapt.switches['@data'][1], true);
    assert.strictEqual(rubyClassAdapt.system['@save_disabled'], false);
    assert.strictEqual(rubyClassAdapt.player['@map_id'], 2);

    // Ruby Marshal array positional fallback without __ruby_class__ (VX Ace indices: 8, 7, 4, 3)
    const vxAcePositional = new Array(10).fill(null);
    vxAcePositional[3] = { '@data': [false, true] };
    vxAcePositional[4] = { '@data': [0, 99] };
    vxAcePositional[7] = { '@data': [null, {}] };
    vxAcePositional[8] = { '@gold': 888 };
    const vxAdapt = app.getGameAdapters(vxAcePositional, 'ruby');
    assert.strictEqual(vxAdapt.party['@gold'], 888);
    assert.strictEqual(vxAdapt.actors, vxAcePositional[7]);
    assert.strictEqual(vxAdapt.variables, vxAcePositional[4]);
    assert.strictEqual(vxAdapt.switches, vxAcePositional[3]);

    // Ruby Marshal array positional fallback without __ruby_class__ (XP indices: 4 party, 10 actors, 8 variables, 9 switches)
    const xpPositional = new Array(11).fill(null);
    xpPositional[4] = { '@gold': 777 };
    xpPositional[8] = { '@data': [0, 55] };
    xpPositional[9] = { '@data': [false, true] };
    xpPositional[10] = { '@data': [null, {}] };
    const xpAdapt = app.getGameAdapters(xpPositional, 'ruby');
    assert.strictEqual(xpAdapt.party['@gold'], 777);
    assert.strictEqual(xpAdapt.actors, xpPositional[10]);
    assert.strictEqual(xpAdapt.variables, xpPositional[8]);
    assert.strictEqual(xpAdapt.switches, xpPositional[9]);

    // Single-object Ruby root
    const singleRubyRoot = {
      '@party': { '@gold': 333 },
      '@actors': { '@data': [] },
      '@variables': { '@data': [] },
      '@switches': { '@data': [] },
      '@system': { '@version_id': 1 },
      '@player': { '@x': 10 }
    };
    const singleRubyAdapt = app.getGameAdapters(singleRubyRoot, 'ruby');
    assert.strictEqual(singleRubyAdapt.party['@gold'], 333);
    assert.strictEqual(singleRubyAdapt.system['@version_id'], 1);
    assert.strictEqual(singleRubyAdapt.player['@x'], 10);

    // RPG Maker 2000/2003 (.lsd)
    const lsdRoot = {
      party: { _gold: 1500 },
      actors: { _data: [null, { _name: 'Alex' }] },
      variables: { _data: [0, 42] },
      switches: { _data: [false, true] },
      system: { shouldBeIgnored: true },
      player: { shouldBeIgnored: true }
    };
    const lsdAdapt = app.getGameAdapters(lsdRoot, 'lsd');
    assert.strictEqual(lsdAdapt.party, lsdRoot.party);
    assert.strictEqual(lsdAdapt.actors, lsdRoot.actors);
    assert.strictEqual(lsdAdapt.variables, lsdRoot.variables);
    assert.strictEqual(lsdAdapt.switches, lsdRoot.switches);
    assert.strictEqual(lsdAdapt.system, null);
    assert.strictEqual(lsdAdapt.player, null);
  });

  it('save_jp_decoder: cleanRpgText, normalizeFullWidth, parseMaxItemTag, and decodeJpSnippet work cleanly', () => {
    // cleanRpgText
    assert.strictEqual(app.cleanRpgText(null), '');
    assert.strictEqual(
      app.cleanRpgText('\\I[72] \\c[6]使用者\\c[0]<br>\\n[1] \\v[2] \\{Max\\}'),
      '使用者 / Max'
    );

    // normalizeFullWidth (must preserve katakana prolonged sound 'ー' not followed by a digit)
    assert.strictEqual(
      app.normalizeFullWidth('パーティーLv１０＋５、MPー３％＝７：OK。'),
      'パーティーLv10+5 MP-3%=7:OK '
    );

    // parseMaxItemTag
    assert.strictEqual(app.parseMaxItemTag(null), null);
    assert.strictEqual(app.parseMaxItemTag('<Note: foo>'), null);
    assert.strictEqual(app.parseMaxItemTag('<Max Item: 5>'), 5);
    assert.strictEqual(app.parseMaxItemTag('<max item:15>'), 15);
    assert.strictEqual(app.parseMaxItemTag('<Max Item: 0>'), 1);

    // decodeJpSnippet via glossary + normalization
    app.resetAiTrans();
    assert.strictEqual(app.decodeJpSnippet('   '), '');
    assert.strictEqual(
      app.decodeJpSnippet('\\I[72] \\c[6]使用者\\c[0] 堕落度を 30点 上昇させる。'),
      'Self Corruption を 30 Up'
    );
    assert.strictEqual(app.decodeJpSnippet('毎日意欲度＋１'), 'Daily Motivation +1');
    assert.strictEqual(app.decodeJpSnippet('攻撃３回'), 'ATK 3x');

    // decodeJpSnippet via gameData.aiTrans override (raw and cleaned key)
    app.gameData.aiTrans['謎の秘薬'] = 'Mystic Elixir';
    app.gameData.aiTrans['未知の古代語'] = 'Ancient Lore';
    try {
      assert.strictEqual(app.decodeJpSnippet('謎の秘薬'), 'Mystic Elixir');
      assert.strictEqual(app.decodeJpSnippet('\\c[2]未知の古代語\\c[0]'), 'Ancient Lore');
    } finally {
      app.resetAiTrans();
    }
  });

  it('ui_helpers: isDangerousFormula and sanitizeDownloadName enforce safety constraints', () => {
    // isDangerousFormula
    assert.strictEqual(app.isDangerousFormula(''), false);
    assert.strictEqual(app.isDangerousFormula(null), false);
    assert.strictEqual(app.isDangerousFormula('a.atk * 4 - b.def * 2'), false);
    assert.strictEqual(app.isDangerousFormula('processing + 5'), false);

    assert.strictEqual(app.isDangerousFormula('require("fs")'), true);
    assert.strictEqual(app.isDangerousFormula('process.exit(1)'), true);
    assert.strictEqual(app.isDangerousFormula('EVAL("1+1")'), true);
    assert.strictEqual(app.isDangerousFormula('Function("return 1")()'), true);
    assert.strictEqual(app.isDangerousFormula('fetch("https://example.com")'), true);
    assert.strictEqual(app.isDangerousFormula('window.localStorage.clear()'), true);

    // sanitizeDownloadName
    assert.strictEqual(app.sanitizeDownloadName('file1.rmmzsave', 'fallback.json'), 'file1.rmmzsave');
    assert.strictEqual(app.sanitizeDownloadName('  ..bad<name>:file?.json.. ', 'fallback.json'), 'bad_name__file_.json');
    assert.strictEqual(app.sanitizeDownloadName('\u202esave\u{E0001}.json', 'fallback.json'), 'save.json');
    assert.strictEqual(app.sanitizeDownloadName('...', 'fallback.json'), 'fallback.json');
    assert.strictEqual(app.sanitizeDownloadName('', 'fallback.json'), 'fallback.json');
    assert.strictEqual(app.sanitizeDownloadName(null, 'fallback.json'), 'fallback.json');
  });
};
