  let isLoadingSaveFile = false;

  function setSaveLoadingState(active) {
    let bar = document.getElementById('save-loading-bar');
    if (!bar && document.body && typeof document.createElement === 'function') {
      bar = document.createElement('div');
      bar.id = 'save-loading-bar';
      bar.setAttribute('aria-hidden', 'true');
      document.body.appendChild(bar);
    }
    if (bar && bar.classList) bar.classList.toggle('active', Boolean(active));
  }

  async function loadSaveFile(file) {
    if (isLoadingSaveFile) {
      showToast('Already loading a save file...', 'info');
      return;
    }
    const maxBytes = (typeof SaveFormats !== 'undefined' && SaveFormats.MAX_FILE_BYTES) ? SaveFormats.MAX_FILE_BYTES : (50 * 1024 * 1024);
    if (file && file.size > maxBytes) {
      const errMsg = 'File exceeds the 50MB safety limit.';
      showSaveErrorBanner(errMsg);
      showToast(errMsg, 'danger');
      return;
    }
    isLoadingSaveFile = true;
    let loadingShown = false;
    const loadingTimer = typeof setTimeout === 'function' ? setTimeout(() => {
      loadingShown = true;
      setSaveLoadingState(true);
    }, 150) : null;
    const finishLoading = () => {
      if (loadingTimer && typeof clearTimeout === 'function') clearTimeout(loadingTimer);
      if (loadingShown) setSaveLoadingState(false);
      isLoadingSaveFile = false;
    };
    const reader = new FileReader();
    reader.onerror = () => finishLoading();
    reader.onload = async () => {
      const rawBytes = new Uint8Array(reader.result);
      try {
        setSaveLoadingState(true);
        loadingShown = true;
        if (typeof requestAnimationFrame === 'function') await yieldNextFrame();
        const libs = getSaveLibs();
        const parsed = await parseSaveDataAsync(rawBytes, file.name);
        if (parsed.format === 'json' && parsed.root) {
          const r = parsed.root;
          const isRubyJson = Array.isArray(r) && r.some(x => x && (x.__ruby_class__ || x['@gold'] !== undefined || x['@data'] !== undefined));
          const isDbArray = Array.isArray(r) && !isRubyJson && r.some(x => x && typeof x === 'object' && typeof x.id === 'number');
          const isSystemJson = !Array.isArray(r) && typeof r === 'object' && (Array.isArray(r.variables) || Array.isArray(r.switches)) && !r.party && !r.actors;
          if (isDbArray || isSystemJson) {
            clearSaveErrorBanner();
            applyDatabaseJson(file.name, r, null, true);
            return;
          }
        }
        const canClonePlainRoot = typeof structuredClone === 'function' && parsed.format !== 'ruby_marshal' && parsed.format !== 'renpy_save';
        const origParsed = canClonePlainRoot
          ? { root: structuredClone(parsed.root) }
          : SaveFormats.parseSaveData(rawBytes, file.name, libs);
        currentFile = {
          name: file.name, size: rawBytes.byteLength, rawBytes: rawBytes,
          format: parsed.format, formatLabel: parsed.formatLabel,
          parsedRoot: parsed.root, originalRoot: origParsed.root,
          engine: parsed.engine, meta: parsed.meta || {}
        };
        clearSaveErrorBanner();
        await reconcileGameProfileForSave(parsed.root, parsed.engine);

        compareBaseline = null;
        varsRenderLimit = 250;
        renpyVarsRenderLimit = 250;
        switchesRenderLimit = 250;
        rawRenderLimit = 100;
        activeCharacterIndex = 1;
        const btnClearCompare = document.getElementById('btn-clear-compare-vars');
        if (btnClearCompare) btnClearCompare.style.display = 'none';
        const diffBanner = document.getElementById('vars-diff-banner');
        if (diffBanner) diffBanner.style.display = 'none';

        if (typeof requestAnimationFrame === 'function') await yieldNextFrame();
        flatEntries = flattenObject(currentFile.parsedRoot).map((item, idx) => ({ ...item, id: idx }));

        labelFilename.textContent = file.name;
        labelFormat.textContent = parsed.formatLabel;
        labelSize.textContent = formatBytes(rawBytes.byteLength);

        switchAppMode('save');
        updateSaveHeaderButtons();
        resetSaveModified();
        setupVisualEditor();
        renderRawTable();
        const studioEl = document.getElementById('studio');
        if (studioEl && typeof studioEl.scrollIntoView === 'function') {
          const reduceMotion = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          studioEl.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        }
        showToast(`Loaded ${file.name}`, 'success');
      } catch(err) {
        const errMsg = `Failed to parse ${file.name}: ${err.message}`;
        showSaveErrorBanner(errMsg);
        showToast(errMsg, 'danger');
      } finally {
        finishLoading();
      }
    };
    reader.readAsArrayBuffer(file);
  }

  async function parseSaveData(rawBytes, fileName) {
    return parseSaveDataAsync(rawBytes, fileName);
  }

  let saveChanges = new Set();
  let currentGodModeHandler = null;
  let saveChangesDrawerOpen = false;

  function renderSaveChangesDrawer() {
    const drawer = document.getElementById('save-changes-drawer');
    if (!drawer) return;
    if (!saveChangesDrawerOpen || saveChanges.size === 0) {
      closeWithTransition(drawer, 125);
      if (saveChanges.size === 0) saveChangesDrawerOpen = false;
      return;
    }
    showWithTransition(drawer, 'flex');
    const items = Array.from(saveChanges).map(c => `<span class="meta-pill" style="color:var(--accent-sage-bright); border-color:var(--accent-sage);">${escapeHtml(c)}</span>`).join('');
    drawer.innerHTML = `<span style="font-size:0.78rem; font-weight:600; color:var(--text-secondary); text-transform:uppercase; margin-right:4px;">Modified:</span>${items}<button type="button" class="btn btn-warn btn-sm" id="btn-drawer-revert-all" style="margin-left:auto;">Revert All</button>`;
    const drawerRevBtn = document.getElementById('btn-drawer-revert-all');
    if (drawerRevBtn) drawerRevBtn.onclick = revertAllSaveChanges;
  }

  function updateSaveChangesBadge() {
    const badge = document.getElementById('label-changes');
    if (badge) {
      const count = saveChanges.size;
      badge.textContent = count === 0 ? '0 CHANGES' : (count === 1 ? '1 change' : count + ' changes');
      badge.classList.toggle('has-changes', count > 0);
      badge.setAttribute('aria-expanded', String(Boolean(saveChangesDrawerOpen && count > 0)));
    }
    const dlBtn = document.getElementById('btn-review-download');
    if (dlBtn) dlBtn.classList.toggle('has-unsaved', saveChanges.size > 0);
    renderSaveChangesDrawer();
  }

  if (labelChanges) {
    const toggleDrawer = () => {
      if (saveChanges.size === 0) {
        saveChangesDrawerOpen = false;
        renderSaveChangesDrawer();
        showToast('No unsaved save modifications yet.', 'info');
        return;
      }
      saveChangesDrawerOpen = !saveChangesDrawerOpen;
      renderSaveChangesDrawer();
    };
    labelChanges.onclick = toggleDrawer;
    labelChanges.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleDrawer();
      }
    };
  }

  function markSaveModified(field) {
    if (field) saveChanges.add(field);
    updateSaveChangesBadge();
  }

  function resetSaveModified() {
    saveChanges.clear();
    saveChangesDrawerOpen = false;
    updateSaveChangesBadge();
  }

  function renderDataFilesStatus() {
    const list = document.getElementById('datafiles-status-list');
    if (!list) return;
    const cats = [
      { key: 'items', label: 'Items.json' },
      { key: 'weapons', label: 'Weapons.json' },
      { key: 'armors', label: 'Armors.json' },
      { key: 'skills', label: 'Skills.json' },
      { key: 'states', label: 'States.json' },
      { key: 'elements', label: 'Elements (System.json)' },
      { key: 'variables', label: 'Variables (System.json)' },
      { key: 'switches', label: 'Switches (System.json)' },
      { key: 'aiTrans', label: 'Translation Map (MTool .json)' },
      { key: 'iconSet', label: 'IconSet.png (Icons)' }
    ];
    list.innerHTML = cats.map(({ key, label }) => {
      const isIconSet = key === 'iconSet';
      const count = isIconSet ? (gameData.iconSetUrl ? 1 : 0) : Object.keys(gameData[key] || {}).length;
      const statusText = isIconSet ? 'Loaded' : `${count} names`;
      const statusHtml = count > 0
        ? `<span style="color:var(--accent-sage-bright); font-family:var(--font-mono); font-size:0.78rem;">${statusText}</span>`
        : `<span style="color:var(--text-secondary); font-size:0.78rem;">Not loaded</span>`;
      const clearBtn = count > 0
        ? `<button type="button" class="btn btn-secondary btn-sm btn-clear-ref" data-ref="${key}" style="padding:3px 8px; font-size:0.78rem;">Clear</button>`
        : '';
      return `
        <div style="background:var(--bg-header); border:1px solid var(--border-color); border-radius:var(--radius-sm); padding:10px 12px; display:flex; align-items:center; justify-content:space-between; gap:8px;">
          <div>
            <div style="font-size:0.82rem; font-weight:600; color:var(--text-primary);">${escapeHtml(label)}</div>
            <div>${statusHtml}</div>
          </div>
          ${clearBtn}
        </div>
      `;
    }).join('');
    list.querySelectorAll('.btn-clear-ref').forEach(btn => {
      btn.onclick = () => {
        const key = btn.getAttribute('data-ref');
        if (!key) return;
        if (key === 'iconSet') {
          applyIconSetUrl('');
          scheduleSaveGameDataCache();
          renderDataFilesStatus();
          if (currentFile && currentFile.parsedRoot) setupVisualEditor();
          showToast('Cleared IconSet.png icons.', 'info');
          return;
        }
        if (!gameData[key]) return;
        gameData[key] = {};
        if (key === 'items') gameData.itemTypes = {};
        if (key === 'elements') {
          gameData.equipTypes = {};
          gameData.skillTypes = {};
          gameData.weaponTypes = {};
          gameData.armorTypes = {};
        }
        if (gameData.meta && gameData.meta[key]) gameData.meta[key] = {};
        if (gameData.rawArrays && key in gameData.rawArrays) gameData.rawArrays[key] = null;
        if (key === 'aiTrans' || key === 'states' || key === 'elements' || key === 'skills') {
          refreshLoadedGameDataMeta();
        }
        scheduleSaveGameDataCache();
        renderDataFilesStatus();
        updateDbRefStatus();
        if (currentFile && currentFile.parsedRoot) setupVisualEditor();
        showToast(`Cleared ${key} reference names.`, 'info');
      };
    });
  }

  function applyEngineUiVisibility(engine) {
    const isRenpy = engine === 'renpy';
    const isWolf = engine === 'wolf';
    const rpgOnlyTabs = ['tab-inventory', 'tab-weapons', 'tab-armors', 'tab-switches', 'tab-datafiles'];
    if (typeof document.querySelectorAll === 'function') {
      document.querySelectorAll('#main-nav-tabs .tab-btn').forEach(btn => {
        const tab = btn.getAttribute('data-tab');
        if (isWolf && tab === 'tab-variables') btn.style.display = 'none';
        else if ((isRenpy || isWolf) && rpgOnlyTabs.includes(tab)) btn.style.display = 'none';
        else btn.style.display = '';
        if (!isRenpy && tab === 'tab-weapons') btn.innerHTML = 'Weapons <span class="tab-badge" id="badge-weapon-count">0</span>';
      });
    }

    const quickBar = typeof document.querySelector === 'function' ? document.querySelector('.quick-actions-bar') : null;
    if (quickBar) quickBar.style.display = isWolf ? 'none' : '';
    const goldBar = typeof document.querySelector === 'function' ? document.querySelector('.gold-bar') : null;
    if (goldBar && !isRenpy && !isWolf) goldBar.style.display = '';

    const godBtn = document.getElementById('btn-secret-godmode');
    if (godBtn) {
      godBtn.style.display = isWolf ? 'none' : '';
      if (!isRenpy) godBtn.textContent = 'Max All Party & Inventory';
    }

    ['btn-char-cure-states', 'btn-char-full-heal', 'btn-char-max-stats'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = (isRenpy || isWolf) ? 'none' : '';
    });
    const renpyAffBtn = document.getElementById('btn-renpy-max-affection');
    if (renpyAffBtn) renpyAffBtn.style.display = isRenpy ? '' : 'none';
  }

  function setupVisualEditor() {
    const root = currentFile.parsedRoot;
    if (!root) return;
    applyEngineUiVisibility(currentFile.engine);

    if (currentFile.format === 'es3_encrypted') {
      renderEs3LockedTab();
      return;
    }
    if (currentFile.engine === 'wolf') {
      renderWolfRpgTab();
      return;
    }
    if (currentFile.engine === 'renpy') {
      renderRenpyEditor();
      return;
    }

    renderDataFilesStatus();
    const adapt = getGameAdapters(root, currentFile.engine);

    let goldParty = adapt.party;
    let goldKey = null;
    if (goldParty) {
      if (goldParty['@gold'] !== undefined) goldKey = '@gold';
      else if (goldParty._gold !== undefined) goldKey = '_gold';
      else if (goldParty.gold !== undefined) goldKey = 'gold';
      else {
        goldKey = (currentFile.engine === 'ruby') ? '@gold' : '_gold';
        goldParty[goldKey] = 0;
      }
    }
    let goldVal = (goldParty && goldKey) ? goldParty[goldKey] : 0;
    let origGoldVal = goldVal;
    if (currentFile.originalRoot) {
      const origAdapt = getGameAdapters(currentFile.originalRoot, currentFile.engine);
      if (origAdapt && origAdapt.party && goldKey && origAdapt.party[goldKey] !== undefined) {
        origGoldVal = origAdapt.party[goldKey];
      }
    }
    originalGold = origGoldVal;

    const goldInput = document.getElementById('quick-gold-input');
    goldInput.value = goldVal;
    const revBtn = document.getElementById('gold-revert-btn');
    if (revBtn) revBtn.classList.toggle('show', goldVal !== originalGold);

    function applyGold(newVal, syncInput = true) {
      const cleaned = String(newVal).replace(/[^0-9-]/g, '');
      const num = Math.max(0, parseInt(cleaned, 10) || 0);
      if (goldParty && goldKey) {
        goldParty[goldKey] = num;
      }
      if (syncInput) {
        goldInput.value = num;
      }
      if (revBtn) revBtn.classList.toggle('show', num !== originalGold);
      if (num === originalGold) {
        saveChanges.delete('Gold');
        updateSaveChangesBadge();
      } else {
        markSaveModified('Gold');
      }
    }

    goldInput.oninput = () => applyGold(goldInput.value, false);
    goldInput.onchange = () => applyGold(goldInput.value, true);
    document.getElementById('btn-gold-add-10k').onclick = () => {
      applyGold((parseInt(goldInput.value, 10) || 0) + 10000, true);
      showToast('+10,000 Gold added.', 'success');
    };
    document.getElementById('btn-gold-add-100k').onclick = () => {
      applyGold((parseInt(goldInput.value, 10) || 0) + 100000, true);
      showToast('+100,000 Gold added.', 'success');
    };
    document.getElementById('btn-gold-max').onclick = () => {
      const prevGold = (goldParty && goldKey) ? Number(goldParty[goldKey]) || 0 : (parseInt(goldInput.value, 10) || 0);
      const hadGoldMod = saveChanges.has('Gold');
      applyGold(9999999, true);
      showToast('Gold set to 9,999,999.', 'success', () => {
        applyGold(prevGold, true);
        if (!hadGoldMod && prevGold === originalGold) {
          saveChanges.delete('Gold');
          updateSaveChangesBadge();
        }
      });
    };
    if (revBtn) {
      revBtn.onclick = () => {
        applyGold(originalGold, true);
        showToast('Gold reverted to ' + originalGold, 'info');
      };
    }

    function triggerSuperGodMode() {
      applyGold(9999999, true);

      const actorsObj = adapt.actors;
      const actorsData = getJsonExArray(actorsObj ? (actorsObj._data || actorsObj['@data'] || actorsObj) : []);
      actorsData.forEach(actor => {
        if (!actor) return;
        if (actor._level !== undefined) actor._level = 99;
        if (actor['@level'] !== undefined) actor['@level'] = 99;
        if (getActorExp(actor) < 999999) setActorExp(actor, 9999999);
        if (actor._hp !== undefined) actor._hp = 9999;
        if (actor['@hp'] !== undefined) actor['@hp'] = 9999;
        if (actor._mp !== undefined) actor._mp = 9999;
        if (actor['@mp'] !== undefined) actor['@mp'] = 9999;
        if (actor['@sp'] !== undefined) actor['@sp'] = 9999;
        const paramPlus = actor._paramPlus || actor['@param_plus'];
        if (paramPlus) {
          const p = getJsonExArray(paramPlus);
          for (let i = 0; i < 8; i++) p[i] = 9999;
        }
        ['@maxhp_plus', '@maxsp_plus', '@str_plus', '@dex_plus', '@agi_plus', '@int_plus'].forEach(k => {
          if (actor[k] !== undefined) actor[k] = 9999;
        });
      });

      if (adapt.party) {
        const items = ensurePartyBag(adapt.party, 'items');
        const weapons = ensurePartyBag(adapt.party, 'weapons');
        const armors = ensurePartyBag(adapt.party, 'armors');
        if (!Array.isArray(items)) {
          Object.keys(items).forEach(k => {
            const meta = gameData.meta && gameData.meta.items ? gameData.meta.items[k] : null;
            if (gameData.itemTypes && gameData.itemTypes[k] === 2) return;
            if (meta && meta.isDummy) return;
            if (typeof items[k] === 'number' && items[k] > 0) items[k] = (meta && meta.maxItem) ? meta.maxItem : 99;
          });
        }
        if (!Array.isArray(weapons)) {
          Object.keys(weapons).forEach(k => { if (typeof weapons[k] === 'number' && weapons[k] > 0) weapons[k] = 99; });
        }
        if (!Array.isArray(armors)) {
          Object.keys(armors).forEach(k => { if (typeof armors[k] === 'number' && armors[k] > 0) armors[k] = 99; });
        }
      }

      setupVisualEditor();
      markSaveModified('MAX ALL');
      showToast('Maxed party & items (9.9M G, 9999 stats, 99x).', 'success');
    }

    const btnSecretGod = document.getElementById('btn-secret-godmode');
    const confirmGodMode = () => {
      openConfirmDialog({
        title: 'Max All Party & Inventory?',
        message: 'Sets Gold to 9,999,999, all party members to Lv 99 with 9999 stats, and owned regular items, weapons, and armors to 99x.',
        confirmLabel: 'Apply Max Preset',
        danger: false,
        onConfirm: triggerSuperGodMode
      });
    };
    if (btnSecretGod) {
      btnSecretGod.onclick = confirmGodMode;
    }
    currentGodModeHandler = confirmGodMode;

    document.getElementById('inventory-search').oninput = debounceInput(() => renderInventoryTab(adapt.party), 250);
    document.getElementById('inventory-owned-only').onchange = () => renderInventoryTab(adapt.party);
    document.getElementById('weapons-search').oninput = debounceInput(() => renderWeaponsTab(adapt.party), 250);
    const wOwned = document.getElementById('weapons-owned-only');
    if (wOwned) wOwned.onchange = () => renderWeaponsTab(adapt.party);
    document.getElementById('armors-search').oninput = debounceInput(() => renderArmorsTab(adapt.party), 250);
    const aOwned = document.getElementById('armors-owned-only');
    if (aOwned) aOwned.onchange = () => renderArmorsTab(adapt.party);
    document.getElementById('variables-search').oninput = debounceInput(() => renderVariablesTab(adapt.variables), 250);
    document.getElementById('vars-nonzero-only').onchange = () => renderVariablesTab(adapt.variables);
    const varsCompareMode = document.getElementById('vars-compare-mode');
    if (varsCompareMode) varsCompareMode.onchange = () => { if (compareBaseline) renderVariablesTab(adapt.variables); };
    const swSearch = document.getElementById('switches-search');
    if (swSearch) swSearch.oninput = debounceInput(() => renderSwitchesTab(adapt.switches), 250);
    const swFilter = document.getElementById('switches-filter');
    if (swFilter) swFilter.onchange = () => renderSwitchesTab(adapt.switches);

    const btnCompare = document.getElementById('btn-compare-save-vars');
    const compareInput = document.getElementById('compare-save-input');
    const btnClearCompare = document.getElementById('btn-clear-compare-vars');
    if (btnCompare && compareInput) {
      btnCompare.onclick = () => compareInput.click();
      compareInput.onchange = (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        if (f.size > 50 * 1024 * 1024) {
          showToast('Comparison file exceeds the 50MB safety limit.', 'danger');
          compareInput.value = '';
          return;
        }
        const r = new FileReader();
        r.onload = async () => {
          try {
            const p = await parseSaveData(new Uint8Array(r.result), f.name);
            const ad = getGameAdapters(p.root, p.engine);
            const baseVars = getJsonExArray(ad.variables ? (ad.variables['@data'] || ad.variables._data || ad.variables) : []);
            const baseSwitches = getJsonExArray(ad.switches ? (ad.switches['@data'] || ad.switches._data || ad.switches) : []);
            const currentVars = getJsonExArray(adapt.variables ? (adapt.variables['@data'] || adapt.variables._data || adapt.variables) : []);
            const mode = (varsCompareMode && varsCompareMode.value) || 'changed';
            const res = applyComparisonBaseline(f.name, baseVars, baseSwitches, currentVars, mode);
            if (btnClearCompare) btnClearCompare.style.display = 'inline-block';
            renderVariablesTab(adapt.variables);
            renderSwitchesTab(adapt.switches);
            showToast(`Compared against ${f.name} (Round ${res.round})`, 'success');
          } catch (err) {
            showToast('Could not parse comparison save: ' + err.message, 'danger');
          }
        };
        r.readAsArrayBuffer(f);
        compareInput.value = '';
      };
    }
    if (btnClearCompare) {
      btnClearCompare.onclick = () => {
        compareBaseline = null;
        btnClearCompare.style.display = 'none';
        renderVariablesTab(adapt.variables);
        renderSwitchesTab(adapt.switches);
        showToast('Cleared save comparison filter.', 'info');
      };
    }

    renderSystemQolBar(adapt.system, adapt.player);
    renderCharactersTab(adapt.actors);
    renderInventoryTab(adapt.party);
    renderWeaponsTab(adapt.party);
    renderArmorsTab(adapt.party);
    renderVariablesTab(adapt.variables);
    renderSwitchesTab(adapt.switches);
  }

  function applyComparisonBaseline(fileName, baseVars, baseSwitches, currentVarsArr, mode) {
    const activeMode = mode || 'changed';
    let matchedIds = null;
    let round = 1;
    if (compareBaseline) {
      const prevMax = Math.max(currentVarsArr.length, compareBaseline.vars.length);
      const prevSet = compareBaseline.matchedIds instanceof Set ? compareBaseline.matchedIds : null;
      const prevMode = compareBaseline.mode || activeMode;
      const nextSet = new Set();
      const maxLen = Math.max(prevMax, baseVars.length);
      for (let id = 1; id < maxLen; id++) {
        if (prevSet && !prevSet.has(id)) continue;
        if (!prevSet && !matchesVariableCompareMode(currentVarsArr[id], compareBaseline.vars[id], prevMode)) continue;
        if (matchesVariableCompareMode(currentVarsArr[id], baseVars[id], activeMode)) {
          nextSet.add(id);
        }
      }
      matchedIds = nextSet;
      round = (compareBaseline.round || 1) + 1;
    }
    compareBaseline = {
      fileName,
      vars: baseVars,
      switches: baseSwitches,
      matchedIds,
      mode: activeMode,
      round
    };
    return compareBaseline;
  }

  function renderWolfRpgTab() {
    const charDropdown = document.getElementById('char-dropdown');
    const safeWolfName = escapeHtml(currentFile.name || 'SaveData.sav');
    const wolfMode = currentFile.meta && currentFile.meta.wolfMode !== undefined
      ? 'Mode 0x' + Number(currentFile.meta.wolfMode).toString(16).toUpperCase().padStart(2, '0')
      : 'Protected';
    charDropdown.innerHTML = '<option>WOLF RPG Editor: ' + safeWolfName + '</option>';
    document.getElementById('badge-char-count').textContent = 'WOLF';
    document.getElementById('badge-item-count').textContent = '0';
    document.getElementById('badge-weapon-count').textContent = '0';
    document.getElementById('badge-armor-count').textContent = '0';
    document.getElementById('badge-var-count').textContent = '0';
    document.getElementById('badge-switch-count').textContent = '0';
    const goldInput = document.getElementById('quick-gold-input');
    if (goldInput) goldInput.value = 0;
    ['qol-system-bar', 'char-skills-panel', 'inventory-cards-container', 'weapons-cards-container', 'armors-cards-container', 'variables-cards-container', 'switches-cards-container'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = '';
    });

    const container = document.getElementById('char-stats-container');
    container.innerHTML = `
      <div style="grid-column: 1 / -1; background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-lg); padding: 24px; display: flex; flex-direction: column; gap: 16px;">
        <div>
          <h3 style="color:var(--accent-sand); margin:0 0 4px 0;">WOLF RPG Editor Save Detected (Read-Only)</h3>
          <div style="color:var(--text-secondary); font-size:0.84rem;">File: <b>${safeWolfName}</b> (${formatBytes(currentFile.size)}) | Engine: WOLF RPG Pro/Protected (v3.31+, ${escapeHtml(wolfMode)})</div>
        </div>

        <div style="background:var(--accent-amber-bg); border-left: 3px solid var(--accent-amber); padding: 14px 18px; border-radius: var(--radius-sm); font-size: 0.86rem; line-height: 1.5; color: var(--text-primary);">
          <b>Important Notice:</b><br>
          WOLF RPG Editor Pro uses proprietary 128-byte block encryption with strict binary checksums. Direct file modification without the game's internal key will corrupt the save file.
        </div>

        <div style="background:var(--bg-header); border: 1px solid var(--border-color); padding: 18px; border-radius: var(--radius-md);">
          <h4 style="color:var(--accent-sand); margin:0 0 10px 0;">Recommended Memory Editing Procedure:</h4>
          <ol style="margin:0; padding-left:20px; color:var(--text-primary); font-size:0.86rem; display:flex; flex-direction:column; gap:6px;">
            <li>Launch <b>GamePro.exe</b> normally.</li>
            <li>Attach <b>Cheat Engine</b> to the <code>GamePro.exe</code> process.</li>
            <li>Set Value Type to <b>4 Bytes</b>, enter your current Gold or HP value, and click <i>First Scan</i>.</li>
            <li>Change the value in-game (spend gold or take damage), enter the updated number, and click <i>Next Scan</i>.</li>
            <li>Modify the matched address to <b>999,999</b> and save inside the game normally.</li>
          </ol>
        </div>
      </div>
    `;
  }
