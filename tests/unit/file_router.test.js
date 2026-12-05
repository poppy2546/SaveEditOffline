'use strict';

const assert = require('assert');
const { createAppHarness } = require('./app_harness');

module.exports = function runFileRouterUnitTests(it) {
  it('file_router: handleIncomingFiles ignores empty/null input safely', () => {
    const app = createAppHarness({
      extraExports: ['handleIncomingFile', 'handleIncomingFiles']
    });

    app.handleIncomingFiles(null);
    app.handleIncomingFiles([]);
    assert.strictEqual(app.getCurrentFile().name, '');
    assert.strictEqual(app.dbStore.items, null);
  });

  it('file_router: routes save file + JSON DB files together (save takes priority, DB does not steal focus)', async () => {
    const app = createAppHarness({
      extraExports: ['handleIncomingFile', 'handleIncomingFiles']
    });

    const mvPayload = JSON.stringify({
      party: { _gold: 777 },
      actors: { _data: [null, { _name: 'Reid' }] },
      variables: { _data: [0, 10] },
      switches: { _data: [false, true] }
    });
    const encoded = app.sandbox.LZString.compressToBase64(mvPayload);
    const saveBytes = Buffer.from(encoded, 'utf8');
    const saveFile = {
      name: 'file1.rpgsave',
      size: saveBytes.length,
      _buffer: saveBytes.buffer.slice(saveBytes.byteOffset, saveBytes.byteOffset + saveBytes.byteLength)
    };

    const itemsJson = JSON.stringify([null, { id: 1, name: 'Potion', itypeId: 1, consumable: true }]);
    const itemsFile = {
      name: 'Items.json',
      size: itemsJson.length,
      _text: itemsJson
    };

    app.handleIncomingFiles([itemsFile, saveFile]);
    await new Promise((r) => setTimeout(r, 0));

    const loadedSave = app.getCurrentFile();
    assert.strictEqual(loadedSave.name, 'file1.rpgsave');
    assert.strictEqual(loadedSave.format, 'rpgmaker_lz');
    assert.strictEqual(loadedSave.parsedRoot.party._gold, 777);

    // Items.json should be loaded into dbStore alongside the save file
    assert.ok(app.dbStore.items);
    assert.strictEqual(app.dbStore.items.fileName, 'Items.json');
  });

  it('file_router: routes JSON-only drop (case-insensitive .JSON) to DB editor and activates first file only', () => {
    const app = createAppHarness({
      extraExports: ['handleIncomingFile', 'handleIncomingFiles']
    });

    const actorsJson = JSON.stringify([null, { id: 1, name: 'Harold', classId: 1, initialLevel: 1, maxLevel: 99 }]);
    const weaponsJson = JSON.stringify([null, { id: 1, name: 'Sword', wtypeId: 1, etypeId: 1 }]);

    app.handleIncomingFiles([
      { name: 'ACTORS.JSON', size: actorsJson.length, _text: actorsJson },
      { name: 'Weapons.json', size: weaponsJson.length, _text: weaponsJson }
    ]);

    assert.ok(app.dbStore.actors);
    assert.ok(app.dbStore.weapons);
    assert.strictEqual(app.currentDb.fileName, 'ACTORS.JSON');
    assert.strictEqual(app.getCurrentAppMode(), 'database');
  });

  it('file_router: handleIncomingFile delegates single file and dropzone/fileInput events clear input value', () => {
    const app = createAppHarness({
      extraExports: ['handleIncomingFile', 'handleIncomingFiles']
    });

    const fileInput = app.elementsById['file-input'];
    const dropzone = app.elementsById['dropzone'];
    const itemsJson = JSON.stringify([null, { id: 1, name: 'Ether', itypeId: 1, consumable: true }]);
    const singleFile = { name: 'Items.json', size: itemsJson.length, _text: itemsJson };

    app.handleIncomingFile(singleFile);
    assert.ok(app.dbStore.items);
    assert.strictEqual(app.dbStore.items.fileName, 'Items.json');

    // Simulate fileInput.onchange
    const weaponsJson = JSON.stringify([null, { id: 1, name: 'Axe', wtypeId: 1, etypeId: 1 }]);
    fileInput.value = 'C:\\fakepath\\Weapons.json';
    fileInput.onchange({
      target: {
        files: [{ name: 'Weapons.json', size: weaponsJson.length, _text: weaponsJson }]
      }
    });
    assert.ok(app.dbStore.weapons);
    assert.strictEqual(app.dbStore.weapons.fileName, 'Weapons.json');
    assert.strictEqual(fileInput.value, '');

    // Simulate dragover / dragleave on dropzone
    let prevented = false;
    dropzone.ondragover({ preventDefault: () => { prevented = true; } });
    assert.strictEqual(prevented, true);
    assert.strictEqual(dropzone.classList.contains('drag-over'), true);

    dropzone.ondragleave();
    assert.strictEqual(dropzone.classList.contains('drag-over'), false);
  });
};
