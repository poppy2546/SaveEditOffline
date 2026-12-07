  function populateEntityPicker(selectEl, dictObj, typeMap = null, metaMap = null) {
    if (!selectEl) return;
    const ids = Object.keys(dictObj || {}).filter(id => !isDummyDbName(dictObj[id]));
    if (ids.length === 0) {
      selectEl.style.display = 'none';
      return;
    }
    selectEl.style.display = 'inline-block';
    selectEl.innerHTML = '<option value="">Select from DB...</option>' + ids.map(id => {
      const tag = (typeMap && typeMap[id] === 2) ? ' [Key]' : '';
      return `<option value="${escapeHtml(id)}">#${escapeHtml(id)} ${escapeHtml(dictObj[id])}${tag}</option>`;
    }).join('');
  }

  function appendBagStringCard(container, bagObj, id, rawText, modLabelPrefix) {
    const label = String(rawText || '').trim() || `Entry #${id}`;
    const card = document.createElement('div');
    card.className = 'item-card';
    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span style="font-weight:600; font-size:0.86rem; color:var(--text-primary);" title="${escapeHtml(label)}">${escapeHtml(label)}</span>
        <span style="font-size:0.78rem; color:var(--text-secondary); font-family:var(--font-mono);">#${escapeHtml(id)}</span>
      </div>
      <div style="display:flex; align-items:center; gap:4px;">
        <input type="text" class="stat-input" value="${escapeHtml(rawText)}" aria-label="${escapeHtml(label)}" style="padding:4px 8px;">
      </div>
    `;
    const input = card.querySelector('input');
    input.onchange = () => {
      bagObj[id] = input.value;
      markSaveModified(modLabelPrefix + id);
    };
    container.appendChild(card);
  }

  function appendBagEntityCard(container, bagObj, id, count, name, meta, modLabelPrefix) {
    const maxCap = (meta && meta.maxItem) ? meta.maxItem : 99;
    const numCount = Number(count);
    const safeCount = Number.isFinite(numCount) ? numCount : 0;
    const iconHtml = (meta && meta.iconIndex) ? getIconHtml(meta.iconIndex, 24) : '';
    const titleText = (meta && meta.cleanDesc) ? `${name} — ${meta.cleanDesc}` : name;
    const card = document.createElement('div');
    card.className = 'item-card';
    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
        <span style="display:inline-flex; align-items:center; gap:6px; min-width:0; font-weight:600; font-size:0.86rem; color:var(--text-primary);" title="${escapeHtml(titleText)}">${iconHtml}<span style="overflow:hidden; text-overflow:ellipsis;">${escapeHtml(name)}</span></span>
        <span style="font-size:0.78rem; color:var(--text-secondary); font-family:var(--font-mono); flex:0 0 auto;">#${escapeHtml(id)}</span>
      </div>
      <div style="display:flex; align-items:center; gap:4px;">
        <button class="btn btn-secondary btn-sm btn-sub" type="button">-</button>
        <input type="number" class="stat-input" value="${escapeHtml(safeCount)}" style="text-align:center; padding:4px;">
        <button class="btn btn-secondary btn-sm btn-add" type="button">+</button>
        <button class="btn btn-secondary btn-sm btn-99" type="button">${maxCap}</button>
      </div>
    `;
    const input = card.querySelector('input');
    const commit = (v) => {
      const clamped = Math.max(0, v);
      bagObj[id] = clamped;
      input.value = clamped;
      markSaveModified(modLabelPrefix + id);
    };
    input.onchange = () => commit(parseInt(input.value, 10) || 0);
    card.querySelector('.btn-sub').onclick = () => commit(Math.max(0, (parseInt(input.value, 10) || 0) - 1));
    card.querySelector('.btn-add').onclick = () => commit((parseInt(input.value, 10) || 0) + 1);
    card.querySelector('.btn-99').onclick = () => commit(maxCap);
    container.appendChild(card);
  }

  function renderBagTab(partyObj, cfg) {
    const container = document.getElementById(cfg.containerId);
    container.innerHTML = '';
    if (!partyObj) {
      document.getElementById(cfg.badgeId).textContent = '0';
      return;
    }
    const bagObj = getPartyBag(partyObj, cfg.bagKey);
    const ids = Object.keys(bagObj).filter(k => !k.startsWith('@'));
    document.getElementById(cfg.badgeId).textContent = ids.length;

    const dict = gameData[cfg.bagKey] || {};
    const metaMap = gameData.meta ? gameData.meta[cfg.bagKey] : null;
    const picker = document.getElementById(cfg.pickerId);
    populateEntityPicker(picker, dict, cfg.isItem ? gameData.itemTypes : null, metaMap);

    const isNumericBagVal = (v) => typeof v === 'number' || (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)));

    const btnSet99 = document.getElementById(cfg.btnSet99Id);
    if (btnSet99) {
      btnSet99.onclick = () => {
        const targetBag = ids.length > 0 ? ensurePartyBag(partyObj, cfg.bagKey) : bagObj;
        let count = 0;
        ids.forEach(id => {
          const curVal = targetBag[id];
          if (!isNumericBagVal(curVal)) return;
          const meta = metaMap ? metaMap[id] : null;
          if (cfg.isItem && gameData.itemTypes && gameData.itemTypes[id] === 2) return;
          if (cfg.isItem && meta && meta.isDummy) return;
          if (Number(curVal) > 0) {
            targetBag[id] = (meta && meta.maxItem) ? meta.maxItem : 99;
            count++;
          }
        });
        renderBagTab(partyObj, cfg);
        markSaveModified(cfg.labelPlural + ' 99');
        showToast('Set ' + count + ' owned ' + cfg.labelLower + ' to ' + (cfg.isItem ? 'max safe amount.' : '99.'), 'success');
      };
    }

    const btnUnlock = document.getElementById(cfg.btnUnlockId);
    if (btnUnlock) {
      btnUnlock.onclick = () => {
        const targetBag = ensurePartyBag(partyObj, cfg.bagKey);
        if (Array.isArray(targetBag)) {
          showToast('Cannot unlock numeric IDs on an array-based ' + cfg.labelLower + ' list.', 'warn');
          return;
        }
        const dbIds = Object.keys(dict);
        if (dbIds.length === 0) {
          showToast('Drop ' + cfg.fileLabel + ' first to unlock all database ' + cfg.labelLower + '.', 'warn');
          return;
        }
        let added = 0;
        let skippedKey = 0;
        let skippedDummy = 0;
        dbIds.forEach(id => {
          const meta = metaMap ? metaMap[id] : null;
          if (isDummyDbName(dict[id]) || (cfg.isItem && meta && meta.isDummy)) {
            skippedDummy++;
            return;
          }
          if (cfg.isItem && gameData.itemTypes && gameData.itemTypes[id] === 2) {
            skippedKey++;
            return;
          }
          targetBag[id] = (meta && meta.maxItem) ? meta.maxItem : 99;
          added++;
        });
        renderBagTab(partyObj, cfg);
        markSaveModified('Unlock ' + cfg.labelPlural);
        const msg = cfg.isItem
          ? `Unlocked ${added} regular items (skipped ${skippedKey} Key Items, ${skippedDummy} Dummies).`
          : `Unlocked ${added} ${cfg.labelLower} (x99).`;
        showToast(msg, 'success');
      };
    }

    document.getElementById(cfg.btnAddId).onclick = () => {
      const targetBag = ensurePartyBag(partyObj, cfg.bagKey);
      if (Array.isArray(targetBag)) {
        showToast('Numeric ID add is not supported on array-based ' + cfg.labelLower + ' lists (edit entries directly below).', 'warn');
        return;
      }
      const idInput = document.getElementById(cfg.addInputId);
      const qtyInput = cfg.addQtyId ? document.getElementById(cfg.addQtyId) : null;
      const picked = picker && picker.value ? picker.value : null;
      const rawId = picked || (idInput ? idInput.value : '');
      const id = parseInt(rawId, 10);
      if (!id || id <= 0) {
        showToast('Select an entry or enter a valid ID first.', 'warn');
        return;
      }
      const val = qtyInput ? Math.max(1, parseInt(qtyInput.value, 10) || 99) : ((targetBag[id] || 0) + 1);
      targetBag[id] = val;
      if (picker) picker.value = '';
      if (idInput) idInput.value = '';
      renderBagTab(partyObj, cfg);
      markSaveModified('Add ' + cfg.labelSingular + ' #' + id);
      showToast('Added ' + cfg.labelSingular + ' #' + id + (qtyInput ? ' (x' + val + ').' : '.'), 'success');
    };

    if (Object.keys(dict).length === 0 && isRpgMakerSaveEngine()) {
      const promptWrap = document.createElement('div');
      promptWrap.style.gridColumn = '1 / -1';
      promptWrap.innerHTML = buildMissingDbBannerHtml(cfg.fileLabel, 'to see names, icons & effects.');
      container.appendChild(promptWrap);
      bindMissingDbPromptEvents(promptWrap);
    }

    const q = (document.getElementById(cfg.searchId).value || '').trim().toLowerCase();
    const ownedEl = document.getElementById(cfg.ownedOnlyId);
    const ownedOnly = ownedEl ? ownedEl.checked : false;
    const bagLimitKey = cfg.bagKey;
    if (!renderBagTab.limits) renderBagTab.limits = {};
    if (renderBagTab.lastQuery && renderBagTab.lastQuery[bagLimitKey] !== `${q}|${ownedOnly}`) {
      renderBagTab.limits[bagLimitKey] = 250;
    }
    if (!renderBagTab.lastQuery) renderBagTab.lastQuery = {};
    renderBagTab.lastQuery[bagLimitKey] = `${q}|${ownedOnly}`;
    const limit = renderBagTab.limits[bagLimitKey] || 250;

    let matchedBagCount = 0;
    let renderedBagCount = 0;
    const batch = createBatchContainer(container);
    ids.forEach(id => {
      const count = bagObj[id];
      if (!isNumericBagVal(count)) {
        if (typeof count === 'string') {
          const displayName = count.trim() || `${cfg.labelSingular} #${id}`;
          if (q && !id.includes(q) && !displayName.toLowerCase().includes(q)) return;
          matchedBagCount++;
          if (renderedBagCount < limit) {
            renderedBagCount++;
            appendBagStringCard(batch.node, bagObj, id, count, cfg.labelSingular + ' #');
          }
        }
        return;
      }
      const numCount = Number(count);
      if (ownedOnly && numCount <= 0) return;
      const name = dict[id] || `${cfg.labelSingular} #${id}`;
      const meta = metaMap ? metaMap[id] : null;
      if (q && !id.includes(q) && !name.toLowerCase().includes(q) && !(meta && meta.searchBlob.includes(q))) return;
      matchedBagCount++;
      if (renderedBagCount < limit) {
        renderedBagCount++;
        appendBagEntityCard(batch.node, bagObj, id, numCount, name, meta, cfg.labelSingular + ' #');
      }
    });
    batch.flush();
    if (matchedBagCount > renderedBagCount) {
      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'btn btn-secondary btn-sm';
      moreBtn.style.gridColumn = '1 / -1';
      moreBtn.textContent = `Show More ${cfg.labelPlural} (${renderedBagCount} / ${matchedBagCount})`;
      moreBtn.onclick = () => {
        renderBagTab.limits[bagLimitKey] = limit + 250;
        renderBagTab(partyObj, cfg);
      };
      container.appendChild(moreBtn);
    }
    if (matchedBagCount === 0) {
      appendEmptyState(
        container,
        ids.length === 0 ? `No ${cfg.labelLower} in this save.` : `No matching ${cfg.labelLower}. Try clearing filters or unchecking 'Owned only'.`,
        ids.length > 0 ? () => {
          const s = document.getElementById(cfg.searchId);
          if (s) s.value = '';
          if (ownedEl) ownedEl.checked = false;
          renderBagTab(partyObj, cfg);
        } : null
      );
    }
  }

  function renderInventoryTab(partyObj) {
    renderBagTab(partyObj, {
      bagKey: 'items', containerId: 'inventory-cards-container', badgeId: 'badge-item-count',
      pickerId: 'inventory-picker-select', searchId: 'inventory-search', ownedOnlyId: 'inventory-owned-only',
      btnSet99Id: 'btn-items-set-all-99', btnUnlockId: 'btn-items-unlock-safe', btnAddId: 'btn-add-item-dialog',
      addInputId: 'inventory-add-id', addQtyId: 'inventory-add-qty',
      labelSingular: 'Item', labelPlural: 'Items', labelLower: 'items', fileLabel: 'Items.json', isItem: true
    });
  }

  function renderWeaponsTab(partyObj) {
    renderBagTab(partyObj, {
      bagKey: 'weapons', containerId: 'weapons-cards-container', badgeId: 'badge-weapon-count',
      pickerId: 'weapons-picker-select', searchId: 'weapons-search', ownedOnlyId: 'weapons-owned-only',
      btnSet99Id: 'btn-weapons-set-all-99', btnUnlockId: 'btn-weapons-unlock-all', btnAddId: 'btn-add-weapon-dialog',
      addInputId: 'weapons-add-id', addQtyId: null,
      labelSingular: 'Weapon', labelPlural: 'Weapons', labelLower: 'weapons', fileLabel: 'Weapons.json', isItem: false
    });
  }

  function renderArmorsTab(partyObj) {
    renderBagTab(partyObj, {
      bagKey: 'armors', containerId: 'armors-cards-container', badgeId: 'badge-armor-count',
      pickerId: 'armors-picker-select', searchId: 'armors-search', ownedOnlyId: 'armors-owned-only',
      btnSet99Id: 'btn-armors-set-all-99', btnUnlockId: 'btn-armors-unlock-all', btnAddId: 'btn-add-armor-dialog',
      addInputId: 'armors-add-id', addQtyId: null,
      labelSingular: 'Armor', labelPlural: 'Armors', labelLower: 'armors', fileLabel: 'Armors.json', isItem: false
    });
  }

  let varsRenderLimit = 250;
  let switchesRenderLimit = 250;

  function matchesVariableCompareMode(val, baseVal, mode) {
    if (mode === 'all') return true;
    if (mode === 'unchanged') return (val ?? 0) === (baseVal ?? 0);
    if (mode === 'increased' || mode === 'decreased') {
      if (typeof val === 'boolean' || typeof baseVal === 'boolean') return false;
      const cur = Number(val ?? 0);
      const prev = Number(baseVal ?? 0);
      if (!Number.isFinite(cur) || !Number.isFinite(prev)) return false;
      return mode === 'increased' ? cur > prev : cur < prev;
    }
    return (val ?? 0) !== (baseVal ?? 0);
  }

  function renderVariablesTab(varsObj) {
    const container = document.getElementById('variables-cards-container');
    container.innerHTML = '';
    if (!varsObj) {
      document.getElementById('badge-var-count').textContent = '0';
      return;
    }
    const varsArr = getJsonExArray(varsObj['@data'] || varsObj._data || varsObj);
    const nonZeroOnly = document.getElementById('vars-nonzero-only').checked;
    const compareModeEl = document.getElementById('vars-compare-mode');
    const compareMode = (compareModeEl && compareModeEl.value) || 'changed';
    if (compareBaseline && !(compareBaseline.matchedIds instanceof Set)) {
      compareBaseline.mode = compareMode;
    }
    const q = document.getElementById('variables-search').value.trim().toLowerCase().replace(/^#/, '');
    const diffBanner = document.getElementById('vars-diff-banner');

    let count = 0;
    let rendered = 0;
    const batch = createBatchContainer(container);
    const maxNamedVar = Object.keys(gameData.variables || {}).reduce((m, k) => Math.max(m, Number(k) || 0), 0);
    const maxLen = Math.max(varsArr.length, compareBaseline ? compareBaseline.vars.length : 0, maxNamedVar ? maxNamedVar + 1 : 0);
    for (let id = 1; id < maxLen; id++) {
      const val = varsArr[id];
      const baseVal = compareBaseline ? compareBaseline.vars[id] : undefined;
      if (compareBaseline) {
        if (compareBaseline.matchedIds instanceof Set && !compareBaseline.matchedIds.has(id)) continue;
        if (!matchesVariableCompareMode(val, baseVal, compareMode)) continue;
        if (compareMode === 'all' && val === undefined && baseVal === undefined && !(gameData.variables && gameData.variables[id])) continue;
      } else {
        if (nonZeroOnly && (val === undefined || val === null || val === 0 || val === '0')) continue;
        if (!nonZeroOnly && (val === undefined || val === null) && !(gameData.variables && gameData.variables[id])) continue;
      }
      const vName = (gameData && gameData.variables && gameData.variables[id]) || `Variable #${id}`;
      const enHint = /[\u3040-\u30ff\u3400-\u9fff]/.test(vName) ? decodeJpSnippet(vName) : '';
      const hasAsciiHint = enHint && /[A-Za-z]/.test(enHint);
      if (q && !String(id).includes(q) && !String(val ?? '').toLowerCase().includes(q) && !vName.toLowerCase().includes(q) && !(hasAsciiHint && enHint.toLowerCase().includes(q))) continue;
      count++;
      if (rendered >= varsRenderLimit) continue;
      rendered++;

      let diffSub = '';
      if (compareBaseline) {
        const oldDisplay = escapeHtml(String(baseVal ?? 0));
        let gapText = '';
        if (typeof val !== 'boolean' && typeof baseVal !== 'boolean') {
          const curNum = Number(val ?? 0);
          const oldNum = Number(baseVal ?? 0);
          if (Number.isFinite(curNum) && Number.isFinite(oldNum)) {
            const gap = curNum - oldNum;
            gapText = `, Gap: ${gap > 0 ? '+' : ''}${gap}`;
          }
        }
        diffSub = ` <span style="color:var(--accent-sand); font-size:0.78rem;">(Old: ${oldDisplay}${gapText})</span>`;
      }
      const hintSub = hasAsciiHint ? `<div style="font-size:0.78rem; color:var(--accent-sage-bright);">${escapeHtml(enHint)}</div>` : '';
      const card = document.createElement('div');
      card.className = 'item-card';
      card.innerHTML = `
        <div style="display:flex; justify-content:space-between;"><span style="color:var(--text-primary); font-weight:600;" title="${escapeHtml(vName)}">${escapeHtml(vName)}${diffSub}</span><span style="font-size:0.78rem; color:var(--text-secondary); font-family:var(--font-mono);">#${escapeHtml(id)}</span></div>
        ${hintSub}
        <input type="text" class="stat-input" value="${escapeHtml(val ?? 0)}" style="padding:5px 8px;">
      `;
      card.querySelector('input').onchange = (e) => {
        let n = e.target.value;
        if (/^-?\d+$/.test(n)) n = parseInt(n, 10);
        else if (/^-?\d+\.\d+$/.test(n)) n = parseFloat(n);
        varsArr[id] = n;
        markSaveModified('Var #' + id);
      };
      batch.node.appendChild(card);
    }
    batch.flush();
    if (count > rendered) {
      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'btn btn-secondary btn-sm';
      moreBtn.style.gridColumn = '1 / -1';
      moreBtn.textContent = `Show More Variables (${rendered} / ${count})`;
      moreBtn.onclick = () => {
        varsRenderLimit += 500;
        renderVariablesTab(varsObj);
      };
      container.appendChild(moreBtn);
    }
    if (diffBanner) {
      if (compareBaseline) {
        diffBanner.style.display = 'block';
        const roundLabel = compareBaseline.round && compareBaseline.round > 1 ? ` (Round ${compareBaseline.round}, ${compareMode})` : ` (${compareMode})`;
        diffBanner.textContent = `Comparing against ${compareBaseline.fileName}${roundLabel}: Showing ${count} variable(s).`;
      } else {
        diffBanner.style.display = 'none';
      }
    }
    document.getElementById('badge-var-count').textContent = count;
    if (count === 0) {
      appendEmptyState(
        container,
        varsArr.length <= 1 ? 'No variables in this save.' : "No matching variables. Try clearing your search or unchecking 'Non-zero only'.",
        varsArr.length > 1 ? () => {
          const s = document.getElementById('variables-search');
          const nz = document.getElementById('vars-nonzero-only');
          if (s) s.value = '';
          if (nz) nz.checked = false;
          varsRenderLimit = 250;
          renderVariablesTab(varsObj);
        } : null
      );
    }
  }

  function renderEs3LockedTab() {
    const container = document.getElementById('char-stats-container');
    if (!container) return;
    const safeName = escapeHtml(currentFile.name || 'SaveFile.es3');
    container.innerHTML = `
      <div style="grid-column:1/-1;background:var(--bg-card);border:1px solid var(--border-color);border-radius:var(--radius-lg);padding:24px;display:flex;flex-direction:column;gap:12px;">
        <h3 style="color:var(--accent-sand);margin:0;">Encrypted Unity Easy Save 3 (.es3)</h3>
        <div style="color:var(--text-secondary);font-size:0.84rem;">File: <b>${safeName}</b> (${formatBytes(currentFile.size)})</div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <input type="password" id="es3-password-input" class="toolbar-input" placeholder="Enter Easy Save 3 password..." autocomplete="off">
          <button type="button" id="btn-es3-unlock" class="btn btn-primary btn-sm">Unlock .es3</button>
        </div>
      </div>`;
    const btn = document.getElementById('btn-es3-unlock');
    const pwdInput = document.getElementById('es3-password-input');
    if (btn && pwdInput) {
      btn.onclick = async () => {
        try {
          const dec = await SaveFormatEs3.decryptEs3Bytes(currentFile.parsedRoot.rawBytes, pwdInput.value, typeof pako !== 'undefined' ? pako : null);
          currentFile.parsedRoot = dec.root;
          currentFile.format = dec.format;
          currentFile.meta = dec.meta;
          currentFile._es3Password = pwdInput.value;
          currentFile.originalRoot = JSON.parse(JSON.stringify(dec.root));
          labelFormat.textContent = dec.formatLabel;
          setupVisualEditor();
          showToast('Decrypted .es3 file.', 'success');
        } catch (err) {
          showToast(err && err.message ? err.message : 'Failed to decrypt .es3 file.', 'danger');
        }
      };
    }
  }

  function renderSwitchesTab(swObj) {
    const container = document.getElementById('switches-cards-container');
    container.innerHTML = '';
    if (!swObj) {
      document.getElementById('badge-switch-count').textContent = '0';
      return;
    }
    const swArr = getJsonExArray(swObj['@data'] || swObj._data || swObj);
    const qEl = document.getElementById('switches-search');
    const q = qEl ? qEl.value.trim().toLowerCase().replace(/^#/, '') : '';
    const fEl = document.getElementById('switches-filter');
    const filter = fEl ? fEl.value : 'all';

    let trueCount = 0;
    let matchCount = 0;
    let rendered = 0;
    const batch = createBatchContainer(container);
    const maxNamedSw = Object.keys(gameData.switches || {}).reduce((m, k) => Math.max(m, Number(k) || 0), 0);
    const maxLen = Math.max(swArr.length, compareBaseline ? compareBaseline.switches.length : 0, maxNamedSw ? maxNamedSw + 1 : 0);
    for (let id = 1; id < maxLen; id++) {
      const val = Boolean(swArr[id]);
      if (val) trueCount++;
      if (filter === 'on' && !val) continue;
      if (filter === 'off' && val) continue;
      if (filter === 'diff' && (!compareBaseline || Boolean(compareBaseline.switches[id]) === val)) continue;
      const name = (gameData && gameData.switches && gameData.switches[id]) || `Switch #${id}`;
      const enHint = /[\u3040-\u30ff\u3400-\u9fff]/.test(name) ? decodeJpSnippet(name) : '';
      const hasAsciiHint = enHint && /[A-Za-z]/.test(enHint);
      if (q && !String(id).includes(q) && !name.toLowerCase().includes(q) && !(hasAsciiHint && enHint.toLowerCase().includes(q))) continue;
      matchCount++;
      if (rendered >= switchesRenderLimit) continue;
      rendered++;

      const hintSub = hasAsciiHint ? `<div style="font-size:0.78rem; color:var(--accent-sage-bright);">${escapeHtml(enHint)}</div>` : '';
      const card = document.createElement('div');
      card.style.cssText = 'background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:10px 14px; display:flex; justify-content:space-between; align-items:center; gap:8px;';
      card.innerHTML = `
        <div style="min-width:0;"><span style="font-size:0.78rem; color:var(--text-secondary); font-family:var(--font-mono); margin-right:6px;">#${escapeHtml(id)}</span><span style="color:var(--text-primary); font-weight:500; font-size:0.84rem;" title="${escapeHtml(name)}">${escapeHtml(name)}</span>${hintSub}</div>
        <label class="toggle-switch"><input type="checkbox" ${val?'checked':''}><span class="slider"></span></label>
      `;
      card.querySelector('input').onchange = (e) => {
        swArr[id] = e.target.checked;
        markSaveModified('Switch #' + id);
      };
      batch.node.appendChild(card);
    }
    batch.flush();
    if (matchCount > rendered) {
      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'btn btn-secondary btn-sm';
      moreBtn.style.gridColumn = '1 / -1';
      moreBtn.textContent = `Show More Switches (${rendered} / ${matchCount})`;
      moreBtn.onclick = () => {
        switchesRenderLimit += 500;
        renderSwitchesTab(swObj);
      };
      container.appendChild(moreBtn);
    }
    document.getElementById('badge-switch-count').textContent = trueCount;
    if (matchCount === 0) {
      appendEmptyState(
        container,
        swArr.length <= 1 ? 'No switches in this save.' : 'No matching switches for the current filter.',
        swArr.length > 1 ? () => {
          const s = document.getElementById('switches-search');
          const f = document.getElementById('switches-filter');
          if (s) s.value = '';
          if (f) f.value = 'all';
          switchesRenderLimit = 250;
          renderSwitchesTab(swObj);
        } : null
      );
    }
  }