  let dbRenderLimit = 150;
  let dbLastFilterKey = '';

  function renderDbMasterList(skipDetailRender = false) {
    const container = document.getElementById('db-items-list-container');
    const detailContainer = document.getElementById('db-detail-container');
    const showingLabel = document.getElementById('db-list-showing-label');
    if (!container) return;
    container.innerHTML = '';

    const validItems = currentDb.items.filter(x => x && x.id);
    document.getElementById('db-label-count').textContent = `${validItems.length} ITEMS`;

    if (validItems.length === 0) {
      if (showingLabel) showingLabel.textContent = 'Not loaded';
      const safeDbFileName = escapeHtml(currentDb.fileName);
      const openDbPicker = () => (dbMultiFileInput ? dbMultiFileInput.click() : fileInput.click());
      container.innerHTML = `
        <div id="db-list-empty-dropzone" style="padding:36px 20px; text-align:center; color:var(--text-secondary); cursor:pointer; flex:1 1 auto; display:flex; flex-direction:column; align-items:center; justify-content:center;">
          <div style="font-weight:600; color:var(--text-primary); margin-bottom:6px; font-size:0.88rem;">${safeDbFileName} is not loaded</div>
          <div style="font-size:0.78rem; margin-bottom:14px; line-height:1.5;">Drop <b>${safeDbFileName}</b> from your game's <code>data/</code> folder or click to select.</div>
          <button class="btn btn-secondary btn-sm" id="btn-empty-load-cat" type="button">Select ${safeDbFileName}</button>
        </div>
      `;
      const dbListDrop = document.getElementById('db-list-empty-dropzone');
      if (dbListDrop) {
        dbListDrop.onclick = (e) => {
          if (!e || !e.target || e.target.tagName !== 'BUTTON') openDbPicker();
        };
      }
      if (detailContainer) {
        detailContainer.innerHTML = `
          <div class="studio-dropzone" id="db-detail-empty-dropzone">
            <div style="font-size:1.05rem; font-weight:600; color:var(--text-primary);">No ${safeDbFileName} File Loaded</div>
            <div style="font-size:0.84rem; margin-top:2px; color:var(--text-secondary); line-height:1.6;">
              Drop <code>Weapons.json</code>, <code>Armors.json</code>, <code>Items.json</code>, and <code>Skills.json</code><br>
              from your game's <code>data/</code> folder all at once, or click anywhere here.
            </div>
            <button class="btn btn-primary" style="margin-top:8px;" id="btn-detail-empty-browse" type="button">Browse JSON File(s)</button>
          </div>
        `;
        const dbDetailDrop = document.getElementById('db-detail-empty-dropzone');
        if (dbDetailDrop) {
          dbDetailDrop.onclick = (e) => {
            if (!e || !e.target || e.target.tagName !== 'BUTTON') openDbPicker();
          };
          dbDetailDrop.ondragover = (e) => { e.preventDefault(); dbDetailDrop.classList.add('drag-over'); };
          dbDetailDrop.ondragleave = () => { dbDetailDrop.classList.remove('drag-over'); };
          dbDetailDrop.ondrop = (e) => {
            e.preventDefault();
            e.stopPropagation();
            dbDetailDrop.classList.remove('drag-over');
            if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
              handleIncomingFiles(e.dataTransfer.files);
            }
          };
        }
        const b2 = document.getElementById('btn-detail-empty-browse');
        if (b2) b2.onclick = openDbPicker;
      }
      const b1 = document.getElementById('btn-empty-load-cat');
      if (b1) b1.onclick = openDbPicker;
      return;
    }

    const q = (document.getElementById('db-search-input').value || '').trim().toLowerCase();
    const onlyModEl = document.getElementById('db-filter-modified');
    const onlyMod = onlyModEl && onlyModEl.checked;
    const filterKey = `${currentDb.category}|${q}|${Boolean(onlyMod)}`;
    if (filterKey !== dbLastFilterKey) {
      dbRenderLimit = 150;
      dbLastFilterKey = filterKey;
    }

    let matchedCount = 0;
    let renderedCount = 0;
    const cleanQ = q.replace(/^#/, '');
    validItems.forEach(item => {
      const name = item.name || '(Unnamed)';
      const idStr = String(item.id);
      const desc = item.description || '';
      const meta = decodeEntitySummary(item, currentDb.category);
      if (onlyMod && !currentDb.modifiedIds.has(item.id)) return;
      if (q && !idStr.includes(cleanQ) && !name.toLowerCase().includes(q) && !desc.toLowerCase().includes(q) && !meta.searchBlob.includes(q)) return;

      matchedCount++;
      if (renderedCount >= dbRenderLimit) return;
      renderedCount++;

      const row = document.createElement('div');
      row.className = `db-list-row ${currentDb.selectedId === item.id ? 'active' : ''} ${currentDb.modifiedIds.has(item.id) ? 'is-modified' : ''}`;
      row.innerHTML = `
        <div style="display:flex; align-items:center; gap:8px; min-width:0;">
          <span class="db-row-id">#${escapeHtml(item.id)}</span>
          <span class="db-row-name" title="${escapeHtml(name)}">${escapeHtml(name)}</span>
        </div>
        <span style="font-size:0.78rem; color:var(--text-secondary); font-family:var(--font-mono); white-space:nowrap;">${escapeHtml(getQuickPreviewBadge(item))}</span>
      `;

      row.onclick = () => {
        currentDb.selectedId = item.id;
        if (dbStore[currentDb.category]) dbStore[currentDb.category].selectedId = item.id;
        document.querySelectorAll('.db-list-row').forEach(r => r.classList.remove('active'));
        row.classList.add('active');
        renderDbDetail(item);
      };

      container.appendChild(row);
    });

    if (matchedCount === 0) {
      appendEmptyState(
        container,
        'No matching entries.',
        () => {
          const s = document.getElementById('db-search-input');
          if (s) s.value = '';
          if (onlyModEl) onlyModEl.checked = false;
          renderDbMasterList();
        }
      );
    } else if (matchedCount > renderedCount) {
      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'btn btn-secondary btn-sm';
      moreBtn.style.margin = '10px auto';
      moreBtn.style.display = 'block';
      moreBtn.textContent = `Show More (${renderedCount} / ${matchedCount})`;
      moreBtn.onclick = () => {
        dbRenderLimit += 150;
        renderDbMasterList(true);
      };
      container.appendChild(moreBtn);
    }

    if (showingLabel) showingLabel.textContent = `Showing ${renderedCount} / ${matchedCount}`;

    const selectedObj = validItems.find(x => x.id === currentDb.selectedId) || validItems[0];
    if (selectedObj) {
      currentDb.selectedId = selectedObj.id;
      if (skipDetailRender !== true) renderDbDetail(selectedObj);
    }
  }

  function getQuickPreviewBadge(item) {
    const meta = decodeEntitySummary(item, currentDb.category);
    if (currentDb.category === 'weapons' || currentDb.category === 'armors') {
      const params = item.params || [];
      const atk = params[2] || 0;
      const def = params[3] || 0;
      const primary = currentDb.category === 'weapons' ? atk : def;
      if (primary === 0 && meta.badgeText) return meta.badgeText.slice(0, 26);
      return currentDb.category === 'weapons' ? `ATK ${atk}` : `DEF ${def}`;
    }
    if (currentDb.category === 'skills') {
      if ((item.mpCost || 0) === 0 && meta.badgeText) return meta.badgeText.slice(0, 26);
      return `${item.mpCost || 0} MP`;
    }
    if (currentDb.category === 'items') {
      const inf = item.consumable === false ? 'INF · ' : '';
      if (meta.badgeText) return inf + meta.badgeText.slice(0, 26);
      return inf + (item.price !== undefined ? `${item.price} G` : '');
    }
    if (currentDb.category === 'enemies') {
      return `${item.exp || 0} EXP · ${item.gold || 0} G`;
    }
    if (currentDb.category === 'classes') {
      const skillsCount = Array.isArray(item.learnings) ? item.learnings.length : 0;
      return `${skillsCount} skills`;
    }
    if (currentDb.category === 'actors') {
      return `Lv ${item.initialLevel || 1}–${item.maxLevel || 99}`;
    }
    return '';
  }

  document.getElementById('db-search-input').oninput = debounceInput(() => renderDbMasterList(), 250);
  const dbFilterMod = document.getElementById('db-filter-modified');
  if (dbFilterMod) dbFilterMod.onchange = () => renderDbMasterList();

  function getEffectValue(item, code, field) {
    if (!Array.isArray(item.effects)) return 0;
    const eff = item.effects.find(e => e && e.code === code && (!e.dataId || e.dataId === 0));
    if (!eff) return 0;
    if (field === 'pct') return Math.round((eff.value1 || 0) * 100);
    if (code === 13) return eff.value1 ?? 0;
    return eff.value2 ?? 0;
  }

  function setEffectValue(item, code, pctVal, flatVal) {
    if (!Array.isArray(item.effects)) item.effects = [];
    let eff = item.effects.find(e => e && e.code === code && (!e.dataId || e.dataId === 0));
    if (!eff) {
      eff = { code: code, dataId: 0, value1: 0, value2: 0 };
      item.effects.push(eff);
    }
    if (code === 13) {
      eff.value1 = Number(pctVal) || 0;
      eff.value2 = 0;
    } else {
      eff.value1 = (Number(pctVal) || 0) / 100;
      eff.value2 = Number(flatVal) || 0;
    }
  }

  function getTraitValue(item, code, dataId, defaultVal = 0) {
    if (!item || !Array.isArray(item.traits)) return defaultVal;
    const t = item.traits.find(x => x && x.code === code && x.dataId === dataId);
    return t ? Number(t.value) : defaultVal;
  }

  function setTraitValue(item, code, dataId, value, removeIfDefault = true, defaultVal = 0) {
    if (!item) return;
    if (!Array.isArray(item.traits)) item.traits = [];
    const numVal = Number(value);
    const idx = item.traits.findIndex(x => x && x.code === code && x.dataId === dataId);
    if (removeIfDefault && (!Number.isFinite(numVal) || Math.abs(numVal - defaultVal) < 1e-6)) {
      if (idx >= 0) item.traits.splice(idx, 1);
      return;
    }
    if (idx >= 0) {
      item.traits[idx].value = numVal;
    } else {
      item.traits.push({ code, dataId, value: numVal });
    }
  }

  function scanNoteTagSchemas(cat, jsonArr) {
    if (!gameData.noteTagSchemas || (cat !== 'weapons' && cat !== 'armors') || !Array.isArray(jsonArr)) return;
    const tagMap = new Map();
    const tagRe = /<([A-Za-z0-9][A-Za-z0-9 _-]{1,40}):\s*([+-]?\d+(?:\.\d+)?)\s*(%)?>/g;
    const priorityRe = /crit|dmg|damage|heal|regen|life\s*steal|drain|absorb|passive|state|weight|eva|hit|counter|reflect|tp|mp|hp|atk|def|mat|mdf|agi|luk|rate|mult|boost|power/i;

    jsonArr.forEach(entry => {
      if (!entry || typeof entry.note !== 'string' || !entry.note) return;
      let m;
      tagRe.lastIndex = 0;
      while ((m = tagRe.exec(entry.note)) !== null) {
        const rawTag = m[1].trim();
        const key = rawTag.toLowerCase();
        const numStr = m[2];
        const hasPct = Boolean(m[3]);
        const hasPlus = numStr.startsWith('+');
        const cur = tagMap.get(key) || {
          key,
          tagName: rawTag,
          count: 0,
          hasPct: false,
          hasPlus: false,
          priority: priorityRe.test(rawTag)
        };
        cur.count += 1;
        if (hasPct) cur.hasPct = true;
        if (hasPlus) cur.hasPlus = true;
        tagMap.set(key, cur);
      }
    });

    const schemas = Array.from(tagMap.values())
      .filter(s => s.priority || s.count >= 2)
      .sort((a, b) => (Number(b.priority) - Number(a.priority)) || (b.count - a.count))
      .slice(0, 16);

    gameData.noteTagSchemas[cat] = schemas;
  }

  function getNoteTagNumber(note, schema) {
    if (typeof note !== 'string' || !note || !schema) return '';
    const esc = schema.tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`<${esc}:\\s*([+-]?\\d+(?:\\.\\d+)?)\\s*%?>`, 'i');
    const m = note.match(re);
    return m ? m[1].replace(/^\+/, '') : '';
  }

  function setNoteTagNumber(note, schema, rawVal) {
    const text = typeof note === 'string' ? note : '';
    const esc = schema.tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`<${esc}:\\s*[+-]?\\d+(?:\\.\\d+)?\\s*%?>`, 'ig');
    const trimmed = String(rawVal == null ? '' : rawVal).trim();
    if (trimmed === '') {
      return text.replace(re, '').replace(/\n{3,}/g, '\n\n').trim();
    }
    const num = Number(trimmed);
    if (!Number.isFinite(num)) return text;
    const sign = (schema.hasPlus && num > 0) ? '+' : '';
    const pct = schema.hasPct ? '%' : '';
    const formatted = `<${schema.tagName}: ${sign}${num}${pct}>`;
    if (re.test(text)) {
      return text.replace(re, formatted);
    }
    return text ? `${text.trimEnd()}\n${formatted}` : formatted;
  }

  function refreshDbDecodedHint(item) {
    const hint = document.getElementById('db-decoded-hint');
    if (!hint || !item) return;
    const summary = decodeEntitySummary(item, currentDb.category);
    hint.textContent = summary.badgeText ? `Decoded: ${summary.badgeText}` : '';
    hint.style.display = summary.badgeText ? '' : 'none';
  }

  function buildEquipTraitsMeta(t) {
    const pNames = ['MHP', 'MMP', 'ATK', 'DEF', 'MAT', 'MDF', 'AGI', 'LUK'];
    const spNames = { 0: 'Aggro Rate', 1: 'Guard Effect', 2: 'Recovery Rate', 3: 'Pharmacology', 4: 'MP Cost Rate', 5: 'TP Charge Rate', 6: 'Physical DMG Rate', 7: 'Magical DMG Rate', 8: 'Floor DMG Rate', 9: 'EXP Rate' };
    const exNames = ['Hit Rate', 'Evasion', 'Crit Rate', 'Crit Evasion', 'Magic Evasion', 'Magic Reflect', 'Counter Attack', 'HP Regen', 'MP Regen', 'TP Regen'];
    const partyNames = ['Half Encounter', 'No Encounter', 'No Surprise', 'Preemptive Up', 'Gold x2', 'Drop x2'];
    if (!t || typeof t !== 'object') return { label: 'Unknown Trait', unit: '', isPct: false, editable: false };
    switch (t.code) {
      case 11: return { label: `Element Rate: ${getElementLabel(t.dataId)}`, unit: '%', isPct: true, editable: true };
      case 13: return { label: `State Resist: ${getStateLabel(t.dataId)}`, unit: '%', isPct: true, editable: true };
      case 14: return { label: `State Immunity: ${getStateLabel(t.dataId)}`, unit: '', isPct: false, editable: false };
      case 21: return { label: `Param Rate: ${pNames[t.dataId] || '#' + t.dataId}`, unit: '%', isPct: true, editable: true };
      case 22: return { label: `${exNames[t.dataId] || 'Ex-Param #' + t.dataId}`, unit: '%', isPct: true, editable: true };
      case 23: return { label: `${spNames[t.dataId] || 'Sp-Param #' + t.dataId}`, unit: '%', isPct: true, editable: true };
      case 31: return { label: `Attack Element: ${getElementLabel(t.dataId)}`, unit: '', isPct: false, editable: false };
      case 32: return { label: `Attack State: ${getStateLabel(t.dataId)}`, unit: '%', isPct: true, editable: true };
      case 34: return { label: 'Attack Times+', unit: 'hits', isPct: false, editable: true };
      case 43: {
        const sk = (gameData.skills && gameData.skills[t.dataId]) ? `${gameData.skills[t.dataId]} (#${t.dataId})` : `Skill #${t.dataId}`;
        return { label: `Add Skill: ${sk}`, unit: '', isPct: false, editable: false };
      }
      case 53: return { label: `Lock Equip: ${getEquipTypeLabel(t.dataId)}`, unit: '', isPct: false, editable: false };
      case 54: return { label: `Seal Equip: ${getEquipTypeLabel(t.dataId)}`, unit: '', isPct: false, editable: false };
      case 55: return { label: t.dataId === 1 ? 'Slot Type: Dual Wield' : `Slot Type #${t.dataId}`, unit: '', isPct: false, editable: false };
      case 61: return { label: 'Action Times+', unit: '%', isPct: true, editable: true };
      case 62: {
        const flags = ['Auto Battle', 'Guard', 'Substitute', 'Preserve TP'];
        return { label: `Special Flag: ${flags[t.dataId] || '#' + t.dataId}`, unit: '', isPct: false, editable: false };
      }
      case 64: return { label: `Party Ability: ${partyNames[t.dataId] || '#' + t.dataId}`, unit: '', isPct: false, editable: false };
      default: return { label: `Trait Code ${t.code} (ID #${t.dataId})`, unit: '', isPct: false, editable: true };
    }
  }

  function renderEquipTraitsHtml(item, cat) {
    const critPct = Math.round(getTraitValue(item, 22, 2, 0) * 100);
    const hitPct = Math.round(getTraitValue(item, 22, 0, 0) * 100);
    const evaPct = Math.round(getTraitValue(item, 22, 1, 0) * 100);
    const hrgPct = Math.round(getTraitValue(item, 22, 7, 0) * 100);
    const mrgPct = Math.round(getTraitValue(item, 22, 8, 0) * 100);
    const recPct = Math.round(getTraitValue(item, 23, 2, 1) * 100);

    const quickKeys = new Set(['22:2', '22:0', '22:1', '22:7', '22:8', '23:2']);
    const traits = Array.isArray(item.traits) ? item.traits : [];
    const activeRows = traits.map((t, idx) => {
      if (!t || quickKeys.has(`${t.code}:${t.dataId}`)) return '';
      const meta = buildEquipTraitsMeta(t);
      const dispVal = meta.isPct ? Math.round((Number(t.value) || 0) * 100) : (Number(t.value) || 0);
      return `
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; background:var(--bg-header); border:1px solid var(--border-color); border-radius:var(--radius-sm); padding:6px 10px;">
          <span style="font-size:0.8rem; color:var(--text-primary); font-weight:500;">${escapeHtml(meta.label)}</span>
          <div style="display:flex; align-items:center; gap:6px;">
            ${meta.editable ? `
              <input type="number" class="stat-input db-trait-row-input" data-trait-idx="${idx}" data-is-pct="${meta.isPct ? '1' : '0'}" value="${escapeHtml(dispVal)}" style="width:78px; padding:4px 6px; font-size:0.82rem;">
              <span style="font-size:0.75rem; color:var(--text-secondary); min-width:22px;">${escapeHtml(meta.unit)}</span>
            ` : ''}
            <button type="button" class="btn btn-secondary btn-sm db-trait-remove" data-trait-idx="${idx}" style="padding:2px 8px; font-size:0.75rem;">×</button>
          </div>
        </div>
      `;
    }).filter(Boolean).join('');

    const schemas = (gameData.noteTagSchemas && gameData.noteTagSchemas[cat]) || [];
    const noteTagFields = schemas.map((s, idx) => {
      const val = getNoteTagNumber(item.note || '', s);
      const unitHint = s.hasPct ? ' (%)' : '';
      return `
        <div class="db-field-box">
          <span class="db-field-label">${escapeHtml(s.tagName)}${unitHint}</span>
          <input type="number" step="any" class="stat-input db-notetag-input" data-tag-idx="${idx}" value="${escapeHtml(val)}" placeholder="None">
        </div>
      `;
    }).join('');

    return `
      <div style="font-size:0.78rem; font-weight:600; color:var(--text-secondary); text-transform:uppercase; letter-spacing:0.04em; margin-top:6px;">Combat &amp; Regen Traits</div>
      <div class="db-field-grid">
        <div class="db-field-box">
          <span class="db-field-label">Crit Rate (%)</span>
          <input type="number" class="stat-input db-quick-trait" data-code="22" data-dataid="2" data-default="0" value="${critPct}">
        </div>
        <div class="db-field-box">
          <span class="db-field-label">Hit Rate (%)</span>
          <input type="number" class="stat-input db-quick-trait" data-code="22" data-dataid="0" data-default="0" value="${hitPct}">
        </div>
        <div class="db-field-box">
          <span class="db-field-label">Evasion (%)</span>
          <input type="number" class="stat-input db-quick-trait" data-code="22" data-dataid="1" data-default="0" value="${evaPct}">
        </div>
        <div class="db-field-box">
          <span class="db-field-label">HP Regen / Turn (%)</span>
          <input type="number" class="stat-input db-quick-trait" data-code="22" data-dataid="7" data-default="0" value="${hrgPct}">
        </div>
        <div class="db-field-box">
          <span class="db-field-label">MP Regen / Turn (%)</span>
          <input type="number" class="stat-input db-quick-trait" data-code="22" data-dataid="8" data-default="0" value="${mrgPct}">
        </div>
        <div class="db-field-box">
          <span class="db-field-label">Recovery Rate (%)</span>
          <input type="number" class="stat-input db-quick-trait" data-code="23" data-dataid="2" data-default="1" value="${recPct}">
        </div>
      </div>

      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-top:8px; flex-wrap:wrap;">
        <span style="font-size:0.78rem; font-weight:600; color:var(--text-secondary); text-transform:uppercase; letter-spacing:0.04em;">Additional Traits (${activeRows ? 'Active' : 'None'})</span>
      </div>
      <div id="db-traits-list" style="display:flex; flex-direction:column; gap:6px;">
        ${activeRows || '<div style="font-size:0.78rem; color:var(--text-secondary); padding:4px 0;">No extra traits on this item.</div>'}
      </div>
      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; background:var(--bg-header); border:1px dashed var(--border-color); border-radius:var(--radius-sm); padding:8px 10px;">
        <select id="db-add-trait-code" class="stat-input" style="font-size:0.8rem; padding:5px 8px; width:auto; min-width:160px;">
          <option value="32">Attack State (%)</option>
          <option value="13">State Resist (%)</option>
          <option value="14">State Immunity</option>
          <option value="11">Element Rate (%)</option>
          <option value="31">Attack Element</option>
          <option value="21">Param Rate (%)</option>
          <option value="34">Attack Times (+Hits)</option>
          <option value="61">Action Times+ (%)</option>
          <option value="23">SP Param Rate (%)</option>
          <option value="43">Add Skill</option>
          <option value="55">Dual Wield</option>
        </select>
        <select id="db-add-trait-target" class="stat-input" style="font-size:0.8rem; padding:5px 8px; width:auto; min-width:150px;"></select>
        <input type="number" id="db-add-trait-val" class="stat-input" value="100" style="width:82px; padding:5px 8px; font-size:0.8rem;">
        <button type="button" id="btn-db-add-trait" class="btn btn-primary btn-sm">+ Add Trait</button>
      </div>

      ${schemas.length > 0 ? `
        <div style="font-size:0.78rem; font-weight:600; color:var(--text-secondary); text-transform:uppercase; letter-spacing:0.04em; margin-top:8px;">Detected Plugin Note Tags</div>
        <div class="db-field-grid">${noteTagFields}</div>
      ` : ''}
    `;
  }

  function bindEquipTraitsEvents(item) {
    const cat = currentDb.category;
    if (cat !== 'weapons' && cat !== 'armors') return;

    document.querySelectorAll('.db-quick-trait').forEach(inp => {
      inp.onchange = () => {
        const code = parseInt(inp.getAttribute('data-code'));
        const dataId = parseInt(inp.getAttribute('data-dataid'));
        const defVal = parseFloat(inp.getAttribute('data-default')) || 0;
        const pct = parseFloat(inp.value);
        const val = Number.isFinite(pct) ? pct / 100 : defVal;
        setTraitValue(item, code, dataId, val, true, defVal);
        markModified(item);
        refreshDbDecodedHint(item);
        renderDbMasterList(true);
      };
    });

    document.querySelectorAll('.db-trait-row-input').forEach(inp => {
      inp.onchange = () => {
        const idx = parseInt(inp.getAttribute('data-trait-idx'));
        const isPct = inp.getAttribute('data-is-pct') === '1';
        if (!Array.isArray(item.traits) || !item.traits[idx]) return;
        const raw = parseFloat(inp.value) || 0;
        item.traits[idx].value = isPct ? (raw / 100) : raw;
        markModified(item);
        refreshDbDecodedHint(item);
        renderDbMasterList(true);
      };
    });

    document.querySelectorAll('.db-trait-remove').forEach(btn => {
      btn.onclick = () => {
        const idx = parseInt(btn.getAttribute('data-trait-idx'));
        if (!Array.isArray(item.traits) || idx < 0 || idx >= item.traits.length) return;
        item.traits.splice(idx, 1);
        markModified(item);
        renderDbDetail(item);
        renderDbMasterList(true);
      };
    });

    const selCode = document.getElementById('db-add-trait-code');
    const selTarget = document.getElementById('db-add-trait-target');
    const inpVal = document.getElementById('db-add-trait-val');
    const btnAdd = document.getElementById('btn-db-add-trait');

    const populateAddTraitTarget = () => {
      if (!selCode || !selTarget || !inpVal) return;
      const code = parseInt(selCode.value);
      const fillMap = (mapObj, fallbackPrefix, maxFallback = 20) => {
        const keys = Object.keys(mapObj || {}).map(Number).filter(n => n > 0).sort((a, b) => a - b);
        if (keys.length > 0) {
          return keys.map(id => `<option value="${id}">#${id} ${escapeHtml(mapObj[id])}</option>`).join('');
        }
        let html = '';
        for (let i = 1; i <= maxFallback; i++) html += `<option value="${i}">${fallbackPrefix} #${i}</option>`;
        return html;
      };

      selTarget.style.display = '';
      inpVal.style.display = '';

      if (code === 32 || code === 13 || code === 14) {
        selTarget.innerHTML = fillMap(gameData.states, 'State');
        if (code === 14) { inpVal.style.display = 'none'; inpVal.value = '1'; }
        else { inpVal.value = code === 13 ? '50' : '100'; }
      } else if (code === 11 || code === 31) {
        selTarget.innerHTML = fillMap(gameData.elements, 'Element', 10);
        if (code === 31) { inpVal.style.display = 'none'; inpVal.value = '1'; }
        else { inpVal.value = '50'; }
      } else if (code === 21) {
        const pNames = ['MHP', 'MMP', 'ATK', 'DEF', 'MAT', 'MDF', 'AGI', 'LUK'];
        selTarget.innerHTML = pNames.map((n, i) => `<option value="${i}">${n}</option>`).join('');
        inpVal.value = '120';
      } else if (code === 23) {
        const spOpts = [[4, 'MP Cost Rate'], [6, 'Physical DMG Rate'], [7, 'Magical DMG Rate'], [9, 'EXP Rate'], [0, 'Aggro Rate'], [1, 'Guard Effect'], [3, 'Pharmacology'], [5, 'TP Charge Rate']];
        selTarget.innerHTML = spOpts.map(([id, nm]) => `<option value="${id}">${nm}</option>`).join('');
        inpVal.value = '100';
      } else if (code === 43) {
        selTarget.innerHTML = fillMap(gameData.skills, 'Skill');
        inpVal.style.display = 'none';
        inpVal.value = '1';
      } else if (code === 34) {
        selTarget.style.display = 'none';
        selTarget.innerHTML = '<option value="0">0</option>';
        inpVal.value = '1';
      } else if (code === 61) {
        selTarget.style.display = 'none';
        selTarget.innerHTML = '<option value="0">0</option>';
        inpVal.value = '100';
      } else if (code === 55) {
        selTarget.style.display = 'none';
        selTarget.innerHTML = '<option value="1">Dual Wield</option>';
        inpVal.style.display = 'none';
        inpVal.value = '1';
      }
    };

    if (selCode) {
      populateAddTraitTarget();
      selCode.onchange = populateAddTraitTarget;
    }

    if (btnAdd && selCode && selTarget && inpVal) {
      btnAdd.onclick = () => {
        const code = parseInt(selCode.value);
        const dataId = parseInt(selTarget.value) || 0;
        const pctCodes = new Set([11, 13, 21, 22, 23, 32, 61]);
        const rawNum = parseFloat(inpVal.value) || 0;
        const value = pctCodes.has(code) ? (rawNum / 100) : rawNum;
        if (!Array.isArray(item.traits)) item.traits = [];
        if (code === 14 || code === 31 || code === 43 || code === 55) {
          const exists = item.traits.some(t => t && t.code === code && t.dataId === dataId);
          if (exists) {
            showToast('Trait already exists on this item.', 'info');
            return;
          }
          item.traits.push({ code, dataId, value: 1 });
        } else {
          item.traits.push({ code, dataId, value });
        }
        markModified(item);
        renderDbDetail(item);
        renderDbMasterList(true);
      };
    }

    const schemas = (gameData.noteTagSchemas && gameData.noteTagSchemas[cat]) || [];
    document.querySelectorAll('.db-notetag-input').forEach(inp => {
      inp.onchange = () => {
        const idx = parseInt(inp.getAttribute('data-tag-idx'));
        const schema = schemas[idx];
        if (!schema) return;
        item.note = setNoteTagNumber(item.note || '', schema, inp.value);
        const noteArea = document.getElementById('detail-note');
        if (noteArea) noteArea.value = item.note;
        markModified(item);
        refreshDbDecodedHint(item);
        renderDbMasterList(true);
      };
    });
  }

  // Render Detail Editor (Right Pane)