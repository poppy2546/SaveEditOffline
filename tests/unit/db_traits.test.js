'use strict';

const assert = require('assert');
const { createAppHarness } = require('./app_harness');

module.exports = function runDbTraitsUnitTests(it) {
  const app = createAppHarness();

  it('db_traits: getEffectValue and setEffectValue handle HP/MP (11/12) and TP (13)', () => {
    const emptyItem = {};
    assert.strictEqual(app.getEffectValue(emptyItem, 11, 'pct'), 0);
    assert.strictEqual(app.getEffectValue(emptyItem, 11, 'flat'), 0);

    // Non-zero dataId should be ignored
    const nonZeroDataId = { effects: [{ code: 11, dataId: 2, value1: 0.5, value2: 100 }] };
    assert.strictEqual(app.getEffectValue(nonZeroDataId, 11, 'pct'), 0);
    assert.strictEqual(app.getEffectValue(nonZeroDataId, 11, 'flat'), 0);

    // Create HP effect (code 11)
    const item = {};
    app.setEffectValue(item, 11, 30, 250);
    assert.strictEqual(item.effects.length, 1);
    assert.strictEqual(item.effects[0].value1, 0.3);
    assert.strictEqual(item.effects[0].value2, 250);
    assert.strictEqual(app.getEffectValue(item, 11, 'pct'), 30);
    assert.strictEqual(app.getEffectValue(item, 11, 'flat'), 250);

    // Update existing HP effect in-place without duplicating
    app.setEffectValue(item, 11, 50, 500);
    assert.strictEqual(item.effects.length, 1);
    assert.strictEqual(app.getEffectValue(item, 11, 'pct'), 50);
    assert.strictEqual(app.getEffectValue(item, 11, 'flat'), 500);

    // MP effect (code 12)
    app.setEffectValue(item, 12, 25, 40);
    assert.strictEqual(item.effects.length, 2);
    assert.strictEqual(app.getEffectValue(item, 12, 'pct'), 25);
    assert.strictEqual(app.getEffectValue(item, 12, 'flat'), 40);

    // TP gain (code 13 stores value1 directly and zeroes value2)
    app.setEffectValue(item, 13, 35, 999);
    assert.strictEqual(item.effects[2].value1, 35);
    assert.strictEqual(item.effects[2].value2, 0);
    assert.strictEqual(app.getEffectValue(item, 13, 'flat'), 35);
  });

  it('db_traits: getTraitValue and setTraitValue read, update, and remove on default value', () => {
    assert.strictEqual(app.getTraitValue(null, 22, 2, 0), 0);
    assert.strictEqual(app.getTraitValue({}, 23, 2, 1), 1);

    const item = { traits: [{ code: 11, dataId: 1, value: 0.5 }] };
    assert.strictEqual(app.getTraitValue(item, 11, 1, 1), 0.5);

    // Add new trait
    app.setTraitValue(item, 22, 2, 0.15, true, 0);
    assert.strictEqual(app.getTraitValue(item, 22, 2, 0), 0.15);
    assert.strictEqual(item.traits.length, 2);

    // Update existing trait in-place
    app.setTraitValue(item, 22, 2, 0.25, true, 0);
    assert.strictEqual(app.getTraitValue(item, 22, 2, 0), 0.25);
    assert.strictEqual(item.traits.length, 2);

    // removeIfDefault=true removes matching trait when set to defaultVal (0)
    app.setTraitValue(item, 22, 2, 0, true, 0);
    assert.strictEqual(item.traits.length, 1);
    assert.strictEqual(item.traits[0].code, 11);

    // Does not insert when setting defaultVal on absent trait
    app.setTraitValue(item, 23, 2, 1, true, 1);
    assert.strictEqual(item.traits.length, 1);

    // Removes near-epsilon default and NaN when removeIfDefault=true
    app.setTraitValue(item, 23, 2, 1.5, true, 1);
    assert.strictEqual(item.traits.length, 2);
    app.setTraitValue(item, 23, 2, 1 + 1e-8, true, 1);
    assert.strictEqual(item.traits.length, 1);

    app.setTraitValue(item, 23, 2, 1.2, true, 1);
    app.setTraitValue(item, 23, 2, Number.NaN, true, 1);
    assert.strictEqual(item.traits.length, 1);

    // removeIfDefault=false retains trait even at defaultVal
    app.setTraitValue(item, 22, 0, 0, false, 0);
    assert.strictEqual(item.traits.length, 2);
    assert.strictEqual(app.getTraitValue(item, 22, 0, 99), 0);

    // Initializes traits array when absent on item
    const bareItem = {};
    app.setTraitValue(bareItem, 22, 1, 0.1, true, 0);
    assert.strictEqual(app.getTraitValue(bareItem, 22, 1, 0), 0.1);
  });

  it('db_traits: scanNoteTagSchemas filters, merges case-insensitively, sorts, and caps at 16', () => {
    app.gameData.noteTagSchemas.weapons = [];
    app.gameData.noteTagSchemas.armors = [];

    // Ignores unsupported categories and non-arrays
    app.scanNoteTagSchemas('items', [{ id: 1, note: '<Crit Rate: +10%>' }]);
    app.scanNoteTagSchemas('weapons', null);
    assert.strictEqual(app.gameData.noteTagSchemas.weapons.length, 0);

    // Build 18 priority tags + 1 single-use non-priority + 1 repeated non-priority
    const entries = [
      { id: 1, note: '<Crit Damage: +25%>\n<UncommonFoo: 5>\n<GuildRank: 1>' },
      { id: 2, note: '<crit damage: 10%>\n<GuildRank: 2>' },
      { id: 3, note: '<crit damage: +15%>' }
    ];
    for (let i = 1; i <= 18; i++) {
      entries.push({ id: 10 + i, note: `<AtkBoost${i}: ${i}>` });
    }

    app.scanNoteTagSchemas('weapons', entries);
    const schemas = app.gameData.noteTagSchemas.weapons;

    // Capped at 16
    assert.strictEqual(schemas.length, 16);
    // Priority tag with highest count comes first
    assert.strictEqual(schemas[0].key, 'crit damage');
    assert.strictEqual(schemas[0].count, 3);
    assert.strictEqual(schemas[0].hasPlus, true);
    assert.strictEqual(schemas[0].hasPct, true);
    assert.strictEqual(schemas[0].priority, true);

    // Single-occurrence non-priority tag excluded
    assert.strictEqual(schemas.some(s => s.key === 'uncommonfoo'), false);

    // Repeated non-priority tag is retained when total <= 16
    app.scanNoteTagSchemas('armors', [
      { id: 1, note: '<GuildRank: 1>\n<OneOff: 9>' },
      { id: 2, note: '<GuildRank: 2>\n<Crit Rate: 5%>' }
    ]);
    const armorSchemas = app.gameData.noteTagSchemas.armors;
    assert.strictEqual(armorSchemas.length, 2);
    assert.strictEqual(armorSchemas[0].key, 'crit rate');
    assert.strictEqual(armorSchemas[1].key, 'guildrank');
    assert.strictEqual(armorSchemas[1].priority, false);
  });

  it('db_traits: getNoteTagNumber and setNoteTagNumber handle read, write, zero, and deletion preserving sibling tags', () => {
    const schema = { tagName: 'Crit+Rate', hasPct: true, hasPlus: true };

    assert.strictEqual(app.getNoteTagNumber('', schema), '');
    assert.strictEqual(app.getNoteTagNumber(null, schema), '');
    assert.strictEqual(app.getNoteTagNumber('<Crit+Rate: +12.5%>', null), '');
    assert.strictEqual(app.getNoteTagNumber('<crit+rate: +12.5%>', schema), '12.5');
    assert.strictEqual(app.getNoteTagNumber('<Crit+Rate: -4%>', schema), '-4');

    // Add to empty note
    let note = app.setNoteTagNumber('', schema, '15');
    assert.strictEqual(note, '<Crit+Rate: +15%>');

    // Append to non-empty note with sibling tags
    note = app.setNoteTagNumber('<Max Item: 5>\n<Passive State: 12>', schema, '8');
    assert.strictEqual(note, '<Max Item: 5>\n<Passive State: 12>\n<Crit+Rate: +8%>');

    // Update existing tag in-place while preserving sibling tags
    note = app.setNoteTagNumber(note, schema, '-3.5');
    assert.strictEqual(note, '<Max Item: 5>\n<Passive State: 12>\n<Crit+Rate: -3.5%>');

    // Explicit '0' writes <Tag: 0%> (does NOT delete)
    note = app.setNoteTagNumber(note, schema, '0');
    assert.strictEqual(note, '<Max Item: 5>\n<Passive State: 12>\n<Crit+Rate: 0%>');
    assert.strictEqual(app.getNoteTagNumber(note, schema), '0');

    // Non-finite value leaves note unchanged
    const unchanged = app.setNoteTagNumber(note, schema, 'not-a-number');
    assert.strictEqual(unchanged, note);

    // Delete on empty string, whitespace, or null while preserving other tags
    const withMultiple = '<Max Item: 5>\n\n<Crit+Rate: +10%>\n\n\n<Passive State: 12>';
    assert.strictEqual(
      app.setNoteTagNumber(withMultiple, schema, ''),
      '<Max Item: 5>\n\n<Passive State: 12>'
    );
    assert.strictEqual(
      app.setNoteTagNumber(withMultiple, schema, '   '),
      '<Max Item: 5>\n\n<Passive State: 12>'
    );
    assert.strictEqual(
      app.setNoteTagNumber(withMultiple, schema, null),
      '<Max Item: 5>\n\n<Passive State: 12>'
    );
  });

  it('db_traits: renderDbMasterList numbers visible rows sequentially without gaps when dummy items are hidden', () => {
    const dbApp = createAppHarness({ extraExports: ['renderDbMasterList'] });
    dbApp.currentDb.category = 'weapons';
    dbApp.currentDb.fileName = 'Weapons.json';
    dbApp.currentDb.items = [
      null,
      { id: 1, name: 'Raygun', params: [0, 0, 10] },
      { id: 2, name: '---', params: [0, 0, 0] },
      { id: 3, name: '', params: [0, 0, 0] },
      { id: 4, name: '===Separator===', params: [0, 0, 0] },
      { id: 5, name: 'Decayed', params: [0, 0, -2] }
    ];
    dbApp.renderDbMasterList(true);
    const rows = dbApp.elementsById['db-items-list-container'].children;
    assert.strictEqual(rows.length, 2);
    assert.ok(rows[0].innerHTML.includes('#1'));
    assert.ok(rows[1].innerHTML.includes('#2'));
    assert.ok(rows[1].innerHTML.includes('Database ID #5'));
  });
};
