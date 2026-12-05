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
    const batch = createBatchContainer(tbody);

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
      batch.node.appendChild(tr);
    });
    batch.flush();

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
