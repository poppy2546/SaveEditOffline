  // -------------------------------------------------------------
  // DATABASE MODDER LOGIC
  // -------------------------------------------------------------
  function detectDbCategory(fileName, jsonArr) {
    if (!Array.isArray(jsonArr)) return null;
    const sample = jsonArr.find(x => x && typeof x === 'object' && x.id);
    if (sample) {
      // Reject unsupported RPG Maker tables (States, Troops, Tilesets, MapInfos, CommonEvents, Animations)
      if ('restriction' in sample || 'autoRemovalTiming' in sample || 'members' in sample || 'pages' in sample ||
          'tilesetNames' in sample || 'parentId' in sample || 'list' in sample || 'frames' in sample ||
          'timings' in sample || 'effectName' in sample) {
        return null;
      }
      if ((Array.isArray(sample.params) && Array.isArray(sample.params[0])) || 'expParams' in sample || 'learnings' in sample) {
        return 'classes';
      }
      if ('classId' in sample || 'initialLevel' in sample || 'maxLevel' in sample || 'equips' in sample) {
        return 'actors';
      }
      if ('dropItems' in sample || 'actions' in sample || 'battlerName' in sample) {
        return 'enemies';
      }
      if ('wtypeId' in sample) return 'weapons';
      if ('atypeId' in sample || 'etypeId' in sample) return 'armors';
      if ('stypeId' in sample || 'mpCost' in sample || 'tpCost' in sample) return 'skills';
      if ('itypeId' in sample || 'consumable' in sample) return 'items';
    }
    const baseName = String(fileName || '').replace(/\.json$/i, '').toLowerCase();
    if (baseName.includes('weapon')) return 'weapons';
    if (baseName.includes('armor')) return 'armors';
    if (baseName.includes('item')) return 'items';
    if (baseName.includes('skill')) return 'skills';
    if (baseName.includes('enem')) return 'enemies';
    if (baseName.includes('class')) return 'classes';
    if (baseName.includes('actor')) return 'actors';
    return null;
  }

  function isTranslationMapObject(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
    if (obj.party || obj.actors || obj.variables || obj.switches || obj.__ruby_class__) return false;
    const keys = Object.keys(obj);
    return keys.length > 0 && keys.every(k => typeof k === 'string' && typeof obj[k] === 'string');
  }

  function refreshLoadedGameDataMeta() {
    ['items', 'weapons', 'armors', 'skills'].forEach(cat => {
      const src = gameData.rawArrays ? gameData.rawArrays[cat] : null;
      if (Array.isArray(src)) syncGameDataFromArray(cat, src);
    });
  }

  function applyTranslationMapJson(fileName, obj) {
    let added = 0;
    Object.keys(obj).forEach(k => {
      if (!isSafeKey(k)) return;
      const val = String(obj[k] || '').trim();
      if (!val) return;
      gameData.aiTrans[k] = val;
      added++;
    });
    refreshLoadedGameDataMeta();
    if (currentFile && currentFile.parsedRoot) setupVisualEditor();
    if (currentAppMode === 'database') renderDbMasterList();
    renderDataFilesStatus();
    showToast(`Loaded ${added} translations from ${fileName}`, 'success');
    return true;
  }

  function isStatesJson(fileName, jsonArr) {
    if (!Array.isArray(jsonArr)) return false;
    const sample = jsonArr.find(x => x && typeof x === 'object' && x.id);
    if (sample) return ('restriction' in sample || 'autoRemovalTiming' in sample) && 'traits' in sample;
    return /^states(\.json)?$/i.test(String(fileName || '').trim());
  }

  function applySystemJsonData(json) {
    if (!json || typeof json !== 'object' || Array.isArray(json)) return false;
    const mapArray = (arr, target) => {
      if (!Array.isArray(arr)) return false;
      Object.keys(target).forEach(k => delete target[k]);
      arr.forEach((n, i) => { if (i > 0 && n) target[i] = n; });
      return true;
    };
    let touched = false;
    if (json.versionId !== undefined && json.versionId !== null && json.versionId !== '') {
      gameData.versionId = String(json.versionId);
      touched = true;
    }
    if (typeof json.gameTitle === 'string' && json.gameTitle.trim()) {
      gameData.gameTitle = json.gameTitle.trim();
      touched = true;
    }
    if (Array.isArray(json.variables)) {
      gameData.variables = {};
      json.variables.forEach((n, i) => { if (n) gameData.variables[i] = n; });
      touched = true;
    }
    if (Array.isArray(json.switches)) {
      gameData.switches = {};
      json.switches.forEach((n, i) => { if (n) gameData.switches[i] = n; });
      touched = true;
    }
    if (mapArray(json.elements, gameData.elements)) touched = true;
    if (mapArray(json.equipTypes, gameData.equipTypes)) touched = true;
    if (mapArray(json.skillTypes, gameData.skillTypes)) touched = true;
    if (mapArray(json.weaponTypes, gameData.weaponTypes)) touched = true;
    if (mapArray(json.armorTypes, gameData.armorTypes)) touched = true;
    return touched;
  }

  function getStateLabel(id) {
    const nm = gameData.states && gameData.states[id];
    return nm ? `${nm} (#${id})` : `State #${id}`;
  }

  function getElementLabel(id) {
    const nm = gameData.elements && gameData.elements[id];
    return nm ? `${nm} (#${id})` : `Element #${id}`;
  }

  function getEquipTypeLabel(id) {
    const nm = gameData.equipTypes && gameData.equipTypes[id];
    return nm ? `${nm} (#${id})` : `Slot #${id}`;
  }

  function applyDatabaseJson(fileName, json, handle = null, autoSwitch = true) {
    if (!Array.isArray(json) && json && typeof json === 'object') {
      if (isTranslationMapObject(json)) {
        return applyTranslationMapJson(fileName, json);
      }
      if (applySystemJsonData(json)) {
        refreshLoadedGameDataMeta();
        scheduleSaveGameDataCache();
        if (currentFile.parsedRoot) setupVisualEditor();
        renderDataFilesStatus();
        updateDbRefStatus();
        if (!(currentFile && currentFile.parsedRoot) && autoSwitch) {
          switchAppMode('database');
        } else if (currentAppMode === 'database' && currentDb.items.length > 0) {
          renderDbMasterList(true);
          const sel = currentDb.items.find(x => x && x.id === currentDb.selectedId);
          if (sel) renderDbDetail(sel);
        }
        showToast(`Loaded System data (Variables/Switches/Elements) from ${fileName}`, 'success');
        return true;
      }
      showToast(`Skipped ${fileName}: unsupported JSON table.`, 'warn');
      return false;
    }

    if (!Array.isArray(json)) throw new Error('Database file (.json) must be a valid RPG Maker JSON array.');

    if (isStatesJson(fileName, json)) {
      syncGameDataFromArray('states', json);
      refreshLoadedGameDataMeta();
      scheduleSaveGameDataCache();
      const count = Object.keys(gameData.states).length;
      if (currentFile.parsedRoot) setupVisualEditor();
      renderDataFilesStatus();
      updateDbRefStatus();
      if (!(currentFile && currentFile.parsedRoot) && autoSwitch) {
        switchAppMode('database');
      } else if (currentAppMode === 'database' && currentDb.items.length > 0) {
        renderDbMasterList(true);
        const sel = currentDb.items.find(x => x && x.id === currentDb.selectedId);
        if (sel) renderDbDetail(sel);
      }
      showToast(`Loaded ${count} states from ${fileName}`, 'success');
      return true;
    }

    const cat = detectDbCategory(fileName, json);
    if (!cat) {
      showToast(`Skipped ${fileName}: Unsupported database file.`, 'warn');
      return false;
    }
    const validItems = json.filter(x => x && x.id && isSafeKey(x.id));
    const hasRiskyFormula = validItems.some(x => x.damage && isDangerousFormula(x.damage.formula));

    if (gameData[cat]) {
      syncGameDataFromArray(cat, json);
      if (cat === 'skills') refreshLoadedGameDataMeta();
      scheduleSaveGameDataCache();
    }
    if (cat === 'weapons' || cat === 'armors') {
      scanNoteTagSchemas(cat, json);
    }
    if (currentFile.parsedRoot) setupVisualEditor();
    renderDataFilesStatus();

    const firstActive = validItems.find(x => !isDummyDbName(x.name)) || validItems[0];
    dbStore[cat] = {
      category: cat,
      fileName: fileName,
      fileHandle: handle,
      items: json,
      origItemsJson: JSON.stringify(json),
      selectedId: firstActive ? firstActive.id : null,
      modifiedIds: new Set()
    };

    if (autoSwitch || !dbStore[currentDb.category] || currentDb.category === cat) {
      syncCurrentDbFromStore(cat);
    }
    switchAppMode('database');
    updateDbCategoryButtons(currentDb.category);
    updateDbSlotBadges();
    renderDbBulkActions();
    renderDbMasterList();
    if (hasRiskyFormula) {
      showToast(`Warning: ${fileName} contains suspicious script calls in damage.formula!`, 'danger');
    } else {
      showToast(`Loaded ${fileName} (${validItems.length} entries)`, 'success');
    }
    return true;
  }

  function loadDatabaseFile(file, handle = null, autoSwitch = true) {
    if (file && file.size > 50 * 1024 * 1024) {
      showToast('File exceeds the 50MB safety limit.', 'danger');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const json = JSON.parse(reader.result);
        const isSaveJson = json && typeof json === 'object' && (
          (!Array.isArray(json) && (json.party || json.actors)) ||
          (Array.isArray(json) && json.some(x => x && (x.__ruby_class__ || x['@gold'] !== undefined || x['@data'] !== undefined)))
        );
        if (isSaveJson && !handle) {
          loadSaveFile(file);
          return;
        }
        applyDatabaseJson(file.name, json, handle, autoSwitch);
      } catch(e) {
        showToast(`Failed to parse ${file.name}: ${e.message}`, 'danger');
      }
    };
    reader.readAsText(file);
  }

  function syncCurrentDbFromStore(cat) {
    const defaultNames = {
      weapons: 'Weapons.json', armors: 'Armors.json', items: 'Items.json', skills: 'Skills.json',
      enemies: 'Enemies.json', classes: 'Classes.json', actors: 'Actors.json'
    };
    if (dbStore[cat]) {
      currentDb.category = cat;
      currentDb.fileName = dbStore[cat].fileName;
      currentDb.fileHandle = dbStore[cat].fileHandle;
      currentDb.items = dbStore[cat].items;
      currentDb.origItemsJson = dbStore[cat].origItemsJson;
      currentDb.selectedId = dbStore[cat].selectedId;
      currentDb.modifiedIds = dbStore[cat].modifiedIds;
    } else {
      currentDb.category = cat;
      currentDb.fileName = defaultNames[cat] || (cat.charAt(0).toUpperCase() + cat.slice(1) + '.json');
      currentDb.fileHandle = null;
      currentDb.items = [];
      currentDb.origItemsJson = '[]';
      currentDb.selectedId = null;
      currentDb.modifiedIds = new Set();
    }
  }

  function clearDatabaseCategory(cat) {
    if (!cat) cat = currentDb.category;
    if (!dbStore[cat] && (!currentDb.items || currentDb.items.length === 0)) return;
    dbStore[cat] = null;
    if (gameData && gameData[cat]) {
      gameData[cat] = {};
      if (gameData.meta && gameData.meta[cat]) gameData.meta[cat] = {};
      if (gameData.rawArrays && cat in gameData.rawArrays) gameData.rawArrays[cat] = null;
    }
    if (gameData.noteTagSchemas && (cat === 'weapons' || cat === 'armors')) {
      gameData.noteTagSchemas[cat] = [];
    }
    if (cat === 'skills') refreshLoadedGameDataMeta();
    scheduleSaveGameDataCache();
    syncCurrentDbFromStore(cat);
    updateDbCategoryButtons(cat);
    updateDbSlotBadges();
    renderDbBulkActions();
    renderDbMasterList();
    renderDataFilesStatus();
    if (currentFile && currentFile.parsedRoot) setupVisualEditor();
    if (dbMultiFileInput) dbMultiFileInput.value = '';
    showToast(`Cleared ${cat.charAt(0).toUpperCase() + cat.slice(1)} database file.`, 'info');
  }

  function hasUnsavedDbChanges() {
    return Object.keys(dbStore).some(c => dbStore[c] && dbStore[c].modifiedIds && dbStore[c].modifiedIds.size > 0);
  }

  function hasUnsavedChanges() {
    return (saveChanges && saveChanges.size > 0) || hasUnsavedDbChanges();
  }

  function performClearAllDatabaseFiles() {
    const allCats = ['weapons', 'armors', 'items', 'skills', 'enemies', 'classes', 'actors'];
    allCats.forEach(c => {
      dbStore[c] = null;
      if (gameData && gameData[c]) {
        gameData[c] = {};
        if (gameData.meta && gameData.meta[c]) gameData.meta[c] = {};
        if (gameData.rawArrays && c in gameData.rawArrays) gameData.rawArrays[c] = null;
      }
      if (gameData.noteTagSchemas && (c === 'weapons' || c === 'armors')) {
        gameData.noteTagSchemas[c] = [];
      }
    });
    syncCurrentDbFromStore(currentDb.category);
    scheduleSaveGameDataCache();
    updateDbCategoryButtons(currentDb.category);
    updateDbSlotBadges();
    renderDbBulkActions();
    renderDbMasterList();
    renderDataFilesStatus();
    if (currentFile && currentFile.parsedRoot) setupVisualEditor();
    if (dbMultiFileInput) dbMultiFileInput.value = '';
    showToast('All database files cleared.', 'info');
  }

  function clearAllDatabaseFiles() {
    const allCats = ['weapons', 'armors', 'items', 'skills', 'enemies', 'classes', 'actors'];
    const loaded = allCats.some(c => dbStore[c] && dbStore[c].items && dbStore[c].items.length > 0);
    if (!loaded) {
      showToast('No database files are currently loaded.', 'info');
      return;
    }
    const modCount = allCats.reduce((sum, c) => sum + (dbStore[c] && dbStore[c].modifiedIds ? dbStore[c].modifiedIds.size : 0), 0);
    openConfirmDialog({
      title: 'Clear all database files?',
      message: modCount > 0
        ? `You have ${modCount} unsaved database modification(s). Clear all loaded database files anyway?`
        : 'Clear all loaded database files from browser memory?',
      confirmLabel: 'Clear all',
      danger: modCount > 0,
      onConfirm: performClearAllDatabaseFiles
    });
  }

  function updateDbRefStatus() {
    const statesPill = document.getElementById('db-ref-states-pill');
    const systemPill = document.getElementById('db-ref-system-pill');
    if (statesPill) {
      const stCount = Object.keys(gameData.states || {}).length;
      statesPill.classList.toggle('loaded', stCount > 0);
      statesPill.textContent = stCount > 0 ? `States.json: ${stCount} states` : 'States.json: Not loaded';
    }
    if (systemPill) {
      const elemCount = Object.keys(gameData.elements || {}).length;
      const equipCount = Object.keys(gameData.equipTypes || {}).length;
      const varCount = Object.keys(gameData.variables || {}).length;
      const swCount = Object.keys(gameData.switches || {}).length;
      const hasSys = elemCount > 0 || equipCount > 0 || varCount > 0 || swCount > 0;
      systemPill.classList.toggle('loaded', hasSys);
      if (hasSys) {
        const parts = [];
        if (elemCount > 0) parts.push(`${elemCount} elem`);
        if (equipCount > 0) parts.push(`${equipCount} slots`);
        if (varCount > 0) parts.push(`${varCount} vars`);
        if (swCount > 0) parts.push(`${swCount} sw`);
        systemPill.textContent = `System.json: ${parts.join(' · ')}`;
      } else {
        systemPill.textContent = 'System.json: Not loaded';
      }
    }
  }

  function updateDbSlotBadges() {
    const defaultNames = {
      weapons: 'Weapons.json', armors: 'Armors.json', items: 'Items.json', skills: 'Skills.json',
      enemies: 'Enemies.json', classes: 'Classes.json', actors: 'Actors.json'
    };
    Object.keys(defaultNames).forEach(cat => {
      const slotBtn = document.getElementById('slot-btn-' + cat);
      const statusEl = document.getElementById('db-slot-status-' + cat);
      const modEl = document.getElementById('db-slot-mod-' + cat);
      const fileEl = document.getElementById('db-slot-file-' + cat);
      const store = dbStore[cat];
      if (!slotBtn || !statusEl || !modEl) return;

      if (store && store.items && store.items.length > 0) {
        const count = store.items.filter(x => x && x.id).length;
        slotBtn.classList.add('loaded');
        statusEl.innerHTML = `Loaded: <b>${count}</b> entries`;
        statusEl.style.color = 'var(--accent-sage-bright)';
        modEl.textContent = store.modifiedIds.size > 0 ? `${store.modifiedIds.size} edited` : '';
        if (fileEl) fileEl.textContent = store.fileName || defaultNames[cat];
      } else {
        slotBtn.classList.remove('loaded');
        statusEl.textContent = 'Not loaded (click or drop)';
        statusEl.style.color = 'var(--text-secondary)';
        modEl.textContent = '';
        if (fileEl) fileEl.textContent = defaultNames[cat];
      }
    });

    const modBadge = document.getElementById('db-label-modified');
    if (modBadge) {
      const modCount = currentDb.modifiedIds ? currentDb.modifiedIds.size : 0;
      modBadge.style.display = modCount > 0 ? 'inline-block' : 'none';
      modBadge.textContent = `${modCount} MODIFIED`;
    }
    updateDbRefStatus();
    updateDbHeaderButtons();
  }
