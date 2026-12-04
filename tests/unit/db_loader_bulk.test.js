'use strict';

const assert = require('assert');
const { createAppHarness } = require('./app_harness');

module.exports = function runDbLoaderBulkUnitTests(it) {
  const app = createAppHarness();

  it('db_loader: detectDbCategory identifies all 7 categories by schema, rejects unsupported tables, and falls back to filename', () => {
    // Renamed filenames must be detected purely by schema
    assert.strictEqual(
      app.detectDbCategory('custom.json', [null, { id: 1, name: 'Warrior', expParams: [30, 20, 30, 30], learnings: [] }]),
      'classes'
    );
    assert.strictEqual(
      app.detectDbCategory('custom.json', [null, { id: 1, name: 'Hero', classId: 1, initialLevel: 1, maxLevel: 99 }]),
      'actors'
    );
    assert.strictEqual(
      app.detectDbCategory('custom.json', [null, { id: 1, name: 'Slime', dropItems: [], actions: [], battlerName: 'Slime' }]),
      'enemies'
    );
    assert.strictEqual(
      app.detectDbCategory('custom.json', [null, { id: 1, name: 'Longsword', wtypeId: 2, etypeId: 1 }]),
      'weapons'
    );
    assert.strictEqual(
      app.detectDbCategory('custom.json', [null, { id: 1, name: 'Leather Vest', atypeId: 1, etypeId: 4 }]),
      'armors'
    );
    assert.strictEqual(
      app.detectDbCategory('custom.json', [null, { id: 1, name: 'Fire', stypeId: 1, mpCost: 5, tpCost: 0 }]),
      'skills'
    );
    assert.strictEqual(
      app.detectDbCategory('custom.json', [null, { id: 1, name: 'Potion', itypeId: 1, consumable: true }]),
      'items'
    );

    // Unsupported RPG Maker tables must return null
    assert.strictEqual(app.detectDbCategory('States.json', [null, { id: 1, name: 'KO', restriction: 4, traits: [] }]), null);
    assert.strictEqual(app.detectDbCategory('Troops.json', [null, { id: 1, name: 'Goblin*2', members: [], pages: [] }]), null);
    assert.strictEqual(app.detectDbCategory('Tilesets.json', [null, { id: 1, name: 'Field', tilesetNames: [] }]), null);
    assert.strictEqual(app.detectDbCategory('MapInfos.json', [null, { id: 1, name: 'Town', parentId: 0 }]), null);
    assert.strictEqual(app.detectDbCategory('CommonEvents.json', [null, { id: 1, name: 'Init', list: [] }]), null);
    assert.strictEqual(app.detectDbCategory('Animations.json', [null, { id: 1, name: 'Slash', frames: [], timings: [] }]), null);

    // Filename fallback when array has no item with truthy id
    assert.strictEqual(app.detectDbCategory('Weapons.json', [null]), 'weapons');
    assert.strictEqual(app.detectDbCategory('Armors.json', [null]), 'armors');
    assert.strictEqual(app.detectDbCategory('Items.json', [null]), 'items');
    assert.strictEqual(app.detectDbCategory('Skills.json', [null]), 'skills');
    assert.strictEqual(app.detectDbCategory('Enemies.json', [null]), 'enemies');
    assert.strictEqual(app.detectDbCategory('Classes.json', [null]), 'classes');
    assert.strictEqual(app.detectDbCategory('Actors.json', [null]), 'actors');

    // Non-arrays and unknown tables return null
    assert.strictEqual(app.detectDbCategory('Weapons.json', null), null);
    assert.strictEqual(app.detectDbCategory('Weapons.json', {}), null);
    assert.strictEqual(app.detectDbCategory('unknown.json', [null]), null);
  });

  it('db_loader: isStatesJson detects States tables by schema and filename fallback', () => {
    assert.strictEqual(
      app.isStatesJson('renamed.json', [null, { id: 1, name: 'Poison', restriction: 0, traits: [] }]),
      true
    );
    assert.strictEqual(
      app.isStatesJson('renamed.json', [null, { id: 2, name: 'Silence', autoRemovalTiming: 1, traits: [] }]),
      true
    );
    assert.strictEqual(
      app.isStatesJson('renamed.json', [null, { id: 1, name: 'Sword', wtypeId: 1, traits: [] }]),
      false
    );
    assert.strictEqual(
      app.isStatesJson('renamed.json', [null, { id: 1, name: 'BadState', restriction: 0 }]),
      false
    );
    assert.strictEqual(app.isStatesJson('States.json', [null]), true);
    assert.strictEqual(app.isStatesJson('states', [null]), true);
    assert.strictEqual(app.isStatesJson('Items.json', [null]), false);
    assert.strictEqual(app.isStatesJson('States.json', null), false);
  });

  it('db_loader: isTranslationMapObject distinguishes MTool maps from saves and invalid objects', () => {
    assert.strictEqual(app.isTranslationMapObject({ '薬草': 'Herb', '剣': 'Sword' }), true);
    assert.strictEqual(app.isTranslationMapObject(null), false);
    assert.strictEqual(app.isTranslationMapObject([]), false);
    assert.strictEqual(app.isTranslationMapObject({}), false);
    assert.strictEqual(app.isTranslationMapObject({ '薬草': 123 }), false);
    assert.strictEqual(app.isTranslationMapObject({ party: '{}', actors: '{}' }), false);
    assert.strictEqual(app.isTranslationMapObject({ variables: '1', switches: '2' }), false);
    assert.strictEqual(app.isTranslationMapObject({ __ruby_class__: 'Game_Party' }), false);
  });

  it('db_bulk: zeroItemWeight replaces existing weight tags, appends defaults, handles missing note, and preserves output on repeat calls', () => {
    assert.strictEqual(app.zeroItemWeight(null), false);
    assert.strictEqual(app.zeroItemWeight('not-an-object'), false);
    assert.strictEqual(app.zeroItemWeight({ description: 'Light [0W]', note: null }), false);

    // Existing weight in description and note
    const itemWithWeight = {
      description: 'Heavy crate (Weight: 15w)',
      note: '<Category: Supply>\n<Weight: 15>'
    };
    assert.strictEqual(app.zeroItemWeight(itemWithWeight), true);
    assert.strictEqual(itemWithWeight.description, 'Heavy crate (Weight: 0w)');
    assert.strictEqual(itemWithWeight.note, '<Category: Supply>\n<Weight: 0>');
    // Repeat call preserves exact strings without duplication
    app.zeroItemWeight(itemWithWeight);
    assert.strictEqual(itemWithWeight.description, 'Heavy crate (Weight: 0w)');
    assert.strictEqual(itemWithWeight.note, '<Category: Supply>\n<Weight: 0>');

    // Appending [0W] and <Weight: 0> when absent
    const itemWithoutWeight = {
      description: 'Simple potion',
      note: '<Max Item: 99>'
    };
    assert.strictEqual(app.zeroItemWeight(itemWithoutWeight), true);
    assert.strictEqual(itemWithoutWeight.description, 'Simple potion [0W]');
    assert.strictEqual(itemWithoutWeight.note, '<Max Item: 99>\n<Weight: 0>');
    app.zeroItemWeight(itemWithoutWeight);
    assert.strictEqual(itemWithoutWeight.description, 'Simple potion [0W]');
    assert.strictEqual(itemWithoutWeight.note, '<Max Item: 99>\n<Weight: 0>');

    // Empty description and undefined note
    const itemUndefinedNote = { description: '' };
    assert.strictEqual(app.zeroItemWeight(itemUndefinedNote), true);
    assert.strictEqual(itemUndefinedNote.description, '[0W]');
    assert.strictEqual(itemUndefinedNote.note, '<Weight: 0>');
    app.zeroItemWeight(itemUndefinedNote);
    assert.strictEqual(itemUndefinedNote.description, '[0W]');
    assert.strictEqual(itemUndefinedNote.note, '<Weight: 0>');
  });
};
