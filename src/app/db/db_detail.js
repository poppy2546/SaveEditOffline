  function renderDbDetail(item) {
    const container = document.getElementById('db-detail-container');
    if (!item) return;

    const cat = currentDb.category;
    const summary = decodeEntitySummary(item, cat);
    let specificHtml = '';

    if (cat === 'weapons' || cat === 'armors') {
      const paramLabels = [
        'MHP (Max HP)', 'MMP (Max MP)', 'ATK (Attack)', 'DEF (Defense)',
        'MAT (Magic Attack)', 'MDF (Magic Defense)', 'AGI (Agility)', 'LUK (Luck)'
      ];
      const p = item.params || [0,0,0,0,0,0,0,0];
      let paramInputs = '';
      paramLabels.forEach((label, i) => {
        paramInputs += `
          <div class="db-field-box">
            <span class="db-field-label">${label}</span>
            <input type="number" class="stat-input db-stat-input" data-idx="${i}" value="${escapeHtml(p[i]||0)}">
          </div>
        `;
      });

      specificHtml = `
        <div class="preset-bar">
          <span style="font-weight:600; color:var(--text-secondary); font-size:0.76rem; text-transform:uppercase; letter-spacing:0.03em;">Quick Presets:</span>
          <button class="btn btn-gold btn-sm" id="btn-db-god-weapon" type="button">${cat==='weapons'?'Max Weapon (ATK/MAT 9999)':'Max Armor (DEF 9999 / MHP 99999)'}</button>
          <button class="btn btn-secondary btn-sm" id="btn-db-free-price" type="button">Price 0 G</button>
          <button class="btn btn-secondary btn-sm" id="btn-db-zero-weight" type="button">Zero Weight [0W]</button>
        </div>

        <div style="font-size:0.78rem; font-weight:600; color:var(--text-secondary); text-transform:uppercase; letter-spacing:0.04em; margin-top:4px;">Equipment Parameters</div>
        <div class="db-field-grid">${paramInputs}</div>
        ${renderEquipTraitsHtml(item, cat)}
      `;
    } else if (cat === 'items') {
      const dmg = item.damage || {};
      const hpPct = getEffectValue(item, 11, 'pct');
      const hpFlat = getEffectValue(item, 11, 'flat');
      const mpPct = getEffectValue(item, 12, 'pct');
      const mpFlat = getEffectValue(item, 12, 'flat');
      const tpEff = getEffectValue(item, 13, 'flat');

      specificHtml = `
        <div class="preset-bar">
          <span style="font-weight:600; color:var(--text-secondary); font-size:0.76rem; text-transform:uppercase; letter-spacing:0.03em;">Quick Presets:</span>
          <button class="btn btn-primary btn-sm" id="btn-db-make-infinite" type="button">Non-Consumable (Infinite)</button>
          <button class="btn btn-secondary btn-sm" id="btn-db-free-price" type="button">Price 0 G</button>
          <button class="btn btn-gold btn-sm" id="btn-db-full-heal-item" type="button">Full HP/MP Recovery (100%)</button>
          <button class="btn btn-secondary btn-sm" id="btn-db-max-tp-item" type="button">+100 TP/AP Gain</button>
          <button class="btn btn-secondary btn-sm" id="btn-db-zero-weight" type="button">Zero Weight [0W]</button>
        </div>

        <div class="db-field-grid">
          <div class="db-field-box">
            <span class="db-field-label">Consumable</span>
            <div style="display:flex; align-items:center; gap:10px; margin-top:4px;">
              <label class="toggle-switch">
                <input type="checkbox" id="item-consumable" ${item.consumable?'checked':''}>
                <span class="slider"></span>
              </label>
              <span style="font-size:0.8rem; color:${item.consumable ? 'var(--text-secondary)' : 'var(--accent-sage-bright); font-weight:600'};">
                ${item.consumable ? 'Yes (Depletes on use)' : 'No (Infinite use)'}
              </span>
            </div>
          </div>

          <div class="db-field-box">
            <span class="db-field-label">Target Scope</span>
            <select id="item-scope" class="stat-input" style="font-size:0.84rem; padding:6px;">
              <option value="1" ${item.scope===1?'selected':''}>One Enemy</option>
              <option value="2" ${item.scope===2?'selected':''}>All Enemies</option>
              <option value="7" ${item.scope===7?'selected':''}>One Ally</option>
              <option value="8" ${item.scope===8?'selected':''}>All Allies (Party)</option>
              <option value="9" ${item.scope===9?'selected':''}>One Dead Ally (Revive)</option>
              <option value="11" ${item.scope===11?'selected':''}>The User</option>
              <option value="0" ${item.scope===0?'selected':''}>None</option>
            </select>
          </div>

          <div class="db-field-box">
            <span class="db-field-label">Repeats</span>
            <input type="number" class="stat-input" id="item-repeats" value="${escapeHtml(item.repeats || 1)}" min="1" max="99">
          </div>

          <div class="db-field-box">
            <span class="db-field-label">TP Gain on Use</span>
            <input type="number" class="stat-input" id="item-tp-gain" value="${escapeHtml(item.tpGain || 0)}">
          </div>
        </div>

        <div style="font-size:0.78rem; font-weight:600; color:var(--text-secondary); text-transform:uppercase; letter-spacing:0.04em; margin-top:4px;">Recovery &amp; Formula Effects</div>
        <div class="db-field-grid">
          <div class="db-field-box">
            <span class="db-field-label">HP Recovery (%) + Flat</span>
            <div style="display:flex; gap:6px; align-items:center;">
              <input type="number" class="stat-input" id="item-eff-hp-pct" value="${escapeHtml(hpPct)}" placeholder="%" title="HP Recovery Percentage" style="width:50%;">
              <span style="color:var(--text-secondary); font-size:0.78rem;">% +</span>
              <input type="number" class="stat-input" id="item-eff-hp-flat" value="${escapeHtml(hpFlat)}" placeholder="Flat" title="Flat HP Recovery" style="width:50%;">
            </div>
          </div>

          <div class="db-field-box">
            <span class="db-field-label">MP Recovery (%) + Flat</span>
            <div style="display:flex; gap:6px; align-items:center;">
              <input type="number" class="stat-input" id="item-eff-mp-pct" value="${escapeHtml(mpPct)}" placeholder="%" title="MP Recovery Percentage" style="width:50%;">
              <span style="color:var(--text-secondary); font-size:0.78rem;">% +</span>
              <input type="number" class="stat-input" id="item-eff-mp-flat" value="${escapeHtml(mpFlat)}" placeholder="Flat" title="Flat MP Recovery" style="width:50%;">
            </div>
          </div>

          <div class="db-field-box">
            <span class="db-field-label">Effect TP Gain</span>
            <input type="number" class="stat-input" id="item-eff-tp" value="${escapeHtml(tpEff)}">
          </div>

          <div class="db-field-box">
            <span class="db-field-label">Damage / Recovery Formula</span>
            <input type="text" class="stat-input" id="item-formula" value="${escapeHtml(dmg.formula || '0')}" placeholder="e.g. 200 + b.mhp * 0.2">
          </div>
        </div>
      `;
    } else if (cat === 'skills') {
      const dmg = item.damage || {};
      specificHtml = `
        <div class="preset-bar">
          <span style="font-weight:600; color:var(--text-secondary); font-size:0.76rem; text-transform:uppercase; letter-spacing:0.03em;">Quick Presets:</span>
          <button class="btn btn-primary btn-sm" id="btn-db-free-mp" type="button">0 MP / 0 TP Cost</button>
          <button class="btn btn-gold btn-sm" id="btn-db-instakill" type="button">99,999 Damage Formula</button>
        </div>

        <div class="db-field-grid">
          <div class="db-field-box">
            <span class="db-field-label">MP Cost</span>
            <input type="number" class="stat-input" id="skill-mp-cost" value="${escapeHtml(item.mpCost || 0)}">
          </div>
          <div class="db-field-box">
            <span class="db-field-label">TP Cost</span>
            <input type="number" class="stat-input" id="skill-tp-cost" value="${escapeHtml(item.tpCost || 0)}">
          </div>
          <div class="db-field-box">
            <span class="db-field-label">Allow Critical Hits</span>
            <label class="toggle-switch" style="margin-top:4px;">
              <input type="checkbox" id="skill-critical" ${dmg.critical?'checked':''}>
              <span class="slider"></span>
            </label>
          </div>
          <div class="db-field-box">
            <span class="db-field-label">Hit Type</span>
            <select id="skill-hit-type" class="stat-input" style="font-size:0.84rem; padding:6px;">
              <option value="0" ${item.hitType===0?'selected':''}>Certain Hit (100%)</option>
              <option value="1" ${item.hitType===1?'selected':''}>Physical Attack</option>
              <option value="2" ${item.hitType===2?'selected':''}>Magical Attack</option>
            </select>
          </div>
          <div class="db-field-box">
            <span class="db-field-label">Repeats</span>
            <input type="number" class="stat-input" id="skill-repeats" value="${escapeHtml(item.repeats || 1)}" min="1" max="99">
          </div>
          <div class="db-field-box">
            <span class="db-field-label">TP Gain</span>
            <input type="number" class="stat-input" id="skill-tp-gain" value="${escapeHtml(item.tpGain || 0)}">
          </div>
          <div class="db-field-box" style="grid-column: 1 / -1;">
            <span class="db-field-label">Damage Formula</span>
            <input type="text" class="stat-input" id="skill-formula" value="${escapeHtml(dmg.formula || '')}" placeholder="e.g. a.atk * 4 - b.def * 2">
          </div>
        </div>
      `;
    } else if (cat === 'enemies') {
      const paramLabels = [
        'MHP (Max HP)', 'MMP (Max MP)', 'ATK (Attack)', 'DEF (Defense)',
        'MAT (Magic Attack)', 'MDF (Magic Defense)', 'AGI (Agility)', 'LUK (Luck)'
      ];
      const p = (Array.isArray(item.params) && !Array.isArray(item.params[0])) ? item.params : [0,0,0,0,0,0,0,0];
      let paramInputs = '';
      paramLabels.forEach((label, i) => {
        paramInputs += `
          <div class="db-field-box">
            <span class="db-field-label">${label}</span>
            <input type="number" class="stat-input db-stat-input" data-idx="${i}" value="${escapeHtml(p[i]||0)}">
          </div>
        `;
      });
      specificHtml = `
        <div class="preset-bar">
          <span style="font-weight:600; color:var(--text-secondary); font-size:0.76rem; text-transform:uppercase;">Quick Presets:</span>
          <button class="btn btn-gold btn-sm" id="btn-enemy-100-drop" type="button">100% Drop Rate</button>
          <button class="btn btn-primary btn-sm" id="btn-enemy-1hp" type="button">Set HP to 1 (Easy Boss)</button>
        </div>
        <div class="db-field-grid">
          <div class="db-field-box">
            <span class="db-field-label">EXP Reward</span>
            <input type="number" class="stat-input" id="enemy-exp" value="${escapeHtml(item.exp || 0)}">
          </div>
          <div class="db-field-box">
            <span class="db-field-label">Gold Reward</span>
            <input type="number" class="stat-input" id="enemy-gold" value="${escapeHtml(item.gold || 0)}">
          </div>
        </div>
        <div class="db-field-grid">${paramInputs}</div>
      `;
    } else if (cat === 'classes') {
      const expP = Array.isArray(item.expParams) ? item.expParams : [30, 20, 30, 30];
      specificHtml = `
        <div class="preset-bar">
          <span style="font-weight:600; color:var(--text-secondary); font-size:0.76rem; text-transform:uppercase;">Quick Presets:</span>
          <button class="btn btn-gold btn-sm" id="btn-class-fast-exp" type="button">Fast Leveling Curve</button>
          <button class="btn btn-primary btn-sm" id="btn-class-lv1-skills" type="button">Unlock All Class Skills at Lv 1</button>
          <button class="btn btn-secondary btn-sm" id="btn-class-2x-curve" type="button">Boost Lv1–99 Stat Growth (2x)</button>
        </div>
        <div class="db-field-grid">
          <div class="db-field-box">
            <span class="db-field-label">EXP Basis (Lower = Faster Leveling)</span>
            <input type="number" class="stat-input" id="class-exp-basis" value="${escapeHtml(expP[0] || 30)}">
          </div>
        </div>
      `;
    } else if (cat === 'actors') {
      specificHtml = `
        <div class="preset-bar">
          <span style="font-weight:600; color:var(--text-secondary); font-size:0.76rem; text-transform:uppercase;">Quick Presets:</span>
          <button class="btn btn-gold btn-sm" id="btn-actor-cap-999" type="button">Max Level Cap 999</button>
          <button class="btn btn-primary btn-sm" id="btn-actor-init-99" type="button">Initial Level 99</button>
        </div>
        <div class="db-field-grid">
          <div class="db-field-box">
            <span class="db-field-label">Initial Level</span>
            <input type="number" class="stat-input" id="actor-init-lvl" value="${escapeHtml(item.initialLevel || 1)}">
          </div>
          <div class="db-field-box">
            <span class="db-field-label">Max Level Cap</span>
            <input type="number" class="stat-input" id="actor-max-lvl" value="${escapeHtml(item.maxLevel || 99)}">
          </div>
          <div class="db-field-box">
            <span class="db-field-label">Nickname</span>
            <input type="text" class="stat-input" id="actor-nickname" value="${escapeHtml(item.nickname || '')}">
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="db-item-header">
        <div class="db-item-title-group">
          <div class="db-icon-box">${getCategoryIcon(cat)}</div>
          <input type="text" class="db-name-input" id="detail-name" value="${escapeHtml(item.name || '')}" placeholder="Entry Name">
          <span class="meta-pill" style="color:var(--accent-sand);">ID #${escapeHtml(item.id)}</span>
        </div>
        <div style="display:flex; align-items:center; gap:8px;">
          ${item.price !== undefined ? `
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="font-size:0.78rem; color:var(--text-secondary); font-weight:600; text-transform:uppercase;">Price</span>
              <input type="number" class="stat-input" id="detail-price" value="${escapeHtml(item.price)}" style="width:110px; padding:5px 8px;">
            </div>
          ` : ''}
        </div>
      </div>

      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap:12px;">
        <div class="db-field-box">
          <span class="db-field-label">Description</span>
          <textarea class="db-textarea" id="detail-desc">${escapeHtml(item.description || '')}</textarea>
        </div>
        <div class="db-field-box">
          <span class="db-field-label">Note Tags (e.g. &lt;Weight: 0&gt;)</span>
          <textarea class="db-textarea" id="detail-note" style="font-family:var(--font-mono);" placeholder="RPG Maker Note tags...">${escapeHtml(item.note || '')}</textarea>
        </div>
      </div>

      <div id="db-decoded-hint" style="background:var(--bg-header); border:1px solid ${summary.isDummy ? 'var(--accent-amber)' : 'var(--accent-sage)'}; border-radius:var(--radius-sm); padding:9px 12px; font-size:0.78rem; color:${summary.isDummy ? 'var(--accent-amber)' : 'var(--accent-sage-bright)'}; font-weight:600; font-family:var(--font-mono); ${summary.badgeText ? '' : 'display:none;'}">${summary.badgeText ? 'Decoded: ' + escapeHtml(summary.badgeText) : ''}</div>

      ${specificHtml}

      <div style="display:flex; justify-content:space-between; align-items:center; margin-top:auto; padding-top:16px; border-top:1px solid var(--border-color); flex-wrap:wrap; gap:10px;">
        <button class="btn btn-secondary btn-sm" id="btn-db-revert-item" type="button">Revert Entry (#${escapeHtml(item.id)})</button>
        <div style="display:flex; gap:8px;">
          <button class="btn btn-secondary btn-sm" id="btn-detail-save-disk" type="button">Save to Disk</button>
          <button class="btn btn-primary btn-sm" id="btn-detail-download" type="button">Download ${escapeHtml(currentDb.fileName)}</button>
        </div>
      </div>
    `;

    bindDetailEvents(item);
  }

  function getCategoryIcon(cat) {
    if (cat === 'weapons') return 'WPN';
    if (cat === 'armors') return 'ARM';
    if (cat === 'items') return 'ITM';
    if (cat === 'skills') return 'SKL';
    if (cat === 'enemies') return 'ENM';
    if (cat === 'classes') return 'CLS';
    if (cat === 'actors') return 'ACT';
    return 'DB';
  }

  function syncDbEntryMeta(cat, entry) {
    if (!cat || !entry || !entry.id || !isSafeKey(entry.id)) return;
    if (gameData[cat]) {
      if (entry.name) gameData[cat][entry.id] = entry.name;
      else delete gameData[cat][entry.id];
    }
    if (cat === 'items' && gameData.itemTypes) {
      if (entry.name) gameData.itemTypes[entry.id] = isKeyOrEventItem(entry) ? 2 : (entry.itypeId || 1);
      else delete gameData.itemTypes[entry.id];
    }
    if (gameData.meta && gameData.meta[cat]) {
      if (entry.name) gameData.meta[cat][entry.id] = decodeEntitySummary(entry, cat);
      else delete gameData.meta[cat][entry.id];
    }
    if (cat === 'skills') {
      ['items', 'weapons', 'armors'].forEach(c => {
        if (gameData.rawArrays && Array.isArray(gameData.rawArrays[c])) syncGameDataFromArray(c, gameData.rawArrays[c]);
      });
    }
  }

  function markModified(item) {
    currentDb.modifiedIds.add(item.id);
    syncDbEntryMeta(currentDb.category, item);
    if (currentFile && currentFile.parsedRoot) setupVisualEditor();
    document.querySelectorAll('.db-list-row').forEach(row => {
      if (row.querySelector('.db-row-id') && row.querySelector('.db-row-id').textContent === `#${item.id}`) {
        row.classList.add('is-modified');
      }
    });
    updateDbSlotBadges();
  }
