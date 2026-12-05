'use strict';

const assert = require('assert');
const { createAppHarness } = require('./app_harness');

module.exports = function runDbEditorUnitTests(it) {
  it('db_editor: bindDetailEvents handles weapon god-mode, free-price, zero-weight, and name sync', () => {
    const app = createAppHarness({
      extraExports: ['bindDetailEvents']
    });

    const weapon = {
      id: 1,
      name: 'Iron Sword',
      description: 'Basic blade',
      price: 500,
      note: '<Weight: 10>',
      params: [0, 0, 12, 0, 0, 0, 0, 0]
    };
    app.currentDb.category = 'weapons';
    app.currentDb.items = [null, weapon];
    app.currentDb.modifiedIds.clear();

    app.bindDetailEvents(weapon);

    // God weapon
    app.elementsById['btn-db-god-weapon'].onclick();
    assert.strictEqual(weapon.params[2], 9999);
    assert.strictEqual(weapon.params[4], 9999);
    assert.ok(app.currentDb.modifiedIds.has(1));

    // Free price
    app.elementsById['btn-db-free-price'].onclick();
    assert.strictEqual(weapon.price, 0);

    // Zero weight
    app.elementsById['btn-db-zero-weight'].onclick();
    assert.ok(weapon.note.includes('0'));

    // Name change syncs gameData
    app.elementsById['detail-name'].value = 'Mythril Sword';
    app.elementsById['detail-name'].onchange();
    assert.strictEqual(weapon.name, 'Mythril Sword');
    assert.strictEqual(app.gameData.weapons[1], 'Mythril Sword');
  });

  it('db_editor: bindDetailEvents sets armor god-mode stats and blocks dangerous damage formulas', () => {
    const app = createAppHarness({
      extraExports: ['bindDetailEvents']
    });

    const armor = {
      id: 2,
      name: 'Leather Vest',
      params: [0, 0, 0, 5, 0, 0, 0, 0],
      damage: { type: 1, formula: 'a.atk * 2' }
    };
    app.currentDb.category = 'armors';
    app.currentDb.items = [null, null, armor];
    app.currentDb.modifiedIds.clear();

    app.bindDetailEvents(armor);

    // Armor god stats
    app.elementsById['btn-db-god-weapon'].onclick();
    assert.strictEqual(armor.params[3], 9999);
    assert.strictEqual(armor.params[0], 99999);

    // Dangerous formula blocked
    app.currentDb.modifiedIds.clear();
    const formulaEl = app.elementsById['item-formula'];
    formulaEl.value = 'process.exit(1)';
    formulaEl.onchange();
    assert.strictEqual(armor.damage.formula, 'a.atk * 2');
    assert.strictEqual(formulaEl.value, 'a.atk * 2');
    assert.strictEqual(app.currentDb.modifiedIds.has(2), false);

    // Safe formula accepted
    formulaEl.value = 'a.atk * 4 - b.def * 2';
    formulaEl.onchange();
    assert.strictEqual(armor.damage.formula, 'a.atk * 4 - b.def * 2');
    assert.ok(app.currentDb.modifiedIds.has(2));
  });
};
