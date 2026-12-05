'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT_DIR = path.resolve(__dirname, '../..');

function parseAppFilesFromBuilder() {
  const builderPath = path.join(ROOT_DIR, 'builder_promax.js');
  const src = fs.readFileSync(builderPath, 'utf8').replace(/\r\n/g, '\n');
  const match = src.match(/const\s+appFiles\s*=\s*\[([\s\S]*?)\];/);
  if (!match) {
    throw new Error('Failed to locate appFiles array in builder_promax.js');
  }
  const files = [];
  const itemRe = /(['"])((?:\\.|(?!\1).)*)\1/g;
  let m;
  while ((m = itemRe.exec(match[1])) !== null) {
    files.push(m[2]);
  }
  if (files.length === 0) {
    throw new Error('appFiles array in builder_promax.js is empty');
  }
  return files;
}

function createMockElement(id = '', tagName = 'DIV', onIdSet = null) {
  const classSet = new Set();
  const children = [];
  const attrs = {};
  let innerHtmlValue = '';
  let idValue = id;

  const el = {
    get id() {
      return idValue;
    },
    set id(val) {
      idValue = String(val || '');
      if (idValue && typeof onIdSet === 'function') onIdSet(idValue, el);
    },
    tagName,
    type: '',
    value: '',
    checked: false,
    textContent: '',
    style: { display: '' },
    files: [],
    children,
    parentElement: null,
    onclick: null,
    onchange: null,
    oninput: null,
    onkeydown: null,
    onmouseenter: null,
    onmouseleave: null,
    ondragover: null,
    ondragleave: null,
    ondrop: null,
    get innerHTML() {
      return innerHtmlValue;
    },
    set innerHTML(val) {
      innerHtmlValue = String(val == null ? '' : val);
      if (innerHtmlValue === '') children.length = 0;
    },
    classList: {
      add: (c) => classSet.add(c),
      remove: (c) => classSet.delete(c),
      toggle: (c, force) => {
        if (force === undefined) {
          if (classSet.has(c)) classSet.delete(c);
          else classSet.add(c);
        } else if (force) {
          classSet.add(c);
        } else {
          classSet.delete(c);
        }
      },
      contains: (c) => classSet.has(c)
    },
    getAttribute: (name) => (Object.prototype.hasOwnProperty.call(attrs, name) ? attrs[name] : null),
    setAttribute: (name, val) => { attrs[name] = String(val); },
    appendChild: (child) => {
      if (child && typeof child === 'object') child.parentElement = el;
      children.push(child);
      return child;
    },
    removeChild: (child) => {
      const idx = children.indexOf(child);
      if (idx !== -1) children.splice(idx, 1);
      if (child && typeof child === 'object') child.parentElement = null;
      return child;
    },
    contains: () => false,
    querySelector: (sel) => (sel === 'input' && innerHtmlValue.includes('<input') ? createMockElement('', 'INPUT') : null),
    querySelectorAll: () => [],
    focus: () => {},
    select: () => {},
    click: function() {
      if (typeof this.onclick === 'function') {
        this.onclick({ target: this, preventDefault: () => {}, stopPropagation: () => {} });
      }
    }
  };
  return el;
}

function createAppHarness(options = {}) {
  const appFiles = parseAppFilesFromBuilder();
  const appJs = appFiles
    .map(rel => fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8').replace(/\r\n/g, '\n'))
    .join('\n');

  const elementsById = {};
  const getEl = (id) => {
    const key = String(id || '');
    if (!elementsById[key]) {
      elementsById[key] = createMockElement(key, 'DIV');
    }
    return elementsById[key];
  };

  const pako = require(path.join(ROOT_DIR, 'pako.min.js'));
  const LZString = require(path.join(ROOT_DIR, 'node_modules/lz-string/libs/lz-string.min.js'));
  const { RubyMarshal } = require(path.join(ROOT_DIR, 'ruby_marshal.js'));
  const RenpyZip = require(path.join(ROOT_DIR, 'src/renpy_zip.js'));
  const RenpyPickleDecode = require(path.join(ROOT_DIR, 'src/renpy_pickle_decode.js'));
  const RenpyPickleEncode = require(path.join(ROOT_DIR, 'src/renpy_pickle_encode.js'));
  const SaveFormats = require(path.join(ROOT_DIR, 'src/save_formats.js'));

  class MockFileReader {
    readAsArrayBuffer(file) {
      this.result = file && file._buffer;
      if (typeof this.onload === 'function') this.onload();
    }
    readAsText(file) {
      this.result = file && file._text;
      if (typeof this.onload === 'function') this.onload();
    }
  }

  class MockBlob {
    constructor(parts, opts) {
      this.parts = parts;
      this.opts = opts;
    }
  }

  const sandbox = {
    window: {
      addEventListener: () => {},
      removeEventListener: () => {},
      matchMedia: () => ({ matches: false }),
      location: { protocol: 'http:', hostname: 'localhost' }
    },
    document: {
      body: createMockElement('body', 'BODY'),
      activeElement: null,
      getElementById: getEl,
      createElement: (tag) => createMockElement('', String(tag || 'DIV').toUpperCase(), (idVal, node) => {
        elementsById[idVal] = node;
      }),
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener: () => {},
      removeEventListener: () => {}
    },
    pako,
    LZString,
    RubyMarshal,
    RenpyZip,
    RenpyPickleDecode,
    RenpyPickleEncode,
    SaveFormats,
    TextDecoder,
    TextEncoder,
    Uint8Array,
    Blob: MockBlob,
    FileReader: MockFileReader,
    URL: {
      createObjectURL: () => 'blob:mock',
      revokeObjectURL: () => {}
    },
    setTimeout: () => 0,
    clearTimeout: () => {},
    navigator: {},
    console,
    ...(options.globals || {})
  };

  const extraExports = Array.isArray(options.extraExports) ? options.extraExports : [];
  for (const name of extraExports) {
    if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name)) {
      throw new Error(`Invalid extraExport identifier: ${name}`);
    }
  }
  const extraProps = extraExports
    .map(name => `    ${JSON.stringify(name)}: (typeof ${name} !== 'undefined' ? ${name} : undefined)`)
    .join(',\n');

  const wrappedSource = `(function() {
${appJs}
  return {
    // db_traits.js
    getEffectValue,
    setEffectValue,
    getTraitValue,
    setTraitValue,
    scanNoteTagSchemas,
    getNoteTagNumber,
    setNoteTagNumber,
    buildEquipTraitsMeta,
    // db_loader.js
    detectDbCategory,
    isStatesJson,
    isTranslationMapObject,
    syncGameDataFromArray,
    applyDatabaseJson,
    applySystemJsonData,
    applyTranslationMapJson,
    // db_bulk.js
    zeroItemWeight,
    // save_jp_decoder.js
    cleanRpgText,
    normalizeFullWidth,
    parseMaxItemTag,
    decodeJpSnippet,
    decodeEntitySummary,
    isDummyDbName,
    isEventDummyItem,
    isKeyOrEventItem,
    // save_renpy_meta.js & save_renpy.js
    getRenpyVarBadge,
    extractRenpyCharacters,
    extractRenpyQuickEdit,
    extractRenpyCombatCards,
    extractRenpyInventory,
    findRenpyMoneyTarget,
    getRenpyRoots,
    describeRenpyValue,
    isRenpyPriorityKey,
    compareRenpyKeys,
    isRenpyEditableKind,
    renderRenpyInfoCard,
    renderRenpyVariablesTab,
    renderRenpyEditor,
    // save_loader.js
    getGameAdapters,
    parseSaveData,
    markSaveModified,
    resetSaveModified,
    // ui_helpers.js
    isDangerousFormula,
    sanitizeDownloadName,
    escapeHtml,
    isSafeKey,
    formatBytes,
    safeJsonStringify,
    getJsonExArray,
    getPartyBag,
    ensurePartyBag,
    // Shared state & accessors
    gameData,
    dbStore,
    currentDb,
    JP_GLOSS_MAP,
    saveChanges,
    getCurrentFile: () => currentFile,
    setCurrentFile: (v) => { currentFile = v; },
    getCurrentAppMode: () => currentAppMode,
    resetAiTrans: () => { Object.keys(gameData.aiTrans).forEach(k => delete gameData.aiTrans[k]); },
    evalState: (expr) => eval(expr)${extraProps ? ',\n' + extraProps : ''}
  };
})();`;

  const ctx = vm.createContext(sandbox);
  const script = new vm.Script(wrappedSource, { filename: 'src_app_harness_bundle.js' });
  const exported = script.runInContext(ctx);

  return {
    ...exported,
    elementsById,
    sandbox,
    appFiles
  };
}

module.exports = {
  createAppHarness,
  parseAppFilesFromBuilder
};
