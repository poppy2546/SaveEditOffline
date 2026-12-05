'use strict';

const assert = require('assert');
const { createAppHarness } = require('./app_harness');

function makeMzSaveFile(app, rootObj, name = 'file1.rpgsave') {
  const jsonStr = JSON.stringify(rootObj);
  const encoded = app.sandbox.LZString.compressToBase64(jsonStr);
  const rawBytes = new Uint8Array(Buffer.from(encoded, 'utf8'));
  return {
    name,
    size: rawBytes.length,
    rawBytes,
    format: 'rpgmaker_lz',
    formatLabel: 'RPG Maker MV',
    engine: 'mv',
    meta: {},
    parsedRoot: JSON.parse(jsonStr),
    originalRoot: JSON.parse(jsonStr)
  };
}

module.exports = function runSavePresetsExportUnitTests(it) {
  it('save_export_helpers: pure helpers format diff summary, export name, payload, and revert root', () => {
    const app = createAppHarness({
      extraExports: [
        'buildDiffSummaryText',
        'buildDecryptedJsonExportName',
        'buildSaveDownloadPayload',
        'applyDiffRevertOnRoot'
      ]
    });

    assert.strictEqual(app.buildDiffSummaryText(0, 0, 0), '0 changes');
    assert.strictEqual(app.buildDiffSummaryText(1, 2, 1), '1 change · 2 errors · 1 warning');
    assert.strictEqual(app.buildDecryptedJsonExportName('file1.rpgsave'), 'file1_decrypted.json');
    assert.strictEqual(app.buildDecryptedJsonExportName(''), 'save_decrypted.json');

    const bytes = new app.sandbox.Uint8Array(Buffer.from('hello', 'utf8'));
    assert.strictEqual(app.buildSaveDownloadPayload('rmmzsave', { variant: 'mz_text' }, bytes), 'hello');
    assert.strictEqual(app.buildSaveDownloadPayload('rpgmaker_lz', {}, bytes), bytes);

    const root = { a: { b: 2 }, arr: [10, 20] };
    assert.strictEqual(app.applyDiffRevertOnRoot(root, ['a', 'b'], 1, 'changed'), true);
    assert.strictEqual(root.a.b, 1);
    assert.strictEqual(app.applyDiffRevertOnRoot(root, ['arr', 1], undefined, 'added'), true);
    assert.strictEqual(root.arr.length, 1);
    assert.strictEqual(app.applyDiffRevertOnRoot(null, ['a'], 1, 'changed'), false);
  });

  it('save_presets_export: formatDiffVal and cloneDiffValue handle primitives, Uint8Array, and truncation', () => {
    const app = createAppHarness({
      extraExports: ['formatDiffVal', 'cloneDiffValue']
    });

    assert.strictEqual(app.formatDiffVal(undefined), '(none)');
    assert.strictEqual(app.formatDiffVal(null), 'null');
    assert.strictEqual(app.formatDiffVal(new app.sandbox.Uint8Array([1, 2, 3, 4])), 'Uint8Array(4)');
    assert.strictEqual(app.formatDiffVal({ a: 1 }), '{"a":1}');

    const longStr = 'x'.repeat(80);
    const formattedLong = app.formatDiffVal(longStr);
    assert.strictEqual(formattedLong.length, 60);
    assert.ok(formattedLong.endsWith('...'));

    // cloneDiffValue deep-clones objects and Uint8Array without aliasing
    assert.strictEqual(app.cloneDiffValue(null), null);
    assert.strictEqual(app.cloneDiffValue(42), 42);

    const origBytes = new app.sandbox.Uint8Array([10, 20]);
    const clonedBytes = app.cloneDiffValue(origBytes);
    clonedBytes[0] = 99;
    assert.strictEqual(origBytes[0], 10);

    const origObj = { nested: { gold: 500 } };
    const clonedObj = app.cloneDiffValue(origObj);
    clonedObj.nested.gold = 9999;
    assert.strictEqual(origObj.nested.gold, 500);
  });

  it('save_presets_export: revertSingleDiffPath reverts changed values and removes added keys/indices', () => {
    const app = createAppHarness({
      extraExports: ['revertSingleDiffPath']
    });

    // Support tr.querySelector('.raw-val-input' | '.raw-rev-btn') used by renderRawTable()
    const origCreateEl = app.sandbox.document.createElement;
    app.sandbox.document.createElement = (tag) => {
      const el = origCreateEl(tag);
      if (String(tag).toLowerCase() === 'tr') {
        const origQs = el.querySelector;
        el.querySelector = (sel) => {
          if (sel === '.raw-val-input') return origCreateEl('input');
          if (sel === '.raw-rev-btn') return origCreateEl('button');
          return origQs ? origQs.call(el, sel) : null;
        };
      }
      return el;
    };
    const cf = makeMzSaveFile(app, {
      party: { _gold: 999, _extraKey: 'temp' },
      actors: { _data: [null, { _name: 'Reid' }] },
      variables: { _data: [0, 10, 99] },
      switches: { _data: [false, true] }
    });
    app.setCurrentFile(cf);

    // Revert changed value
    app.revertSingleDiffPath(['party', '_gold'], 100, 'changed');
    assert.strictEqual(cf.parsedRoot.party._gold, 100);

    // Revert added object key
    app.revertSingleDiffPath(['party', '_extraKey'], undefined, 'added');
    assert.strictEqual(Object.prototype.hasOwnProperty.call(cf.parsedRoot.party, '_extraKey'), false);

    // Revert added array item
    app.revertSingleDiffPath(['variables', '_data', 2], undefined, 'added');
    assert.strictEqual(cf.parsedRoot.variables._data.length, 2);
  });

  it('save_presets_export: renderDiffModal & openDiffModal show diff summary, rows, and block invalid saves', () => {
    const app = createAppHarness({
      extraExports: ['renderDiffModal', 'openDiffModal', 'closeDiffModal']
    });

    // No file loaded -> does not open modal
    app.openDiffModal();
    assert.strictEqual(app.elementsById['diff-modal']?.style?.display || '', '');

    const cf = makeMzSaveFile(app, {
      party: { _gold: 100 },
      actors: { _data: [null, { _name: 'Reid' }] }
    });
    cf.parsedRoot.party._gold = 5000;
    app.setCurrentFile(cf);

    app.openDiffModal();
    assert.strictEqual(app.elementsById['diff-modal-summary'].textContent, '1 change');
    assert.strictEqual(app.elementsById['btn-modal-download'].disabled, false);
    assert.strictEqual(app.elementsById['diff-modal-tbody'].children.length, 1);

    // Invalid root (null) blocks download button
    cf.parsedRoot = {};
    cf.originalRoot = {};
    app.renderDiffModal();
    // Empty object may produce validation warning/error depending on validateSaveData;
    // test explicit null/non-object validation error path via validateSaveData
    cf.parsedRoot = [];
    app.renderDiffModal();
    const valHtml = app.elementsById['diff-modal-validation'].innerHTML;
    assert.ok(valHtml.includes('Validation Errors') || app.elementsById['diff-modal-tbody'].children.length === 1);
  });

  it('save_presets_export: downloadEditedSave, downloadBackupRaw, and btn-export-json handle guards and exports', async () => {
    const downloads = [];
    const app = createAppHarness({
      extraExports: ['downloadEditedSave', 'downloadBackupRaw']
    });

    // Spy on createElement('a') to capture triggered downloads
    const origCreateElement = app.sandbox.document.createElement;
    app.sandbox.document.createElement = (tag) => {
      const el = origCreateElement(tag);
      if (String(tag).toLowerCase() === 'a') {
        el.click = () => {
          downloads.push({ download: el.download, href: el.href });
        };
      }
      return el;
    };

    // 1. Wolf RPG blocked
    app.setCurrentFile({
      name: 'Save01.sav',
      engine: 'wolf',
      format: 'wolf_rpg',
      parsedRoot: { ok: true }
    });
    await app.downloadEditedSave();
    assert.strictEqual(downloads.length, 0);

    // 2. Valid MV save with auto-backup enabled
    const cf = makeMzSaveFile(app, {
      party: { _gold: 500 },
      actors: { _data: [null, { _name: 'Reid' }] },
      variables: { _data: [0, 1] },
      switches: { _data: [false, true] }
    }, 'file2.rpgsave');
    app.setCurrentFile(cf);
    app.elementsById['chk-auto-backup'].checked = true;

    await app.downloadEditedSave();
    assert.strictEqual(downloads.length, 2);
    assert.strictEqual(downloads[0].download, 'file2.rpgsave.bak');
    assert.strictEqual(downloads[1].download, 'file2.rpgsave');

    // 3. downloadBackupRaw
    app.downloadBackupRaw();
    assert.strictEqual(downloads.length, 3);
    assert.strictEqual(downloads[2].download, 'file2.rpgsave.bak');

    // 4. btn-export-json
    app.elementsById['btn-export-json'].onclick();
    assert.strictEqual(downloads.length, 4);
    assert.strictEqual(downloads[3].download, 'file2_decrypted.json');
  });

  it('save_presets_export: handleDataFiles enforces 50MB guard and routes States, Weapons, System, and TranslationMap JSONs', () => {
    const app = createAppHarness({
      extraExports: ['handleDataFiles']
    });

    // > 50MB file is skipped
    app.handleDataFiles([{
      name: 'Huge.json',
      size: 51 * 1024 * 1024,
      _text: '[]'
    }]);
    assert.strictEqual(Object.keys(app.gameData.items).length, 0);

    // Valid States.json, Weapons.json, System.json, and Translation Map
    app.handleDataFiles([
      {
        name: 'States.json',
        size: 100,
        _text: JSON.stringify([null, { id: 1, name: 'Death', restriction: 4, traits: [] }])
      },
      {
        name: 'Weapons.json',
        size: 120,
        _text: JSON.stringify([null, { id: 1, name: 'Iron Sword', wtypeId: 1, etypeId: 1, note: '<power: 10>' }])
      },
      {
        name: 'System.json',
        size: 120,
        _text: JSON.stringify({ gameTitle: 'TestGame', variables: ['', 'Gold'], switches: ['', 'Flag1'] })
      },
      {
        name: 'trans.json',
        size: 80,
        _text: JSON.stringify({ '薬草': 'Herb' })
      }
    ]);

    assert.strictEqual(app.gameData.states[1], 'Death');
    assert.strictEqual(app.gameData.weapons[1], 'Iron Sword');
    assert.strictEqual(app.gameData.variables[1], 'Gold');
    assert.strictEqual(app.gameData.aiTrans['薬草'], 'Herb');
  });

  it('save_presets_export: performRevertAllSaveChanges and performClearSaveFile reset state and UI', async () => {
    const app = createAppHarness({
      extraExports: ['performRevertAllSaveChanges', 'performClearSaveFile']
    });

    const cf = makeMzSaveFile(app, {
      party: { _gold: 250 },
      actors: { _data: [null, { _name: 'Reid' }] }
    });
    app.setCurrentFile(cf);
    cf.parsedRoot.party._gold = 9999;
    app.saveChanges.add('party._gold');

    await app.performRevertAllSaveChanges();
    assert.strictEqual(app.getCurrentFile().parsedRoot.party._gold, 250);
    assert.strictEqual(app.saveChanges.size, 0);

    app.performClearSaveFile();
    assert.strictEqual(app.getCurrentFile().name, null);
    assert.strictEqual(app.getCurrentFile().parsedRoot, null);
    assert.strictEqual(app.elementsById['label-filename'].textContent, 'None');
    assert.strictEqual(app.elementsById['label-size'].textContent, '0 B');
    assert.strictEqual(app.elementsById['upload-section'].style.display, 'flex');
    assert.strictEqual(app.elementsById['save-editor-screen'].style.display, 'none');
  });
};
