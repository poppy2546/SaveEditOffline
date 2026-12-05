  function updateDbCategoryButtons(cat) {
    document.querySelectorAll('.db-cat-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-cat') === cat);
    });
    document.getElementById('db-label-filename').textContent = currentDb.fileName;
    const catTitles = {
      weapons: 'WEAPONS DATABASE',
      armors: 'ARMORS DATABASE',
      items: 'ITEMS DATABASE',
      skills: 'SKILLS DATABASE',
      enemies: 'ENEMIES DATABASE',
      classes: 'CLASSES DATABASE',
      actors: 'ACTORS DATABASE'
    };
    document.getElementById('db-label-type').textContent = catTitles[cat] || 'DATABASE MODDER';
  }

  document.querySelectorAll('.db-cat-btn').forEach(btn => {
    btn.onclick = () => {
      const cat = btn.getAttribute('data-cat');
      syncCurrentDbFromStore(cat);
      updateDbCategoryButtons(cat);
      updateDbSlotBadges();
      renderDbBulkActions();
      renderDbMasterList();
    };
  });

  function renderDbBulkActions() {
    const bulkContainer = document.getElementById('db-bulk-actions');
    if (!bulkContainer) return;
    const validItems = currentDb.items.filter(x => x && x.id);
    if (validItems.length === 0) {
      bulkContainer.innerHTML = '';
      return;
    }

    const cat = currentDb.category;
    let buttonsHtml = `<span style="font-size:0.75rem; color:var(--text-secondary); font-weight:600; text-transform:uppercase; letter-spacing:0.03em;">Batch Actions:</span>`;
    if (cat === 'weapons' || cat === 'armors') {
      buttonsHtml += `
        <button class="btn btn-gold btn-sm" id="btn-bulk-god-all" type="button">${cat==='weapons'?'All ATK/MAT 9999':'All DEF/MDF 9999'}</button>
        <button class="btn btn-secondary btn-sm" id="btn-bulk-free-all" type="button">All Price 0</button>
      `;
    } else if (cat === 'items') {
      buttonsHtml += `
        <button class="btn btn-warn btn-sm" id="btn-bulk-infinite-all" type="button">All Non-Consumable</button>
        <button class="btn btn-secondary btn-sm" id="btn-bulk-free-all" type="button">All Price 0</button>
        <button class="btn btn-secondary btn-sm" id="btn-bulk-zero-weight-all" type="button">All Zero Weight [0W]</button>
      `;
    } else if (cat === 'skills') {
      buttonsHtml += `
        <button class="btn btn-warn btn-sm" id="btn-bulk-free-mp-all" type="button">All 0 MP/TP Cost</button>
      `;
    } else if (cat === 'enemies') {
      buttonsHtml += `
        <button class="btn btn-gold btn-sm" id="btn-bulk-enemy-drops" type="button">All 100% Drop Rate</button>
        <button class="btn btn-secondary btn-sm" id="btn-bulk-enemy-rewards" type="button">All EXP/Gold x5</button>
        <button class="btn btn-secondary btn-sm" id="btn-bulk-enemy-1hp" type="button">All 1 HP (Easy Win)</button>
      `;
    } else if (cat === 'classes') {
      buttonsHtml += `
        <button class="btn btn-gold btn-sm" id="btn-bulk-class-fast-exp" type="button">All Fast EXP Curve</button>
        <button class="btn btn-secondary btn-sm" id="btn-bulk-class-lv1-skills" type="button">All Skills at Lv 1</button>
      `;
    } else if (cat === 'actors') {
      buttonsHtml += `
        <button class="btn btn-gold btn-sm" id="btn-bulk-actor-maxlv" type="button">All Max Level 999</button>
        <button class="btn btn-secondary btn-sm" id="btn-bulk-actor-initlv" type="button">All Initial Level 99</button>
      `;
    }
    buttonsHtml += `
      <button class="btn btn-secret btn-sm" id="btn-secret-db-god" type="button" title="Max stats &amp; 0 cost for all rows">Max Table Preset</button>
      <button class="btn btn-secondary btn-sm" id="btn-bulk-revert-all" type="button" title="Restore all entries in this file to original values">Revert File</button>
      <button class="btn btn-secondary btn-sm" id="btn-bulk-clear-file" type="button" title="Clear this database file">Clear File</button>
    `;
    bulkContainer.innerHTML = buttonsHtml;

    const btnSecretDb = document.getElementById('btn-secret-db-god');
    if (btnSecretDb) {
      btnSecretDb.onclick = () => {
        openConfirmDialog({
          title: 'Apply Max Table Preset?',
          message: `Apply max parameters and zero cost across all ${validItems.length} entries in ${currentDb.fileName}?`,
          confirmLabel: 'Apply preset',
          danger: false,
          onConfirm: () => {
            validItems.forEach(it => {
              if (cat === 'weapons') {
                if (!it.params) it.params = [0,0,0,0,0,0,0,0];
                it.params[2] = 9999; it.params[4] = 9999;
                if (it.price !== undefined) it.price = 0;
              } else if (cat === 'armors') {
                if (!it.params) it.params = [0,0,0,0,0,0,0,0];
                it.params[3] = 9999; it.params[5] = 9999;
                if (it.price !== undefined) it.price = 0;
              } else if (cat === 'items') {
                if (it.consumable !== undefined) it.consumable = false;
                if (it.price !== undefined) it.price = 0;
                zeroItemWeight(it);
              } else if (cat === 'skills') {
                if (it.mpCost !== undefined) it.mpCost = 0;
                if (it.tpCost !== undefined) it.tpCost = 0;
              } else if (cat === 'enemies') {
                if (Array.isArray(it.dropItems)) it.dropItems.forEach(d => { if (d && d.kind > 0) d.denominator = 1; });
                if (typeof it.exp === 'number') it.exp = Math.max(100, it.exp * 10);
                if (typeof it.gold === 'number') it.gold = Math.max(100, it.gold * 10);
              } else if (cat === 'classes') {
                it.expParams = [10, 0, 0, 0];
                if (Array.isArray(it.learnings)) it.learnings.forEach(l => { if (l) l.level = 1; });
              } else if (cat === 'actors') {
                it.maxLevel = 999;
                it.initialLevel = 99;
              }
              currentDb.modifiedIds.add(it.id);
            });
            finishBulkAction('Applied Max Table Preset to all entries.');
          }
        });
      };
    }

    const btnEnemyDrops = document.getElementById('btn-bulk-enemy-drops');
    if (btnEnemyDrops) {
      btnEnemyDrops.onclick = () => {
        validItems.forEach(it => {
          if (Array.isArray(it.dropItems)) {
            it.dropItems.forEach(d => { if (d && d.kind > 0) d.denominator = 1; });
            currentDb.modifiedIds.add(it.id);
          }
        });
        finishBulkAction('Set all enemy drop rates to 100% (1/1).');
      };
    }
    const btnEnemyRewards = document.getElementById('btn-bulk-enemy-rewards');
    if (btnEnemyRewards) {
      btnEnemyRewards.onclick = () => {
        validItems.forEach(it => {
          if (typeof it.exp === 'number') it.exp *= 5;
          if (typeof it.gold === 'number') it.gold *= 5;
          currentDb.modifiedIds.add(it.id);
        });
        finishBulkAction('Multiplied all enemy EXP and Gold rewards by 5x.');
      };
    }
    const btnEnemy1Hp = document.getElementById('btn-bulk-enemy-1hp');
    if (btnEnemy1Hp) {
      btnEnemy1Hp.onclick = () => {
        validItems.forEach(it => {
          if (Array.isArray(it.params) && !Array.isArray(it.params[0])) {
            it.params[0] = 1;
            currentDb.modifiedIds.add(it.id);
          }
        });
        finishBulkAction('Set all enemy Max HP to 1.');
      };
    }
    const btnClassFastExp = document.getElementById('btn-bulk-class-fast-exp');
    if (btnClassFastExp) {
      btnClassFastExp.onclick = () => {
        validItems.forEach(it => {
          it.expParams = [10, 0, 0, 0];
          currentDb.modifiedIds.add(it.id);
        });
        finishBulkAction('Set fast leveling EXP curve on all classes.');
      };
    }
    const btnClassLv1Skills = document.getElementById('btn-bulk-class-lv1-skills');
    if (btnClassLv1Skills) {
      btnClassLv1Skills.onclick = () => {
        validItems.forEach(it => {
          if (Array.isArray(it.learnings)) {
            it.learnings.forEach(l => { if (l) l.level = 1; });
            currentDb.modifiedIds.add(it.id);
          }
        });
        finishBulkAction('Set all class skills to unlock at Level 1.');
      };
    }
    const btnActorMaxLv = document.getElementById('btn-bulk-actor-maxlv');
    if (btnActorMaxLv) {
      btnActorMaxLv.onclick = () => {
        validItems.forEach(it => {
          it.maxLevel = 999;
          currentDb.modifiedIds.add(it.id);
        });
        finishBulkAction('Set Max Level cap to 999 for all actors.');
      };
    }
    const btnActorInitLv = document.getElementById('btn-bulk-actor-initlv');
    if (btnActorInitLv) {
      btnActorInitLv.onclick = () => {
        validItems.forEach(it => {
          it.initialLevel = 99;
          currentDb.modifiedIds.add(it.id);
        });
        finishBulkAction('Set Initial Level to 99 for all actors.');
      };
    }

    const btnBulkFree = document.getElementById('btn-bulk-free-all');
    if (btnBulkFree) {
      btnBulkFree.onclick = () => {
        currentDb.items.filter(x => x && x.id).forEach(it => { if (it.price !== undefined) { it.price = 0; currentDb.modifiedIds.add(it.id); } });
        finishBulkAction('Set price to 0 for all entries.');
      };
    }
    const btnBulkGod = document.getElementById('btn-bulk-god-all');
    if (btnBulkGod) {
      btnBulkGod.onclick = () => {
        currentDb.items.filter(x => x && x.id).forEach(it => {
          if (!it.params) it.params = [0,0,0,0,0,0,0,0];
          if (cat === 'weapons') { it.params[2] = 9999; it.params[4] = 9999; }
          else { it.params[3] = 9999; it.params[5] = 9999; }
          currentDb.modifiedIds.add(it.id);
        });
        finishBulkAction('Set primary combat stats to 9999 for all entries.');
      };
    }
    const btnBulkInf = document.getElementById('btn-bulk-infinite-all');
    if (btnBulkInf) {
      btnBulkInf.onclick = () => {
        currentDb.items.filter(x => x && x.id).forEach(it => {
          if (it.consumable) { it.consumable = false; currentDb.modifiedIds.add(it.id); }
        });
        finishBulkAction('Set all items to non-consumable (infinite use).');
      };
    }
    const btnBulkWeight = document.getElementById('btn-bulk-zero-weight-all');
    if (btnBulkWeight) {
      btnBulkWeight.onclick = () => {
        currentDb.items.filter(x => x && x.id).forEach(it => {
          if (zeroItemWeight(it)) currentDb.modifiedIds.add(it.id);
        });
        finishBulkAction('Set weight tags to 0W across all items.');
      };
    }
    const btnBulkMp = document.getElementById('btn-bulk-free-mp-all');
    if (btnBulkMp) {
      btnBulkMp.onclick = () => {
        currentDb.items.filter(x => x && x.id).forEach(it => {
          it.mpCost = 0;
          it.tpCost = 0;
          currentDb.modifiedIds.add(it.id);
        });
        finishBulkAction('Set MP and TP cost to 0 for all skills.');
      };
    }
    const btnBulkRev = document.getElementById('btn-bulk-revert-all');
    if (btnBulkRev) {
      btnBulkRev.onclick = () => {
        if (!currentDb.origItemsJson) return;
        openConfirmDialog({
          title: 'Revert database file?',
          message: `Restore all entries in ${currentDb.fileName} back to their originally loaded values?`,
          confirmLabel: 'Revert file',
          danger: true,
          onConfirm: () => {
            currentDb.items = JSON.parse(currentDb.origItemsJson);
            currentDb.modifiedIds.clear();
            if (dbStore[cat]) {
              dbStore[cat].items = currentDb.items;
            }
            if (gameData[cat]) {
              syncGameDataFromArray(cat, currentDb.items);
              if (cat === 'skills') refreshLoadedGameDataMeta();
              renderDataFilesStatus();
            }
            if (currentFile && currentFile.parsedRoot) setupVisualEditor();
            updateDbSlotBadges();
            renderDbBulkActions();
            renderDbMasterList();
            showToast('File reset to original.', 'info');
          }
        });
      };
    }
    const btnBulkClear = document.getElementById('btn-bulk-clear-file');
    if (btnBulkClear) {
      btnBulkClear.onclick = () => {
        const modCount = currentDb.modifiedIds ? currentDb.modifiedIds.size : 0;
        openConfirmDialog({
          title: 'Clear database file?',
          message: modCount > 0
            ? `You have ${modCount} unsaved modification(s) in ${currentDb.fileName}. Clear this file anyway?`
            : `Clear ${currentDb.fileName} from browser memory?`,
          confirmLabel: 'Clear file',
          danger: modCount > 0,
          onConfirm: () => clearDatabaseCategory(cat)
        });
      };
    }
  }

  function zeroItemWeight(item) {
    if (!item || typeof item !== 'object') return false;
    let changed = false;
    if (typeof item.description === 'string') {
      if (/weight\s*:\s*\d+/i.test(item.description)) {
        item.description = item.description.replace(/(weight\s*:\s*)\d+(\s*w?)/gi, '$10$2');
        changed = true;
      } else if (!item.description.includes('[0W]')) {
        item.description = (item.description ? item.description + ' ' : '') + '[0W]';
        changed = true;
      }
    }
    if (typeof item.note === 'string') {
      if (/weight\s*:\s*\d+/i.test(item.note)) {
        item.note = item.note.replace(/(weight\s*:\s*)\d+(\s*w?)/gi, '$10$2');
        changed = true;
      } else if (!item.note.includes('<Weight: 0>')) {
        item.note = (item.note ? item.note + '\n' : '') + '<Weight: 0>';
        changed = true;
      }
    } else if (item.note === undefined) {
      item.note = '<Weight: 0>';
      changed = true;
    }
    return changed;
  }

  function finishBulkAction(msg) {
    if (['items', 'weapons', 'armors', 'skills'].includes(currentDb.category)) {
      syncGameDataFromArray(currentDb.category, currentDb.items);
      if (currentDb.category === 'skills') refreshLoadedGameDataMeta();
    }
    if (currentFile && currentFile.parsedRoot) setupVisualEditor();
    updateDbSlotBadges();
    renderDbMasterList();
    const cur = currentDb.items.find(x => x && x.id === currentDb.selectedId);
    if (cur) renderDbDetail(cur);
    showToast(msg, 'success');
  }

  // Render Master List (Left Pane)