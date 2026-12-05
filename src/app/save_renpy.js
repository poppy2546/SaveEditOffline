  let renpyVarsRenderLimit = 250;
  const renpyVarFilters = { showEngine: false, editableOnly: true, priorityOnly: false, showAllNpcs: false };

  function describeRenpyValue(val) {
    if (val === null) return { kind: 'null', label: 'null' };
    if (val === undefined) return { kind: 'undefined', label: 'undefined' };
    if (typeof val === 'boolean') return { kind: 'boolean', label: 'bool' };
    if (typeof val === 'number') return { kind: 'number', label: Number.isInteger(val) ? 'int' : 'float' };
    if (typeof val === 'string') return { kind: 'string', label: 'str' };
    if (Array.isArray(val)) {
      const isTup = Boolean(val.__pickle_tuple__);
      return { kind: 'complex', label: `${isTup ? 'tuple' : 'list'} (${val.length})` };
    }
    if (typeof val === 'object') {
      const pk = val.__pickle__;
      if (pk === 'bigint') return { kind: 'complex', label: `bigint (${val.value})` };
      if (pk === 'bytes' || pk === 'bytearray') return { kind: 'complex', label: `${pk} (${val.data ? val.data.length : 0}B)` };
      if (pk === 'set' || pk === 'frozenset') return { kind: 'complex', label: `${pk} (${val.items ? val.items.length : 0})` };
      if (pk === 'global') return { kind: 'complex', label: `${val.module}.${val.name}` };
      if (pk === 'object') {
        const clsName = val.cls && val.cls.name ? val.cls.name : 'object';
        if (Array.isArray(val.dictItems)) return { kind: 'complex', label: `${clsName} (${val.dictItems.length} keys)` };
        if (Array.isArray(val.items)) return { kind: 'complex', label: `${clsName} (${val.items.length} items)` };
        if (val.state && typeof val.state === 'object') return { kind: 'complex', label: `${clsName} (${Object.keys(val.state).length} attrs)` };
        return { kind: 'complex', label: clsName };
      }
      return { kind: 'complex', label: `dict (${Object.keys(val).length})` };
    }
    return { kind: 'complex', label: typeof val };
  }

  function buildRenpyEntryCard(opts) {
    const desc = describeRenpyValue(opts.value);
    const card = document.createElement('div');
    card.style.cssText = 'background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:10px 14px; display:flex; flex-direction:column; gap:8px; align-self:start;';

    const header = document.createElement('div');
    header.style.cssText = 'display:flex; flex-wrap:wrap; justify-content:space-between; align-items:flex-start; gap:6px 8px; min-width:0;';
    const badgeHtml = opts.badge
      ? `<span class="meta-pill" style="color:${opts.badge.color}; border-color:${opts.badge.color};">${escapeHtml(opts.badge.tag)}</span>`
      : '';
    header.innerHTML = `
      <span style="flex:1 1 140px; min-width:0; color:var(--accent-sand); font-family:var(--font-mono); font-size:0.82rem; font-weight:600; white-space:normal; word-break:break-word;" title="${escapeHtml(opts.fullKey)}">${escapeHtml(opts.title)}</span>
      <span style="display:flex; align-items:center; gap:4px; flex-wrap:wrap; flex-shrink:0;">${badgeHtml}<span class="meta-pill">${escapeHtml(desc.label)}</span></span>
    `;
    card.appendChild(header);

    const syncChangeState = (newVal) => {
      if (opts.origValue === newVal) {
        saveChanges.delete(opts.fullKey);
        updateSaveChangesBadge();
      } else {
        markSaveModified(opts.fullKey);
      }
    };

    if (desc.kind === 'boolean') {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex; justify-content:space-between; align-items:center;';
      row.innerHTML = `<span style="font-size:0.8rem; color:var(--text-secondary);">Boolean</span><label class="toggle-switch"><input type="checkbox" ${opts.value ? 'checked' : ''}><span class="slider"></span></label>`;
      const chk = row.querySelector('input');
      chk.onchange = () => { opts.onSet(chk.checked); syncChangeState(chk.checked); };
      card.appendChild(row);
    } else if (desc.kind === 'number' || desc.kind === 'string') {
      const inp = document.createElement('input');
      inp.type = desc.kind === 'number' ? 'number' : 'text';
      if (desc.kind === 'number') inp.step = 'any';
      inp.className = 'stat-input';
      inp.style.cssText = 'flex:0 0 auto; height:auto;';
      inp.value = String(opts.value);
      inp.setAttribute('aria-label', opts.fullKey);
      inp.onchange = () => {
        const next = desc.kind === 'number' ? (Number.isFinite(Number(inp.value)) ? Number(inp.value) : 0) : inp.value;
        opts.onSet(next);
        if (desc.kind === 'number') inp.value = String(next);
        syncChangeState(next);
      };
      card.appendChild(inp);
    } else {
      const info = document.createElement('div');
      info.style.cssText = 'font-size:0.78rem; color:var(--text-secondary); font-family:var(--font-mono); white-space:normal; word-break:break-word;';
      info.textContent = desc.label;
      card.appendChild(info);
    }
    return card;
  }

  function renderRenpyCharactersPanel(allChars, selectedId, showAll = false) {
    const panel = document.getElementById('char-skills-panel');
    if (!panel) return;
    panel.innerHTML = '';
    const romance = allChars.filter(c => c.isRomance);
    const chars = (!renpyVarFilters.showAllNpcs && romance.length > 0) ? romance : allChars;
    const badge = document.getElementById('badge-char-count');
    if (badge) badge.textContent = chars.length > 0 ? String(chars.length) : 'RENPY';
    const charDropdown = document.getElementById('char-dropdown');
    if (charDropdown) {
      charDropdown.innerHTML = `<option value="all">All Characters (${chars.length})</option>` +
        chars.map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)} (${c.entries.length})</option>`).join('');
      charDropdown.value = selectedId || 'all';
    }

    const heading = document.createElement('div');
    heading.style.cssText = 'display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; margin:8px 0; gap:8px;';
    heading.innerHTML = `<h3 style="margin:0; color:var(--accent-sand); font-size:0.96rem;">Characters (${chars.length})</h3>`;
    const npcToggle = makeRenpyFilterCheckbox('renpy-show-all-npcs', `Show all NPCs (${allChars.length})`, renpyVarFilters.showAllNpcs, (v) => {
      renpyVarFilters.showAllNpcs = v;
      renderRenpyCharactersPanel(allChars, 'all', false);
    });
    heading.appendChild(npcToggle.label);
    panel.appendChild(heading);

    const visible = selectedId && selectedId !== 'all' ? chars.filter(c => c.id === selectedId) : chars;
    if (visible.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = 'No romanceable characters found. Enable "Show all NPCs" or click "Show All Variables".';
      panel.appendChild(empty);
      return;
    }

    const cap = (!showAll && selectedId === 'all' && visible.length > 12) ? 12 : visible.length;
    for (let i = 0; i < cap; i++) {
      const ch = visible[i];
      const box = document.createElement('div');
      box.style.cssText = 'background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-lg); padding:14px; margin-bottom:12px;';
      box.innerHTML = `<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; gap:8px;"><strong style="color:var(--text-primary); font-size:0.94rem;">${escapeHtml(ch.name)}</strong><span class="meta-pill">${escapeHtml(ch.subtitle)}</span></div>`;
      const grid = document.createElement('div');
      grid.className = 'items-card-grid';
      for (let j = 0; j < ch.entries.length; j++) {
        const e = ch.entries[j];
        grid.appendChild(buildRenpyEntryCard({ title: e.label, fullKey: e.changeKey, badge: e.badge, value: e.get(), origValue: e.getOrig(), onSet: e.set }));
      }
      box.appendChild(grid);
      panel.appendChild(box);
    }
    if (cap < visible.length) {
      const more = document.createElement('button');
      more.type = 'button';
      more.className = 'btn btn-secondary btn-sm';
      more.textContent = `Show All Characters (${cap} / ${visible.length})`;
      more.onclick = () => renderRenpyCharactersPanel(allChars, selectedId, true);
      panel.appendChild(more);
    }
  }

  function setupRenpyQuickControls(roots, origRoots, chars) {
    const money = findRenpyMoneyTarget(roots, origRoots);
    const goldBar = typeof document.querySelector === 'function' ? document.querySelector('.gold-bar') : null;
    if (goldBar) goldBar.style.display = money ? '' : 'none';

    const goldInput = document.getElementById('quick-gold-input');
    const syncGold = (val) => {
      if (!money || !roots) return;
      const next = Number.isFinite(Number(val)) ? Number(val) : 0;
      money.set(next);
      if (goldInput) goldInput.value = next;
      if (money.getOrig() === next) { saveChanges.delete(money.key); updateSaveChangesBadge(); }
      else markSaveModified(money.key);
    };
    if (money && goldInput) {
      goldInput.value = money.get();
      goldInput.oninput = () => syncGold(goldInput.value);
      const revBtn = document.getElementById('gold-revert-btn');
      const add10 = document.getElementById('btn-gold-add-10k');
      const add100 = document.getElementById('btn-gold-add-100k');
      const maxBtn = document.getElementById('btn-gold-max');
      if (revBtn) revBtn.onclick = () => { syncGold(money.getOrig() ?? 0); renderRenpyInfoCard(roots, origRoots); };
      if (add10) add10.onclick = () => { syncGold((Number(money.get()) || 0) + 10000); renderRenpyInfoCard(roots, origRoots); };
      if (add100) add100.onclick = () => { syncGold((Number(money.get()) || 0) + 100000); renderRenpyInfoCard(roots, origRoots); };
      if (maxBtn) maxBtn.onclick = () => { syncGold(9999999); renderRenpyInfoCard(roots, origRoots); };
    }

    const affBtn = document.getElementById('btn-renpy-max-affection');
    if (affBtn) {
      affBtn.style.display = '';
      affBtn.onclick = () => {
        const dd = document.getElementById('char-dropdown');
        const count = applyMaxRenpyAffection(chars, dd ? dd.value : 'all');
        renderRenpyInfoCard(roots, origRoots);
        showToast(`Maxed affection on ${count} field(s).`, 'success');
      };
    }

    const godBtn = document.getElementById('btn-secret-godmode');
    const runRenpyMaxAll = () => {
      if (money) syncGold(9999999);
      const count = applyMaxRenpyAffection(chars, 'all');
      renderRenpyInfoCard(roots, origRoots);
      showToast(`Maxed money & ${count} affection field(s).`, 'success');
    };
    currentGodModeHandler = runRenpyMaxAll;
    if (godBtn) {
      godBtn.textContent = 'Max Money & Affection';
      godBtn.onclick = runRenpyMaxAll;
    }
  }

  function renderRenpyInventoryTab(roots, origRoots) {
    const invItems = extractRenpyInventory(roots, origRoots);
    const invTabBtn = typeof document.querySelector === 'function' ? document.querySelector('#main-nav-tabs .tab-btn[data-tab="tab-inventory"]') : null;
    if (invTabBtn) invTabBtn.style.display = invItems.length > 0 ? '' : 'none';
    const badge = document.getElementById('badge-item-count');
    if (badge) badge.textContent = String(invItems.length);
    const container = document.getElementById('inventory-cards-container');
    if (!container || invItems.length === 0) return;

    const draw = () => {
      container.innerHTML = '';
      const qEl = document.getElementById('inventory-search');
      const q = qEl && qEl.value ? qEl.value.trim().toLowerCase() : '';
      const filtered = q ? invItems.filter(it => it.name.toLowerCase().includes(q)) : invItems;
      if (filtered.length === 0) {
        appendEmptyState(container, 'No matching items.', () => { if (qEl) qEl.value = ''; draw(); });
        return;
      }
      for (let i = 0; i < filtered.length; i++) {
        const it = filtered[i];
        container.appendChild(buildRenpyEntryCard({
          title: it.name, fullKey: it.changeKey,
          badge: { tag: 'Item', color: 'var(--accent-sand)' },
          value: it.get(), origValue: it.getOrig(), onSet: it.set
        }));
      }
    };
    const qEl = document.getElementById('inventory-search');
    if (qEl) qEl.oninput = debounceInput(draw, 250);
    draw();
  }

  function renderRenpyCombatCardsTab(roots, origRoots) {
    const cards = extractRenpyCombatCards(roots, origRoots);
    const btn = typeof document.querySelector === 'function' ? document.querySelector('#main-nav-tabs .tab-btn[data-tab="tab-weapons"]') : null;
    if (btn) {
      btn.style.display = cards.length > 0 ? '' : 'none';
      if (cards.length > 0) btn.innerHTML = `Combat Cards <span class="tab-badge" id="badge-weapon-count">${cards.length}</span>`;
    }
    const container = document.getElementById('weapons-cards-container');
    if (!container || cards.length === 0) return;

    const draw = () => {
      container.innerHTML = '';
      const qEl = document.getElementById('weapons-search');
      const q = qEl && qEl.value ? qEl.value.trim().toLowerCase() : '';
      const filtered = q ? cards.filter(c => c.name.toLowerCase().includes(q) || c.entries.some(e => e.label.toLowerCase().includes(q))) : cards;
      if (filtered.length === 0) {
        appendEmptyState(container, 'No matching combat cards.', () => { if (qEl) qEl.value = ''; draw(); });
        return;
      }
      for (let i = 0; i < filtered.length; i++) {
        const ch = filtered[i];
        const box = document.createElement('div');
        box.style.cssText = 'grid-column:1 / -1; background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-lg); padding:14px;';
        box.innerHTML = `<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; gap:8px;"><strong style="color:var(--text-primary); font-size:0.94rem;">${escapeHtml(ch.name)}</strong><span class="meta-pill">${escapeHtml(ch.subtitle)}</span></div>`;
        const grid = document.createElement('div');
        grid.className = 'items-card-grid';
        for (let j = 0; j < ch.entries.length; j++) {
          const e = ch.entries[j];
          grid.appendChild(buildRenpyEntryCard({ title: e.label, fullKey: e.changeKey, badge: e.badge, value: e.get(), origValue: e.getOrig(), onSet: e.set }));
        }
        box.appendChild(grid);
        container.appendChild(box);
      }
    };
    const qEl = document.getElementById('weapons-search');
    if (qEl) qEl.oninput = debounceInput(draw, 250);
    draw();
  }

  function renderRenpyInfoCard(roots, origRoots) {
    const safeName = escapeHtml(currentFile.name || 'save.save');
    const setText = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
    ['badge-armor-count', 'badge-switch-count'].forEach(id => setText(id, '0'));
    ['qol-system-bar', 'armors-cards-container', 'switches-cards-container'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = '';
    });

    const chars = extractRenpyCharacters(roots, origRoots);
    const quick = extractRenpyQuickEdit(roots, origRoots);
    setupRenpyQuickControls(roots, origRoots, chars);
    const charDropdown = document.getElementById('char-dropdown');
    if (charDropdown) charDropdown.onchange = () => renderRenpyCharactersPanel(chars, charDropdown.value);

    const container = document.getElementById('char-stats-container');
    if (container) {
      const storeCount = roots ? Object.keys(roots).filter(k => k.startsWith('store.')).length : 0;
      const ver = (currentFile.meta && currentFile.meta.renpyVersion) ? currentFile.meta.renpyVersion : 'Unknown';
      const proto = (currentFile.meta && currentFile.meta.protocol) ? currentFile.meta.protocol : 2;
      container.innerHTML = `
        <div style="grid-column: 1 / -1; background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-lg); padding: 16px 20px; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px;">
          <div>
            <h3 style="color:var(--accent-sand); margin:0 0 4px 0;">Ren'Py Save Loaded</h3>
            <div style="color:var(--text-secondary); font-size:0.84rem;">
              <b>${safeName}</b> (${formatBytes(currentFile.size)}) · v<b>${escapeHtml(ver)}</b> · Pickle v${escapeHtml(proto)} · <b>${storeCount}</b> store.*
            </div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-renpy-goto-vars">Show All Variables (${storeCount})</button>
        </div>
      `;
      const gotoBtn = document.getElementById('btn-renpy-goto-vars');
      if (gotoBtn) gotoBtn.onclick = () => { if (typeof switchTab === 'function') switchTab('tab-variables'); };

      const genHead = document.createElement('div');
      genHead.style.cssText = 'grid-column: 1 / -1; display:flex; justify-content:space-between; align-items:center; margin-top:4px;';
      genHead.innerHTML = `<h3 style="margin:0; color:var(--accent-sand); font-size:0.96rem;">General / Quick Edit (${quick.length})</h3><span style="font-size:0.78rem; color:var(--text-secondary);">Key player &amp; game variables (money, day, energy, relations)</span>`;
      container.appendChild(genHead);

      if (quick.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'empty-state';
        empty.style.gridColumn = '1 / -1';
        empty.textContent = 'No general variables detected automatically. Click "Show All Variables" to browse all store.* entries.';
        container.appendChild(empty);
      } else {
        for (let i = 0; i < quick.length; i++) {
          const item = quick[i];
          container.appendChild(buildRenpyEntryCard({
            title: item.label, fullKey: item.changeKey, badge: item.badge,
            value: item.get(), origValue: item.getOrig(), onSet: item.set
          }));
        }
      }
    }

    renderRenpyCharactersPanel(chars, 'all');
  }

  function makeRenpyFilterCheckbox(id, labelText, checked, onChange) {
    const label = document.createElement('label');
    label.style.cssText = 'font-size:0.82rem; color:var(--text-secondary); cursor:pointer; display:flex; align-items:center; gap:6px;';
    const chk = document.createElement('input');
    chk.type = 'checkbox';
    chk.id = id;
    chk.checked = checked;
    chk.onchange = () => onChange(chk.checked);
    const span = document.createElement('span');
    span.textContent = labelText;
    label.appendChild(chk);
    label.appendChild(span);
    return { label, chk };
  }

  function renderRenpyFilterBar(container, roots, origRoots, stats) {
    const bar = document.createElement('div');
    bar.id = 'renpy-vars-filter-bar';
    bar.style.cssText = 'grid-column:1 / -1; background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:10px 14px; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:10px;';

    const controls = document.createElement('div');
    controls.style.cssText = 'display:flex; align-items:center; gap:12px; flex-wrap:wrap;';
    const rerun = () => { renpyVarsRenderLimit = 250; renderRenpyVariablesTab(roots, origRoots); };

    const eng = makeRenpyFilterCheckbox('renpy-show-engine', 'Show engine (_*)', renpyVarFilters.showEngine, (v) => { renpyVarFilters.showEngine = v; rerun(); });
    const ed = makeRenpyFilterCheckbox('renpy-editable-only', 'Editable only', renpyVarFilters.editableOnly, (v) => { renpyVarFilters.editableOnly = v; rerun(); });

    const priBtn = document.createElement('button');
    priBtn.type = 'button';
    priBtn.id = 'renpy-priority-only';
    priBtn.className = renpyVarFilters.priorityOnly ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
    priBtn.textContent = renpyVarFilters.priorityOnly ? 'Priority only: ON' : 'Priority only';
    priBtn.onclick = () => { renpyVarFilters.priorityOnly = !renpyVarFilters.priorityOnly; rerun(); };

    controls.appendChild(eng.label);
    controls.appendChild(ed.label);
    controls.appendChild(priBtn);

    const summary = document.createElement('span');
    summary.id = 'renpy-vars-summary';
    summary.style.cssText = 'font-size:0.78rem; color:var(--text-secondary); font-family:var(--font-mono);';
    summary.textContent = `Showing ${stats.matchCount} (${stats.editableTotal} editable / ${stats.totalStore} total store.*)`;

    bar.appendChild(controls);
    bar.appendChild(summary);
    container.appendChild(bar);
  }

  function renderRenpyVariablesTab(roots, origRoots) {
    const container = document.getElementById('variables-cards-container');
    const badge = document.getElementById('badge-var-count');
    if (!container) return;
    container.innerHTML = '';

    if (!roots) {
      if (badge) badge.textContent = '0';
      return;
    }

    const qEl = document.getElementById('variables-search');
    const q = qEl ? qEl.value.trim().toLowerCase() : '';
    const nzEl = document.getElementById('vars-nonzero-only');
    const nonZeroOnly = nzEl ? nzEl.checked : false;

    const keys = Object.keys(roots).filter(k => k.startsWith('store.')).sort(compareRenpyKeys);
    let editableTotal = 0;
    const matched = [];

    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      const val = roots[key];
      const desc = describeRenpyValue(val);
      const editable = isRenpyEditableKind(desc.kind);
      if (editable) editableTotal++;

      const shortName = key.slice(6);
      if (!renpyVarFilters.showEngine && shortName.startsWith('_')) continue;
      if (renpyVarFilters.editableOnly && !editable) continue;
      if (renpyVarFilters.priorityOnly && !isRenpyPriorityKey(shortName)) continue;
      if (nonZeroOnly && (val === 0 || val === false || val === '' || val === null || val === undefined)) continue;

      const valText = desc.kind === 'complex' ? desc.label : String(val);
      if (q && !key.toLowerCase().includes(q) && !valText.toLowerCase().includes(q)) continue;
      matched.push({ key, shortName, val });
    }

    const matchCount = matched.length;
    renderRenpyFilterBar(container, roots, origRoots, { matchCount, editableTotal, totalStore: keys.length });

    let rendered = 0;
    for (let i = 0; i < matched.length && rendered < renpyVarsRenderLimit; i++) {
      const { key, shortName, val } = matched[i];
      rendered++;
      container.appendChild(buildRenpyEntryCard({
        title: shortName,
        fullKey: key,
        badge: getRenpyVarBadge(shortName),
        value: val,
        origValue: origRoots ? origRoots[key] : undefined,
        onSet: (next) => { roots[key] = next; }
      }));
    }

    if (matchCount > rendered) {
      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'btn btn-secondary btn-sm';
      moreBtn.style.gridColumn = '1 / -1';
      moreBtn.textContent = `Show More Variables (${rendered} / ${matchCount})`;
      moreBtn.onclick = () => { renpyVarsRenderLimit += 500; renderRenpyVariablesTab(roots, origRoots); };
      container.appendChild(moreBtn);
    }

    if (badge) badge.textContent = matchCount;
    if (matchCount === 0) {
      appendEmptyState(
        container,
        keys.length === 0 ? 'No store.* variables found in this Ren\'Py save.' : 'No matching variables. Try clearing your search or adjusting filters.',
        keys.length > 0 ? () => {
          if (qEl) qEl.value = '';
          if (nzEl) nzEl.checked = false;
          renpyVarFilters.priorityOnly = false;
          renpyVarsRenderLimit = 250;
          renderRenpyVariablesTab(roots, origRoots);
        } : null
      );
    }
  }

  function renderRenpyEditor() {
    renpyVarsRenderLimit = 250;
    renpyVarFilters.showEngine = false;
    renpyVarFilters.editableOnly = true;
    renpyVarFilters.priorityOnly = false;
    renpyVarFilters.showAllNpcs = false;
    const roots = getRenpyRoots(currentFile.parsedRoot);
    const origRoots = getRenpyRoots(currentFile.originalRoot);
    renderDataFilesStatus();
    renderRenpyInfoCard(roots, origRoots);
    renderRenpyCombatCardsTab(roots, origRoots);
    renderRenpyInventoryTab(roots, origRoots);

    const varSearch = document.getElementById('variables-search');
    const varNz = document.getElementById('vars-nonzero-only');
    if (varSearch) {
      varSearch.oninput = debounceInput(() => { renpyVarsRenderLimit = 250; renderRenpyVariablesTab(roots, origRoots); }, 250);
    }
    if (varNz) {
      varNz.onchange = () => { renpyVarsRenderLimit = 250; renderRenpyVariablesTab(roots, origRoots); };
    }

    renderRenpyVariablesTab(roots, origRoots);
  }
