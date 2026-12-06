  // App Mode State: 'save' or 'database'
  let currentAppMode = 'save';

  // Active Save State
  let currentFile = {
    name: '', size: 0, rawBytes: null, format: '', formatLabel: '', parsedRoot: null, originalRoot: null, engine: '', meta: {}
  };

  function getSaveLibs() {
    return {
      pako: typeof pako !== 'undefined' ? pako : null,
      LZString: typeof LZString !== 'undefined' ? LZString : null,
      RubyMarshal: typeof RubyMarshal !== 'undefined' ? RubyMarshal : null,
      RenpyZip: typeof RenpyZip !== 'undefined' ? RenpyZip : null,
      RenpyPickleDecode: typeof RenpyPickleDecode !== 'undefined' ? RenpyPickleDecode : null,
      RenpyPickleEncode: typeof RenpyPickleEncode !== 'undefined' ? RenpyPickleEncode : null
    };
  }

  function showWithTransition(el, displayVal = 'flex') {
    if (!el) return;
    el.style.display = displayVal;
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => el.classList.add('is-open'));
    } else {
      el.classList.add('is-open');
    }
  }

  function closeWithTransition(el, ms = 125) {
    if (!el) return;
    el.classList.remove('is-open');
    const canAnimate =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
      typeof requestAnimationFrame === 'function';
    if (canAnimate) {
      setTimeout(() => {
        if (!el.classList.contains('is-open')) {
          el.style.display = 'none';
        }
      }, ms);
    } else {
      el.style.display = 'none';
    }
  }

  function showSaveErrorBanner(msg) {
    const banner = document.getElementById('save-error-banner');
    const msgEl = document.getElementById('save-error-banner-msg');
    if (msgEl) msgEl.textContent = String(msg || 'Failed to process save file.');
    showWithTransition(banner, 'flex');
  }

  function clearSaveErrorBanner() {
    const banner = document.getElementById('save-error-banner');
    const msgEl = document.getElementById('save-error-banner-msg');
    if (msgEl) msgEl.textContent = '';
    closeWithTransition(banner, 125);
  }

  const btnDismissSaveError = document.getElementById('btn-dismiss-save-error');
  if (btnDismissSaveError) btnDismissSaveError.onclick = clearSaveErrorBanner;

  // Multi-file Database Store (keeps Weapons, Armors, Items, Skills, Enemies, Classes, Actors in memory simultaneously)
  const dbStore = {
    weapons: null,
    armors: null,
    items: null,
    skills: null,
    enemies: null,
    classes: null,
    actors: null
  };

  // Active Database State
  let currentDb = {
    category: 'weapons',
    fileName: 'Weapons.json',
    fileHandle: null,
    items: [],
    origItemsJson: '[]',
    selectedId: null,
    modifiedIds: new Set()
  };

  const gameData = {
    items: {}, itemTypes: {}, weapons: {}, armors: {}, skills: {}, states: {},
    elements: {}, equipTypes: {}, skillTypes: {}, weaponTypes: {}, armorTypes: {},
    variables: {}, switches: {},
    meta: { items: {}, weapons: {}, armors: {}, skills: {}, states: {} },
    rawArrays: { items: null, weapons: null, armors: null, skills: null, states: null },
    noteTagSchemas: { weapons: [], armors: [] },
    aiTrans: {},
    iconSetUrl: '',
    versionId: '',
    gameTitle: ''
  };
  let compareBaseline = null;
  let flatEntries = [];
  let activeCharacterIndex = 1;
  let originalGold = 0;

  // DOM Elements
  const btnModeSave = document.getElementById('btn-mode-save');
  const btnModeDb = document.getElementById('btn-mode-db');
  const headerDbActions = document.getElementById('header-db-actions');
  const appBadgeMode = document.getElementById('app-badge-mode');

  const uploadSection = document.getElementById('upload-section');
  const saveEditorScreen = document.getElementById('save-editor-screen');
  const dbModderScreen = document.getElementById('db-modder-screen');

  const labelFilename = document.getElementById('label-filename');
  const labelFormat = document.getElementById('label-format');
  const labelSize = document.getElementById('label-size');
  const labelChanges = document.getElementById('label-changes');
