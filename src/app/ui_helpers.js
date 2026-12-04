  let toastTimer = null;
  let toastRemainingMs = 0;
  let toastStartedAt = 0;
  const toastRootEl = document.getElementById('toast');
  function scheduleToastHide(ms) {
    const t = toastRootEl || document.getElementById('toast');
    if (!t) return;
    if (toastTimer) clearTimeout(toastTimer);
    toastRemainingMs = ms;
    toastStartedAt = Date.now();
    toastTimer = setTimeout(() => {
      t.className = 'toast';
      toastTimer = null;
      toastRemainingMs = 0;
    }, ms);
  }
  if (toastRootEl) {
    toastRootEl.onmouseenter = () => {
      if (!toastTimer) return;
      clearTimeout(toastTimer);
      toastTimer = null;
      toastRemainingMs = Math.max(800, toastRemainingMs - (Date.now() - toastStartedAt));
    };
    toastRootEl.onmouseleave = () => {
      if (!toastTimer && toastRootEl.classList.contains('show') && toastRemainingMs > 0) {
        scheduleToastHide(toastRemainingMs);
      }
    };
  }
  function showToast(msg, type = 'info', undoFn = null) {
    const t = toastRootEl || document.getElementById('toast');
    if (!t) return;
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
    if (typeof undoFn === 'function' && typeof document.createElement === 'function') {
      t.textContent = '';
      const span = document.createElement('span');
      span.textContent = msg;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toast-undo';
      btn.textContent = 'Undo';
      btn.onclick = () => {
        if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
        toastRemainingMs = 0;
        t.className = 'toast';
        undoFn();
      };
      t.appendChild(span);
      t.appendChild(btn);
    } else {
      t.textContent = msg;
    }
    t.className = 'toast show ' + type;
    const duration = undoFn ? 6000 : ((type === 'danger' || type === 'error') ? 4500 : (type === 'warn' ? 3500 : 2600));
    scheduleToastHide(duration);
  }

  const activeModalStack = [];
  function openModalOverlay(modal, opts = {}) {
    if (!modal) return () => {};
    if (typeof modal._closeActiveModal === 'function') {
      modal._closeActiveModal(false, true);
    }
    const prevFocus = document.activeElement;
    const triggerEl = opts.triggerEl || null;
    if (triggerEl && typeof triggerEl.setAttribute === 'function') {
      triggerEl.setAttribute('aria-expanded', 'true');
    }
    activeModalStack.push(modal);
    showWithTransition(modal, 'flex');

    const close = (result = false, silent = false) => {
      const idx = activeModalStack.lastIndexOf(modal);
      if (idx !== -1) activeModalStack.splice(idx, 1);
      modal._closeActiveModal = null;
      if (typeof document.removeEventListener === 'function') {
        document.removeEventListener('keydown', onKey);
      }
      modal.onclick = null;
      if (triggerEl && typeof triggerEl.setAttribute === 'function') {
        triggerEl.setAttribute('aria-expanded', 'false');
      }
      closeWithTransition(modal, 125);
      if (!silent && prevFocus && typeof prevFocus.focus === 'function') {
        prevFocus.focus();
      }
      if (!silent && typeof opts.onClose === 'function') {
        opts.onClose(result);
      }
    };

    const onKey = (e) => {
      if (activeModalStack[activeModalStack.length - 1] !== modal) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (typeof e.stopPropagation === 'function') e.stopPropagation();
        close(false);
        return;
      }
      if (e.key === 'Tab') {
        const focusables = modal.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');
        if (!focusables || focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;
        if (e.shiftKey) {
          if (active === first || (typeof modal.contains === 'function' && !modal.contains(active))) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (active === last || (typeof modal.contains === 'function' && !modal.contains(active))) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    modal._closeActiveModal = close;
    if (typeof document.addEventListener === 'function') {
      document.addEventListener('keydown', onKey);
    }
    modal.onclick = (e) => { if (e && e.target === modal) close(false); };
    if (opts.focusEl && typeof opts.focusEl.focus === 'function') {
      opts.focusEl.focus();
    }
    return close;
  }

  function closeModalOverlay(modal, result = false) {
    if (!modal) return;
    if (typeof modal._closeActiveModal === 'function') {
      modal._closeActiveModal(result);
    } else {
      closeWithTransition(modal, 125);
    }
  }

  function openConfirmDialog({ title, message, confirmLabel = 'Confirm', danger = true, onConfirm }) {
    const modal = document.getElementById('studio-confirm-modal');
    if (!modal || typeof document.addEventListener !== 'function') {
      return typeof onConfirm === 'function' ? onConfirm() : undefined;
    }
    const titleEl = document.getElementById('confirm-modal-title');
    const msgEl = document.getElementById('confirm-modal-msg');
    const btnOk = document.getElementById('btn-confirm-ok');
    const btnCancel = document.getElementById('btn-confirm-cancel');

    if (titleEl) titleEl.textContent = title || 'Confirm Action';
    if (msgEl) msgEl.textContent = message || '';
    if (btnOk) {
      btnOk.textContent = confirmLabel;
      btnOk.className = 'btn btn-sm ' + (danger ? 'btn-danger' : 'btn-warn');
    }

    const close = openModalOverlay(modal, {
      focusEl: btnCancel,
      onClose: (confirmed) => {
        if (btnCancel) btnCancel.onclick = null;
        if (btnOk) btnOk.onclick = null;
        if (confirmed && typeof onConfirm === 'function') onConfirm();
      }
    });
    if (btnCancel) btnCancel.onclick = () => close(false);
    if (btnOk) btnOk.onclick = () => close(true);
  }

  const btnOpenHelp = document.getElementById('btn-open-help');
  const helpModalEl = document.getElementById('help-modal');
  const btnHelpClose = document.getElementById('btn-help-close');
  const btnHelpCloseTop = document.getElementById('btn-help-close-top');
  function closeHelpModal() {
    closeModalOverlay(helpModalEl, false);
  }
  function openHelpModal() {
    if (!helpModalEl) return;
    openModalOverlay(helpModalEl, {
      triggerEl: btnOpenHelp,
      focusEl: btnHelpClose || btnHelpCloseTop
    });
  }
  if (btnOpenHelp) btnOpenHelp.onclick = openHelpModal;
  if (btnHelpClose) btnHelpClose.onclick = closeHelpModal;
  if (btnHelpCloseTop) btnHelpCloseTop.onclick = closeHelpModal;

  function formatBytes(b) {
    if (!b) return '0 B';
    const k = 1024, s = ['B','KB','MB'];
    const i = Math.floor(Math.log(b)/Math.log(k));
    return parseFloat((b/Math.pow(k,i)).toFixed(1)) + ' ' + s[i];
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
      .replace(/[\u{E0000}-\u{E007F}]/gu, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function isSafeKey(k) {
    const s = String(k);
    return s !== '__proto__' && s !== 'constructor' && s !== 'prototype';
  }

  function sanitizeDownloadName(name, fallback) {
    const cleaned = String(name || '')
      .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
      .replace(/[\u{E0000}-\u{E007F}]/gu, '')
      .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
      .replace(/^[.\s]+|[.\s]+$/g, '');
    return cleaned || fallback;
  }

  function triggerBlobDownload(blob, fileName, fallback) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = sanitizeDownloadName(fileName, fallback);
    document.body.appendChild(a);
    a.click();
    if (typeof document.body.removeChild === 'function') document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function isDangerousFormula(formula) {
    if (typeof formula !== 'string' || !formula) return false;
    return /\b(require|child_process|process|globalThis|window|document|Function|eval|fetch|XMLHttpRequest|WebSocket|localStorage)\b/i.test(formula);
  }

  function safeJsonStringify(root, space = 2, maxNodes = 250000) {
    const ancestors = [];
    let count = 0;
    return JSON.stringify(root, function(key, val) {
      if (++count > maxNodes) {
        throw new Error('Object graph exceeds safe serialization limit (possible reference amplification attack)');
      }
      if (typeof val === 'object' && val !== null) {
        while (ancestors.length > 0 && ancestors[ancestors.length - 1] !== this) {
          ancestors.pop();
        }
        if (ancestors.includes(val)) return '[Circular]';
        ancestors.push(val);
      }
      return val;
    }, space);
  }

  function getJsonExArray(val, depth = 0) {
    if (!val || depth > 8) return [];
    if (Array.isArray(val)) return val;
    if (typeof val === 'object') {
      if (Array.isArray(val.__table_data__)) return val.__table_data__;
      if (Array.isArray(val['@a'])) return val['@a'];
      if (val['@data'] && typeof val['@data'] === 'object') return getJsonExArray(val['@data'], depth + 1);
      if (val._data && typeof val._data === 'object') return getJsonExArray(val._data, depth + 1);
    }
    return [];
  }

  function getPartyBag(partyObj, baseName) {
    if (!partyObj || typeof partyObj !== 'object') return {};
    const rubyKey = '@' + baseName;
    const mzKey = '_' + baseName;
    if (partyObj[rubyKey] && typeof partyObj[rubyKey] === 'object') return partyObj[rubyKey];
    if (partyObj[mzKey] && typeof partyObj[mzKey] === 'object') return partyObj[mzKey];
    if (partyObj[baseName] && typeof partyObj[baseName] === 'object') return partyObj[baseName];
    return {};
  }

  function ensurePartyBag(partyObj, baseName) {
    if (!partyObj || typeof partyObj !== 'object') return {};
    const rubyKey = '@' + baseName;
    const mzKey = '_' + baseName;
    if (partyObj[rubyKey] && typeof partyObj[rubyKey] === 'object') return partyObj[rubyKey];
    if (partyObj[mzKey] && typeof partyObj[mzKey] === 'object') return partyObj[mzKey];
    if (partyObj[baseName] && typeof partyObj[baseName] === 'object') return partyObj[baseName];
    const isRuby = currentFile.engine === 'ruby' || partyObj.__ruby_class__ || partyObj['@gold'] !== undefined;
    const targetKey = isRuby ? rubyKey : mzKey;
    partyObj[targetKey] = {};
    return partyObj[targetKey];
  }

  function updateSaveHeaderButtons() {
    const hasSave = Boolean(currentFile && currentFile.parsedRoot);
    const ids = ['btn-clear-save', 'btn-revert-save', 'btn-review-download', 'btn-open-diff'];
    ids.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = hasSave ? '' : 'none';
    });
  }

  function updateDbHeaderButtons() {
    const hasAnyDb = Object.keys(dbStore).some(c => dbStore[c] && dbStore[c].items && dbStore[c].items.length > 0);
    const hasCurrentDb = Boolean(currentDb && currentDb.items && currentDb.items.length > 0);
    ['btn-clear-db-header', 'btn-db-download-all'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = hasAnyDb ? '' : 'none';
    });
    const dlBtn = document.getElementById('btn-db-download');
    if (dlBtn) dlBtn.style.display = hasCurrentDb ? '' : 'none';
  }

  // Switch App Modes
  function switchAppMode(mode) {
    const wasNotSave = currentAppMode !== 'save';
    currentAppMode = mode;
    if (mode === 'save') {
      btnModeSave.className = 'mode-btn active';
      btnModeDb.className = 'mode-btn';
      if (appBadgeMode) {
        appBadgeMode.textContent = 'SAVE EDITOR';
        appBadgeMode.className = 'badge-promax';
      }
      if (headerDbActions) headerDbActions.style.display = 'none';
      updateSaveHeaderButtons();
      if (currentFile.parsedRoot) {
        if (wasNotSave) setupVisualEditor();
        uploadSection.style.display = 'none';
        saveEditorScreen.style.display = 'flex';
        dbModderScreen.style.display = 'none';
      } else {
        uploadSection.style.display = 'flex';
        saveEditorScreen.style.display = 'none';
        dbModderScreen.style.display = 'none';
      }
    } else {
      btnModeSave.className = 'mode-btn';
      btnModeDb.className = 'mode-btn active-db';
      if (appBadgeMode) {
        appBadgeMode.textContent = 'DB MODDER';
        appBadgeMode.className = 'badge-promax';
      }
      if (headerDbActions) headerDbActions.style.display = 'flex';
      uploadSection.style.display = 'none';
      saveEditorScreen.style.display = 'none';
      dbModderScreen.style.display = 'flex';
      updateDbSlotBadges();
      renderDbBulkActions();
      renderDbMasterList();
    }
  }
  updateSaveHeaderButtons();
  updateDbHeaderButtons();

  btnModeSave.onclick = () => switchAppMode('save');
  btnModeDb.onclick = () => switchAppMode('database');
  const btnMoreActions = document.getElementById('btn-more-actions');
  const moreActionsMenu = document.getElementById('more-actions-menu');
  function closeMoreActionsMenu() {
    if (moreActionsMenu) moreActionsMenu.classList.remove('open');
    if (btnMoreActions) btnMoreActions.setAttribute('aria-expanded', 'false');
  }
  if (btnMoreActions && moreActionsMenu) {
    btnMoreActions.onclick = (e) => {
      if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
      const willOpen = !moreActionsMenu.classList.contains('open');
      moreActionsMenu.classList.toggle('open', willOpen);
      btnMoreActions.setAttribute('aria-expanded', String(willOpen));
    };
    moreActionsMenu.onclick = (e) => {
      if (e && e.target && e.target.tagName === 'BUTTON') closeMoreActionsMenu();
    };
    if (typeof document.addEventListener === 'function') {
      document.addEventListener('click', (e) => {
        if (!moreActionsMenu.classList.contains('open')) return;
        const wrap = btnMoreActions.parentElement;
        if (wrap && typeof wrap.contains === 'function' && !wrap.contains(e.target)) {
          closeMoreActionsMenu();
        }
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && moreActionsMenu.classList.contains('open')) {
          closeMoreActionsMenu();
          if (typeof btnMoreActions.focus === 'function') btnMoreActions.focus();
        }
      });
    }
  }
  const btnSelectSave = document.getElementById('btn-select-save-file');
  if (btnSelectSave) btnSelectSave.onclick = () => fileInput.click();
  document.getElementById('btn-quick-open-db').onclick = () => {
    switchAppMode('database');
    document.getElementById('btn-open-db-file').click();
  };
