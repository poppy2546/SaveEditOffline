  function bindDetailEvents(item) {
    const nameEl = document.getElementById('detail-name');
    if (nameEl) nameEl.onchange = () => {
      item.name = nameEl.value;
      syncDbEntryMeta(currentDb.category, item);
      markModified(item);
      renderDbMasterList(true);
    };
    const descEl = document.getElementById('detail-desc');
    if (descEl) descEl.onchange = () => { item.description = descEl.value; markModified(item); };
    const noteEl = document.getElementById('detail-note');
    if (noteEl) noteEl.onchange = () => {
      item.note = noteEl.value;
      const schemas = (gameData.noteTagSchemas && gameData.noteTagSchemas[currentDb.category]) || [];
      document.querySelectorAll('.db-notetag-input').forEach(inp => {
        const idx = parseInt(inp.getAttribute('data-tag-idx'), 10);
        const schema = schemas[idx];
        if (schema) inp.value = getNoteTagNumber(item.note, schema);
      });
      markModified(item);
      refreshDbDecodedHint(item);
      renderDbMasterList(true);
    };
    const priceEl = document.getElementById('detail-price');
    if (priceEl) priceEl.onchange = () => { item.price = parseInt(priceEl.value) || 0; markModified(item); renderDbMasterList(true); };

    document.querySelectorAll('.db-stat-input').forEach(inp => {
      inp.onchange = () => {
        const idx = parseInt(inp.getAttribute('data-idx'));
        if (!item.params) item.params = [0,0,0,0,0,0,0,0];
        item.params[idx] = parseInt(inp.value) || 0;
        markModified(item);
        refreshDbDecodedHint(item);
        renderDbMasterList(true);
      };
    });

    bindEquipTraitsEvents(item);

    const btnGod = document.getElementById('btn-db-god-weapon');
    if (btnGod) {
      btnGod.onclick = () => {
        if (!item.params) item.params = [0,0,0,0,0,0,0,0];
        if (currentDb.category === 'weapons') {
          item.params[2] = 9999;
          item.params[4] = 9999;
        } else {
          item.params[3] = 9999;
          item.params[0] = 99999;
        }
        markModified(item);
        renderDbMasterList();
        showToast('Parameters set to 9999.', 'success');
      };
    }

    const btnFree = document.getElementById('btn-db-free-price');
    if (btnFree) {
      btnFree.onclick = () => {
        item.price = 0;
        markModified(item);
        renderDbMasterList();
        showToast('Price set to 0 G.', 'success');
      };
    }

    const btnZeroWeight = document.getElementById('btn-db-zero-weight');
    if (btnZeroWeight) {
      btnZeroWeight.onclick = () => {
        zeroItemWeight(item);
        markModified(item);
        renderDbDetail(item);
        showToast('Weight set to 0W.', 'success');
      };
    }

    const chkCons = document.getElementById('item-consumable');
    if (chkCons) chkCons.onchange = () => { item.consumable = chkCons.checked; markModified(item); renderDbMasterList(); };
    const selScope = document.getElementById('item-scope');
    if (selScope) selScope.onchange = () => { item.scope = parseInt(selScope.value); markModified(item); };
    const inpRepeats = document.getElementById('item-repeats');
    if (inpRepeats) inpRepeats.onchange = () => { item.repeats = parseInt(inpRepeats.value) || 1; markModified(item); };
    const inpTpGain = document.getElementById('item-tp-gain');
    if (inpTpGain) inpTpGain.onchange = () => { item.tpGain = parseInt(inpTpGain.value) || 0; markModified(item); };
    const txtFormula = document.getElementById('item-formula');
    if (txtFormula) txtFormula.onchange = () => {
      if (isDangerousFormula(txtFormula.value)) {
        showToast('Blocked unsafe script keyword in damage formula.', 'danger');
        txtFormula.value = (item.damage && item.damage.formula) || '0';
        return;
      }
      if (!item.damage) item.damage = { type: 1, formula: '0' };
      item.damage.formula = txtFormula.value;
      markModified(item);
    };

    const effHpPct = document.getElementById('item-eff-hp-pct');
    const effHpFlat = document.getElementById('item-eff-hp-flat');
    if (effHpPct || effHpFlat) {
      const updateHpEff = () => {
        setEffectValue(item, 11, effHpPct ? effHpPct.value : 0, effHpFlat ? effHpFlat.value : 0);
        markModified(item);
      };
      if (effHpPct) effHpPct.onchange = updateHpEff;
      if (effHpFlat) effHpFlat.onchange = updateHpEff;
    }
    const effMpPct = document.getElementById('item-eff-mp-pct');
    const effMpFlat = document.getElementById('item-eff-mp-flat');
    if (effMpPct || effMpFlat) {
      const updateMpEff = () => {
        setEffectValue(item, 12, effMpPct ? effMpPct.value : 0, effMpFlat ? effMpFlat.value : 0);
        markModified(item);
      };
      if (effMpPct) effMpPct.onchange = updateMpEff;
      if (effMpFlat) effMpFlat.onchange = updateMpEff;
    }
    const effTp = document.getElementById('item-eff-tp');
    if (effTp) {
      effTp.onchange = () => {
        setEffectValue(item, 13, effTp.value, 0);
        markModified(item);
      };
    }

    const btnInf = document.getElementById('btn-db-make-infinite');
    if (btnInf) {
      btnInf.onclick = () => {
        item.consumable = false;
        markModified(item);
        renderDbMasterList();
        showToast('Item set to non-consumable (infinite).', 'success');
      };
    }

    const btnFullHealItem = document.getElementById('btn-db-full-heal-item');
    if (btnFullHealItem) {
      btnFullHealItem.onclick = () => {
        setEffectValue(item, 11, 100, 9999);
        setEffectValue(item, 12, 100, 9999);
        if (!item.scope || item.scope === 0) item.scope = 7;
        markModified(item);
        renderDbDetail(item);
        showToast('Added 100% HP/MP recovery effect.', 'success');
      };
    }

    const btnMaxTpItem = document.getElementById('btn-db-max-tp-item');
    if (btnMaxTpItem) {
      btnMaxTpItem.onclick = () => {
        item.tpGain = 100;
        setEffectValue(item, 13, 100, 0);
        markModified(item);
        renderDbDetail(item);
        showToast('TP/AP gain set to +100.', 'success');
      };
    }

    const mpCost = document.getElementById('skill-mp-cost');
    if (mpCost) mpCost.onchange = () => { item.mpCost = parseInt(mpCost.value) || 0; markModified(item); renderDbMasterList(true); };
    const tpCost = document.getElementById('skill-tp-cost');
    if (tpCost) tpCost.onchange = () => { item.tpCost = parseInt(tpCost.value) || 0; markModified(item); };
    const chkCrit = document.getElementById('skill-critical');
    if (chkCrit) chkCrit.onchange = () => {
      if (!item.damage) item.damage = {};
      item.damage.critical = chkCrit.checked;
      markModified(item);
    };
    const selHit = document.getElementById('skill-hit-type');
    if (selHit) selHit.onchange = () => { item.hitType = parseInt(selHit.value); markModified(item); };
    const skillRepeats = document.getElementById('skill-repeats');
    if (skillRepeats) skillRepeats.onchange = () => { item.repeats = parseInt(skillRepeats.value) || 1; markModified(item); };
    const skillTpGain = document.getElementById('skill-tp-gain');
    if (skillTpGain) skillTpGain.onchange = () => { item.tpGain = parseInt(skillTpGain.value) || 0; markModified(item); };
    const skillFormula = document.getElementById('skill-formula');
    if (skillFormula) skillFormula.onchange = () => {
      if (isDangerousFormula(skillFormula.value)) {
        showToast('Blocked unsafe script keyword in damage formula.', 'danger');
        skillFormula.value = (item.damage && item.damage.formula) || '';
        return;
      }
      if (!item.damage) item.damage = { type: 1 };
      item.damage.formula = skillFormula.value;
      markModified(item);
    };

    const btnFreeMp = document.getElementById('btn-db-free-mp');
    if (btnFreeMp) {
      btnFreeMp.onclick = () => {
        item.mpCost = 0;
        item.tpCost = 0;
        markModified(item);
        renderDbMasterList();
        showToast('Skill cost set to 0 MP / 0 TP.', 'success');
      };
    }

    const btnInsta = document.getElementById('btn-db-instakill');
    if (btnInsta) {
      btnInsta.onclick = () => {
        if (!item.damage) item.damage = { type: 1 };
        item.damage.formula = '99999';
        item.damage.type = 1;
        item.damage.critical = true;
        markModified(item);
        renderDbDetail(item);
        showToast('Damage formula set to 99,999.', 'success');
      };
    }

    const btnRevertItem = document.getElementById('btn-db-revert-item');
    if (btnRevertItem) {
      btnRevertItem.onclick = () => {
        if (!currentDb.origItemsJson) return;
        const origArr = JSON.parse(currentDb.origItemsJson);
        const origItem = origArr.find(x => x && x.id === item.id);
        const idx = currentDb.items.findIndex(x => x && x.id === item.id);
        if (origItem && idx !== -1) {
          const reverted = JSON.parse(JSON.stringify(origItem));
          currentDb.items[idx] = reverted;
          syncDbEntryMeta(currentDb.category, reverted);
          currentDb.modifiedIds.delete(item.id);
          if (currentFile && currentFile.parsedRoot) setupVisualEditor();
          updateDbSlotBadges();
          renderDbMasterList();
          showToast(`Reverted entry #${item.id} to original values.`, 'info');
        }
      };
    }

    const btnDetDl = document.getElementById('btn-detail-download');
    if (btnDetDl) btnDetDl.onclick = downloadDatabaseFile;
    const btnDetSave = document.getElementById('btn-detail-save-disk');
    if (btnDetSave) btnDetSave.onclick = saveDatabaseToDisk;

    const enemyExp = document.getElementById('enemy-exp');
    if (enemyExp) enemyExp.onchange = () => { item.exp = parseInt(enemyExp.value, 10) || 0; markModified(item); renderDbMasterList(true); };
    const enemyGold = document.getElementById('enemy-gold');
    if (enemyGold) enemyGold.onchange = () => { item.gold = parseInt(enemyGold.value, 10) || 0; markModified(item); renderDbMasterList(true); };
    const btnEnemy100Drop = document.getElementById('btn-enemy-100-drop');
    if (btnEnemy100Drop) {
      btnEnemy100Drop.onclick = () => {
        if (Array.isArray(item.dropItems)) item.dropItems.forEach(d => { if (d && d.kind > 0) d.denominator = 1; });
        markModified(item);
        showToast('Enemy drop rate set to 100%.', 'success');
      };
    }
    const btnEnemy1Hp = document.getElementById('btn-enemy-1hp');
    if (btnEnemy1Hp) {
      btnEnemy1Hp.onclick = () => {
        if (Array.isArray(item.params) && !Array.isArray(item.params[0])) item.params[0] = 1;
        markModified(item);
        renderDbDetail(item);
        showToast('Enemy Max HP set to 1.', 'success');
      };
    }

    const classExpBasis = document.getElementById('class-exp-basis');
    if (classExpBasis) {
      classExpBasis.onchange = () => {
        if (!Array.isArray(item.expParams)) item.expParams = [30, 20, 30, 30];
        item.expParams[0] = Math.max(1, parseInt(classExpBasis.value, 10) || 10);
        markModified(item);
      };
    }
    const btnClassFast = document.getElementById('btn-class-fast-exp');
    if (btnClassFast) {
      btnClassFast.onclick = () => {
        item.expParams = [10, 0, 0, 0];
        markModified(item);
        renderDbDetail(item);
        showToast('Fast leveling EXP curve applied.', 'success');
      };
    }
    const btnClassSkills = document.getElementById('btn-class-lv1-skills');
    if (btnClassSkills) {
      btnClassSkills.onclick = () => {
        if (Array.isArray(item.learnings)) item.learnings.forEach(l => { if (l) l.level = 1; });
        markModified(item);
        showToast('All class skills set to unlock at Level 1.', 'success');
      };
    }
    const btnClass2x = document.getElementById('btn-class-2x-curve');
    if (btnClass2x) {
      btnClass2x.onclick = () => {
        if (Array.isArray(item.params) && Array.isArray(item.params[0])) {
          item.params = item.params.map(row => Array.isArray(row) ? row.map(v => Math.min(9999, (Number(v) || 0) * 2)) : row);
        }
        markModified(item);
        showToast('Doubled class stat curve across all levels.', 'success');
      };
    }

    const actorInitLvl = document.getElementById('actor-init-lvl');
    if (actorInitLvl) actorInitLvl.onchange = () => { item.initialLevel = parseInt(actorInitLvl.value, 10) || 1; markModified(item); renderDbMasterList(true); };
    const actorMaxLvl = document.getElementById('actor-max-lvl');
    if (actorMaxLvl) actorMaxLvl.onchange = () => { item.maxLevel = parseInt(actorMaxLvl.value, 10) || 99; markModified(item); renderDbMasterList(true); };
    const actorNick = document.getElementById('actor-nickname');
    if (actorNick) actorNick.onchange = () => { item.nickname = actorNick.value; markModified(item); };
    const btnActorCap999 = document.getElementById('btn-actor-cap-999');
    if (btnActorCap999) {
      btnActorCap999.onclick = () => {
        item.maxLevel = 999;
        markModified(item);
        renderDbMasterList();
        showToast('Max Level cap set to 999.', 'success');
      };
    }
    const btnActorInit99 = document.getElementById('btn-actor-init-99');
    if (btnActorInit99) {
      btnActorInit99.onclick = () => {
        item.initialLevel = 99;
        markModified(item);
        renderDbMasterList();
        showToast('Initial Level set to 99.', 'success');
      };
    }
  }

  async function saveDatabaseToDisk() {
    if (!currentDb.items || currentDb.items.length === 0) {
      showToast('No database loaded to save.', 'warn');
      return;
    }
    const jsonStr = JSON.stringify(currentDb.items, null, 2);
    try {
      if (window.showSaveFilePicker) {
        const handle = await window.showSaveFilePicker({
          suggestedName: currentDb.fileName,
          types: [{ description: 'JSON Database File', accept: { 'application/json': ['.json'] } }]
        });
        const writable = await handle.createWritable();
        await writable.write(jsonStr);
        await writable.close();
        showToast(`Saved ${currentDb.fileName} to disk.`, 'success');
        return;
      }
    } catch(e) {
      if (e.name !== 'AbortError') console.warn(e);
    }
    downloadDatabaseFile();
  }

  function downloadDatabaseFile() {
    if (!currentDb.items || currentDb.items.length === 0) {
      showToast('No database file loaded.', 'warn');
      return;
    }
    const jsonStr = JSON.stringify(currentDb.items, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
    triggerBlobDownload(blob, currentDb.fileName, 'Database.json');
    showToast(`Downloaded ${currentDb.fileName}.`, 'success');
  }

  const btnDbDl = document.getElementById('btn-db-download');
  if (btnDbDl) btnDbDl.onclick = downloadDatabaseFile;

  const btnDbDlAll = document.getElementById('btn-db-download-all');
  if (btnDbDlAll) {
    btnDbDlAll.onclick = () => {
      const cats = Object.keys(dbStore).filter(c => dbStore[c] && dbStore[c].items && dbStore[c].items.length > 0 && dbStore[c].modifiedIds.size > 0);
      const targetCats = cats.length > 0 ? cats : Object.keys(dbStore).filter(c => dbStore[c] && dbStore[c].items && dbStore[c].items.length > 0);
      if (targetCats.length === 0) {
        showToast('No database files loaded to download.', 'warn');
        return;
      }
      targetCats.forEach((c, idx) => {
        const st = dbStore[c];
        const runDownload = () => {
          const blob = new Blob([JSON.stringify(st.items, null, 2)], { type: 'application/json;charset=utf-8' });
          triggerBlobDownload(blob, st.fileName, c + '.json');
        };
        if (idx === 0) runDownload();
        else setTimeout(runDownload, idx * 250);
      });
      showToast(`Downloaded ${targetCats.length} database file(s).`, 'success');
    };
  }

  const openDbJsonPicker = async () => {
    try {
      if (window.showOpenFilePicker) {
        const handles = await window.showOpenFilePicker({
          multiple: true,
          types: [{ description: 'RPG Maker Database JSON', accept: { 'application/json': ['.json'] } }]
        });
        for (let i = 0; i < handles.length; i++) {
          const file = await handles[i].getFile();
          loadDatabaseFile(file, handles[i], i === 0);
        }
        return;
      }
    } catch(e) {
      if (e && e.name === 'AbortError') return;
    }
    if (dbMultiFileInput) dbMultiFileInput.click();
    else fileInput.click();
  };

  document.getElementById('btn-open-db-file').onclick = openDbJsonPicker;

  const btnOpenDbFolder = document.getElementById('btn-open-db-folder');
  if (btnOpenDbFolder) btnOpenDbFolder.onclick = () => pickGameFolder(handleIncomingFiles);

  const btnDbBannerFolder = document.getElementById('btn-db-banner-folder');
  if (btnDbBannerFolder) btnDbBannerFolder.onclick = () => pickGameFolder(handleIncomingFiles);

  const btnDbBannerFiles = document.getElementById('btn-db-banner-files');
  if (btnDbBannerFiles) btnDbBannerFiles.onclick = openDbJsonPicker;

  // -------------------------------------------------------------
  // SAVE EDITOR LOGIC
  // -------------------------------------------------------------