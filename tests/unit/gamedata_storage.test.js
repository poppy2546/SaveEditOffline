'use strict';

const assert = require('assert');
const { createAppHarness } = require('./app_harness');

module.exports = function runGameDataStorageUnitTests(it) {
  it('gamedata_storage: filterFolderFiles selects only relevant RPG Maker data JSONs and IconSet.png', () => {
    const app = createAppHarness({
      extraExports: ['filterFolderFiles']
    });

    const filtered = app.filterFolderFiles([
      { name: 'Items.json' },
      { name: 'weapons.json' },
      { name: 'Enemies.json' },
      { name: 'Classes.json' },
      { name: 'Actors.json' },
      { name: 'IconSet.png' },
      { name: 'Map001.json' },
      { name: 'Actor1.png' },
      { name: 'System.json' }
    ]);

    assert.strictEqual(
      JSON.stringify(Array.from(filtered, f => f.name)),
      JSON.stringify(['Items.json', 'weapons.json', 'Enemies.json', 'Classes.json', 'Actors.json', 'IconSet.png', 'System.json'])
    );
  });

  it('gamedata_storage: getIconHtml calculates sprite coordinates and returns empty without IconSet', () => {
    const app = createAppHarness({
      extraExports: ['applyIconSetUrl', 'getIconHtml']
    });

    assert.strictEqual(app.getIconHtml(17, 24), '');
    app.applyIconSetUrl('data:image/png;base64,AA==');
    assert.strictEqual(app.getIconHtml(0, 24), '');

    const html = app.getIconHtml(17, 24);
    assert.ok(html.includes('rpg-icon'));
    assert.ok(html.includes('background-position:-24px -24px'));
    assert.ok(html.includes('background-size:384px auto'));
  });

  it('save_tabs & save_characters: render missing-DB prompt banners for Items, Weapons, Armors, and Skills when DB is empty', () => {
    const app = createAppHarness({
      extraExports: ['renderInventoryTab', 'renderWeaponsTab', 'renderArmorsTab', 'renderCharacterSkills', 'gameData', 'syncGameDataFromArray', 'applyIconSetUrl']
    });

    [
      'btn-add-item-dialog', 'inventory-search', 'inventory-owned-only',
      'btn-add-weapon-dialog', 'weapons-search', 'weapons-owned-only',
      'btn-add-armor-dialog', 'armors-search', 'armors-owned-only'
    ].forEach(id => {
      if (!app.elementsById[id]) app.elementsById[id] = app.sandbox.document.createElement('div');
    });

    app.setCurrentFile({
      name: 'file1.rmmzsave',
      format: 'rpgmaker_mz',
      engine: 'mz',
      parsedRoot: {}
    });

    const party = { _items: {}, _weapons: {}, _armors: {} };
    app.renderInventoryTab(party);
    const invHtml = app.elementsById['inventory-cards-container'].children.map(c => c.innerHTML).join('\n');
    assert.ok(invHtml.includes('Items.json'));
    assert.ok(invHtml.includes('Select Game Folder'));

    app.renderWeaponsTab(party);
    const wepHtml = app.elementsById['weapons-cards-container'].children.map(c => c.innerHTML).join('\n');
    assert.ok(wepHtml.includes('Weapons.json'));

    app.renderArmorsTab(party);
    const armHtml = app.elementsById['armors-cards-container'].children.map(c => c.innerHTML).join('\n');
    assert.ok(armHtml.includes('Armors.json'));

    const actor = { _actorId: 1, _name: 'Reid', _skills: [10] };
    app.renderCharacterSkills(actor);
    assert.ok(app.elementsById['char-skills-panel'].innerHTML.includes('Skills.json'));
    assert.ok(app.elementsById['char-skills-panel'].innerHTML.includes('Skill #10'));

    // Once Skills.json & IconSet are loaded, prompt disappears and icon+name render
    app.applyIconSetUrl('data:image/png;base64,AA==');
    app.syncGameDataFromArray('skills', [null, null, null, null, null, null, null, null, null, null, {
      id: 10, name: 'Fireball', iconIndex: 64, mpCost: 8, tpCost: 0, description: 'Scorches foe.'
    }]);
    app.renderCharacterSkills(actor);
    const skillsHtml = app.elementsById['char-skills-panel'].innerHTML;
    assert.ok(!skillsHtml.includes('Raw IDs only'));
    assert.ok(skillsHtml.includes('#10 Fireball'));
    assert.ok(skillsHtml.includes('rpg-icon'));
  });

  it('save_jp_decoder: isDummyDbName filters unnamed, separator, and placeholder entries', () => {
    const app = createAppHarness({
      extraExports: ['isDummyDbName']
    });

    assert.strictEqual(app.isDummyDbName(''), true);
    assert.strictEqual(app.isDummyDbName('(Unnamed)'), true);
    assert.strictEqual(app.isDummyDbName('-----$_'), true);
    assert.strictEqual(app.isDummyDbName('-----Original'), true);
    assert.strictEqual(app.isDummyDbName('ダミー'), true);
    assert.strictEqual(app.isDummyDbName('未使用'), true);
    assert.strictEqual(app.isDummyDbName('Sewing Kit'), false);
    assert.strictEqual(app.isDummyDbName('Heal Ampoule I'), false);
  });

  it('gamedata_storage: reconcileGameProfileForSave clears old game data when switching to a different versionId', async () => {
    const app = createAppHarness({
      extraExports: ['gameData', 'syncGameDataFromArray', 'extractSaveVersionId', 'reconcileGameProfileForSave', 'clearAllGameData']
    });

    assert.strictEqual(app.extractSaveVersionId({ system: { _versionId: 12345 } }), '12345');
    assert.strictEqual(app.extractSaveVersionId([{ '@gold': 10 }, { '@version_id': 999 }]), '999');

    // Load Game A data
    app.gameData.versionId = '11111';
    app.gameData.gameTitle = 'Game A';
    app.syncGameDataFromArray('items', [null, { id: 33, name: 'Sewing Kit' }]);
    assert.strictEqual(app.gameData.items[33], 'Sewing Kit');

    // Opening another save from Game A (same versionId) keeps Game A data
    await app.reconcileGameProfileForSave({ system: { _versionId: 11111 } }, 'mz');
    assert.strictEqual(app.gameData.items[33], 'Sewing Kit');

    // Opening a save from Game B (different versionId) clears Game A data and tags new versionId
    await app.reconcileGameProfileForSave({ system: { _versionId: 22222 } }, 'mz');
    assert.strictEqual(Object.keys(app.gameData.items).length, 0);
    assert.strictEqual(app.gameData.versionId, '22222');
  });
};
