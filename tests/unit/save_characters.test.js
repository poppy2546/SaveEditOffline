'use strict';

const assert = require('assert');
const { createAppHarness } = require('./app_harness');

module.exports = function runSaveCharactersUnitTests(it) {
  it('save_characters: renderCharactersTab handles null/empty actors and disables party action buttons', () => {
    const app = createAppHarness({
      extraExports: ['renderCharactersTab', 'renderCharacterStats']
    });

    app.renderCharactersTab(null);
    assert.strictEqual(app.elementsById['badge-char-count'].textContent, '0');
    assert.strictEqual(app.elementsById['char-dropdown'].disabled, true);
    assert.strictEqual(app.elementsById['btn-char-full-heal'].disabled, true);
    assert.strictEqual(app.elementsById['btn-party-full-heal'].disabled, true);
    assert.strictEqual(app.elementsById['btn-char-cure-states'].disabled, true);
    assert.strictEqual(app.elementsById['btn-char-max-stats'].disabled, true);
    assert.ok(app.elementsById['char-stats-container'].innerHTML.includes('No party members'));
  });

  it('save_characters: renderCharactersTab populates MZ actors, heals HP/MP, and cures states', () => {
    const app = createAppHarness({
      extraExports: ['renderCharactersTab', 'renderCharacterStats']
    });

    const actors = {
      _data: [
        null,
        {
          _actorId: 1,
          _name: 'Reid',
          _level: 12,
          _hp: 45,
          _mp: 10,
          _states: [4, 6],
          _paramPlus: [0, 0, 5, 0, 0, 0, 0, 0]
        }
      ]
    };

    app.setCurrentFile({
      name: 'file1.rpgsave',
      format: 'rpgmaker_lz',
      engine: 'mv',
      parsedRoot: { actors }
    });

    app.renderCharactersTab(actors);

    assert.strictEqual(app.elementsById['badge-char-count'].textContent, 1);
    assert.strictEqual(app.elementsById['char-dropdown'].disabled, false);
    assert.strictEqual(app.elementsById['btn-char-full-heal'].disabled, false);

    // Full Heal
    app.elementsById['btn-char-full-heal'].onclick();
    assert.strictEqual(actors._data[1]._hp, 9999);
    assert.strictEqual(actors._data[1]._mp, 9999);
    assert.ok(app.saveChanges.has('Full Heal'));

    // Cure States
    app.elementsById['btn-char-cure-states'].onclick();
    assert.strictEqual(actors._data[1]._states.length, 0);
    assert.ok(app.saveChanges.has('Cure States'));
  });

  it('save_characters: Full Heal and Cure States support Ruby Marshal actor fields (@hp/@sp/@states.@a)', () => {
    const app = createAppHarness({
      extraExports: ['renderCharactersTab', 'renderCharacterStats']
    });

    const actors = {
      '@data': [
        null,
        {
          '@actor_id': 1,
          '@name': 'Aluxes',
          '@level': 8,
          '@hp': 120,
          '@sp': 30,
          '@states': { '@a': [2, 3] }
        }
      ]
    };

    app.setCurrentFile({
      name: 'Save1.rxdata',
      format: 'ruby_marshal',
      engine: 'ruby',
      parsedRoot: [actors]
    });

    app.renderCharactersTab(actors);
    app.elementsById['btn-char-full-heal'].onclick();
    assert.strictEqual(actors['@data'][1]['@hp'], 9999);
    assert.strictEqual(actors['@data'][1]['@sp'], 9999);

    app.elementsById['btn-char-cure-states'].onclick();
    assert.strictEqual(actors['@data'][1]['@states']['@a'].length, 0);
  });

  it('save_characters: Heal & Cure Party restores vitals and clears states for all actors', () => {
    const app = createAppHarness({
      extraExports: ['renderCharactersTab', 'renderCharacterStats']
    });

    const actors = {
      _data: [
        null,
        { _actorId: 1, _name: 'Reid', _level: 10, _hp: 12, _mp: 3, _states: [4] },
        { _actorId: 2, _name: 'Farah', _level: 9, _hp: 0, _mp: 5, _states: [1, 6] }
      ]
    };

    app.setCurrentFile({
      name: 'file1.rmmzsave',
      format: 'rpgmaker_mz',
      engine: 'mz',
      parsedRoot: { actors }
    });

    app.renderCharactersTab(actors);
    assert.strictEqual(app.elementsById['btn-party-full-heal'].disabled, false);

    app.elementsById['btn-party-full-heal'].onclick();
    assert.strictEqual(actors._data[1]._hp, 9999);
    assert.strictEqual(actors._data[1]._mp, 9999);
    assert.strictEqual(actors._data[1]._states.length, 0);
    assert.strictEqual(actors._data[2]._hp, 9999);
    assert.strictEqual(actors._data[2]._mp, 9999);
    assert.strictEqual(actors._data[2]._states.length, 0);
    assert.ok(app.saveChanges.has('Heal & Cure Party'));
  });

  it('save_characters: Learn All DB Skills adds valid skills and skips dummies', () => {
    const app = createAppHarness({
      extraExports: ['renderCharactersTab', 'renderCharacterStats']
    });

    const actors = {
      _data: [
        null,
        { _actorId: 1, _name: 'Reid', _level: 10, _hp: 500, _mp: 100, _skills: [2] }
      ]
    };

    app.setCurrentFile({
      name: 'file1.rmmzsave',
      format: 'rpgmaker_mz',
      engine: 'mz',
      parsedRoot: { actors }
    });

    app.renderCharactersTab(actors);
    app.elementsById['btn-char-learn-all-skills'].onclick();
    assert.strictEqual(actors._data[1]._skills.length, 1);

    app.gameData.skills = { 1: 'Attack', 2: 'Fire', 3: '---', 4: 'Heal' };
    app.gameData.meta.skills = {
      1: { isDummy: false },
      2: { isDummy: false },
      3: { isDummy: true },
      4: { isDummy: false }
    };

    app.renderCharactersTab(actors);
    app.elementsById['btn-char-learn-all-skills'].onclick();
    assert.deepStrictEqual(actors._data[1]._skills, [2, 1, 4]);
    assert.ok(app.saveChanges.has('Learn All DB Skills'));
  });
};
