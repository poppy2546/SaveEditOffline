  function renderBagCardMetaHtml(meta) {
    if (!meta || (!meta.badgeText && !meta.cleanDesc)) return '';
    const color = meta.isDummy ? 'var(--accent-amber)' : 'var(--accent-sage-bright)';
    const badge = meta.badgeText
      ? `<div style="font-size:0.78rem; color:${color}; font-family:var(--font-mono); font-weight:600; line-height:1.35;">${escapeHtml(meta.badgeText)}</div>`
      : '';
    const descPreview = meta.cleanDesc
      ? `<div style="font-size:0.78rem; color:var(--text-secondary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${escapeHtml(meta.cleanDesc)}">${escapeHtml(meta.cleanDesc)}</div>`
      : '';
    return badge + descPreview;
  }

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
      const meta = metaMap && metaMap[id] ? metaMap[id] : null;
      const hint = (meta && meta.badgeText) ? ' — ' + meta.badgeText.slice(0, 42) : '';
      return `<option value="${escapeHtml(id)}">#${escapeHtml(id)} ${escapeHtml(dictObj[id])}${tag}${escapeHtml(hint)}</option>`;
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
    const card = document.createElement('div');
    card.className = 'item-card';
    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span style="font-weight:600; font-size:0.86rem; color:var(--text-primary);" title="${escapeHtml(name)}">${escapeHtml(name)}</span>
        <span style="font-size:0.78rem; color:var(--text-secondary); font-family:var(--font-mono);">#${escapeHtml(id)}</span>
      </div>
      ${renderBagCardMetaHtml(meta)}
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
    ids.forEach(id => {
      const count = bagObj[id];
      if (!isNumericBagVal(count)) {
        if (typeof count === 'string') {
          const displayName = count.trim() || `${cfg.labelSingular} #${id}`;
          if (q && !id.includes(q) && !displayName.toLowerCase().includes(q)) return;
          matchedBagCount++;
          if (renderedBagCount < limit) {
            renderedBagCount++;
            appendBagStringCard(container, bagObj, id, count, cfg.labelSingular + ' #');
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
        appendBagEntityCard(container, bagObj, id, numCount, name, meta, cfg.labelSingular + ' #');
      }
    });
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

  function renderVariablesTab(varsObj) {
    const container = document.getElementById('variables-cards-container');
    container.innerHTML = '';
    if (!varsObj) {
      document.getElementById('badge-var-count').textContent = '0';
      return;
    }
    const varsArr = getJsonExArray(varsObj['@data'] || varsObj._data || varsObj);
    const nonZeroOnly = document.getElementById('vars-nonzero-only').checked;
    const q = document.getElementById('variables-search').value.trim().toLowerCase().replace(/^#/, '');
    const diffBanner = document.getElementById('vars-diff-banner');

    let count = 0;
    let rendered = 0;
    const maxNamedVar = Object.keys(gameData.variables || {}).reduce((m, k) => Math.max(m, Number(k) || 0), 0);
    const maxLen = Math.max(varsArr.length, compareBaseline ? compareBaseline.vars.length : 0, maxNamedVar ? maxNamedVar + 1 : 0);
    for (let id = 1; id < maxLen; id++) {
      const val = varsArr[id];
      const baseVal = compareBaseline ? compareBaseline.vars[id] : undefined;
      if (compareBaseline) {
        if ((val ?? 0) === (baseVal ?? 0)) continue;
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

      const diffSub = compareBaseline ? ` <span style="color:var(--accent-sand); font-size:0.78rem;">(Was: ${escapeHtml(String(baseVal ?? 0))})</span>` : '';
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
      container.appendChild(card);
    }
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
        diffBanner.textContent = `Comparing against ${compareBaseline.fileName}: Showing ${count} changed variable(s).`;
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
      container.appendChild(card);
    }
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

  function setByTokens(obj, tokens, val) {
    let cur = obj;
    for (let i = 0; i < tokens.length - 1; i++) {
      if (!cur) return;
      const k = tokens[i];
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') return;
      cur = cur[k];
    }
    if (cur && tokens.length > 0) {
      const lastKey = tokens[tokens.length - 1];
      if (lastKey === '__proto__' || lastKey === 'constructor' || lastKey === 'prototype') return;
      cur[lastKey] = val;
    }
  }

  function getByTokens(obj, tokens) {
    let cur = obj;
    for (let i = 0; i < tokens.length; i++) {
      if (cur === null || cur === undefined) return undefined;
      if (!isSafeKey(tokens[i])) return undefined;
      cur = cur[tokens[i]];
    }
    return cur;
  }

  let rawRenderLimit = 100;
  let rawSortCol = null;
  let rawSortDir = 'ascending';
  const rawCollator = typeof Intl !== 'undefined' ? new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }) : null;

  function updateRawSortHeaders() {
    const table = document.getElementById('raw-table');
    if (!table || !table.tHead || !table.tHead.rows[0]) return;
    for (const th of table.tHead.rows[0].cells) {
      const col = th.getAttribute('data-sort-col');
      if (col && col === rawSortCol) th.setAttribute('aria-sort', rawSortDir);
      else th.removeAttribute('aria-sort');
    }
  }

  function renderRawTable() {
    const tbody = document.getElementById('raw-tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    const searchEl = document.getElementById('raw-search-input');
    const q = searchEl && searchEl.value ? searchEl.value.trim().toLowerCase() : '';

    const matchedEntries = [];
    for (let i = 0; i < flatEntries.length; i++) {
      const entry = flatEntries[i];
      if (q && !entry.path.toLowerCase().includes(q) && !String(entry.currentVal ?? '').toLowerCase().includes(q)) continue;
      matchedEntries.push(entry);
    }

    if (rawSortCol) {
      const factor = rawSortDir === 'ascending' ? 1 : -1;
      matchedEntries.sort((a, b) => {
        const av = rawSortCol === 'type' ? a.type : a.path;
        const bv = rawSortCol === 'type' ? b.type : b.path;
        return factor * (rawCollator ? rawCollator.compare(av, bv) : (av < bv ? -1 : av > bv ? 1 : 0));
      });
    }
    updateRawSortHeaders();

    const matched = matchedEntries.length;
    const visibleEntries = matchedEntries.slice(0, rawRenderLimit);
    const shown = visibleEntries.length;

    visibleEntries.forEach(entry => {
      if (currentFile.parsedRoot) {
        const liveVal = getByTokens(currentFile.parsedRoot, entry.pathTokens);
        if (liveVal !== undefined) entry.currentVal = liveVal;
      }

      const tr = document.createElement('tr');
      tr.style.borderBottom = '1px solid var(--border-subtle)';
      tr.innerHTML = `
        <td style="padding:8px 14px; font-family:var(--font-mono); color:var(--accent-sand);">${escapeHtml(entry.path)}</td>
        <td style="padding:8px 14px;"><span class="meta-pill">${escapeHtml(entry.type)}</span></td>
        <td style="padding:8px 14px; color:var(--text-secondary); font-family:var(--font-mono);">${escapeHtml(String(entry.origVal))}</td>
        <td style="padding:8px 14px;"><input type="text" class="stat-input raw-val-input" value="${escapeHtml(entry.currentVal)}" style="padding:4px 8px;"></td>
        <td style="padding:8px 14px;"><button class="btn btn-secondary btn-sm raw-rev-btn" type="button">Reset</button></td>
      `;
      const inp = tr.querySelector('.raw-val-input');
      const rev = tr.querySelector('.raw-rev-btn');
      inp.onchange = () => {
        let v = inp.value;
        if (entry.type === 'number') v = Number(v) || 0;
        else if (entry.type === 'boolean') v = (v === 'true' || v === '1');
        entry.currentVal = v;
        setByTokens(currentFile.parsedRoot, entry.pathTokens, v);
        setupVisualEditor();
        if (v === entry.origVal) {
          saveChanges.delete('Raw: ' + entry.path);
          updateSaveChangesBadge();
        } else {
          markSaveModified('Raw: ' + entry.path);
        }
      };
      rev.onclick = () => {
        entry.currentVal = entry.origVal;
        inp.value = entry.origVal ?? '';
        setByTokens(currentFile.parsedRoot, entry.pathTokens, entry.origVal);
        saveChanges.delete('Raw: ' + entry.path);
        updateSaveChangesBadge();
        setupVisualEditor();
      };
      tbody.appendChild(tr);
    });

    const showingLbl = document.getElementById('raw-showing-label');
    if (showingLbl) showingLbl.textContent = `${shown} / ${matched} entries`;

    if (matched === 0) {
      const trEmpty = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 5;
      td.style.padding = '12px';
      appendEmptyState(
        td,
        flatEntries.length === 0 ? 'No raw properties loaded.' : 'No matching raw properties.',
        flatEntries.length > 0 ? () => {
          if (searchEl) searchEl.value = '';
          rawRenderLimit = 100;
          renderRawTable();
        } : null
      );
      trEmpty.appendChild(td);
      tbody.appendChild(trEmpty);
    } else if (matched > shown) {
      const trMore = document.createElement('tr');
      trMore.innerHTML = `<td colspan="5" style="padding:10px; text-align:center;"><button type="button" class="btn btn-secondary btn-sm" id="btn-raw-more">Show More (${shown} / ${matched})</button></td>`;
      const btnMore = trMore.querySelector('#btn-raw-more');
      if (btnMore) {
        btnMore.onclick = () => {
          rawRenderLimit += 200;
          renderRawTable();
        };
      }
      tbody.appendChild(trMore);
    }
  }
  const rawSearchInput = document.getElementById('raw-search-input');
  if (rawSearchInput) rawSearchInput.oninput = debounceInput(() => { rawRenderLimit = 100; renderRawTable(); }, 250);
  const rawTableEl = document.getElementById('raw-table');
  if (rawTableEl && rawTableEl.tHead) {
    rawTableEl.tHead.querySelectorAll('button.raw-sort-btn').forEach(btn => {
      btn.onclick = () => {
        const col = btn.getAttribute('data-sort');
        if (!col) return;
        rawSortDir = (rawSortCol === col && rawSortDir === 'ascending') ? 'descending' : 'ascending';
        rawSortCol = col;
        rawRenderLimit = 100;
        renderRawTable();
      };
    });
  }

  const MAX_FLAT_ENTRIES = 50000;
  function flattenObject(obj, prefix = '', tokens = [], visited = new WeakSet(), depth = 0, counter = { count: 0 }) {
    let result = [];
    if (!obj || typeof obj !== 'object' || depth > 64 || counter.count >= MAX_FLAT_ENTRIES) return result;
    if (visited.has(obj)) return result;
    visited.add(obj);
    for (const [key, val] of Object.entries(obj)) {
      if (counter.count >= MAX_FLAT_ENTRIES) break;
      if (!isSafeKey(key) || String(key).startsWith('__ruby_')) continue;
      const curTokens = [...tokens, key];
      const curPath = prefix ? (Array.isArray(obj) ? `${prefix}[${key}]` : `${prefix}.${key}`) : key;
      if (val !== null && typeof val === 'object' && !(val instanceof Uint8Array)) {
        result = result.concat(flattenObject(val, curPath, curTokens, visited, depth + 1, counter));
      } else {
        counter.count++;
        result.push({ path: curPath, pathTokens: curTokens, type: typeof val, origVal: val, currentVal: val, isModified: false });
      }
    }
    return result;
  }

  // Optional Game Data Files Loader (Tab 7)