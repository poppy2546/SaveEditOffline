  function getActiveSearchInput() {
    if (currentAppMode === 'database') {
      return document.getElementById('db-search-input');
    }
    const activeTab = document.querySelector('.tab-btn.active');
    const tabId = activeTab ? activeTab.getAttribute('data-tab') : '';
    const map = {
      'tab-inventory': 'inventory-search',
      'tab-weapons': 'weapons-search',
      'tab-armors': 'armors-search',
      'tab-variables': 'variables-search',
      'tab-switches': 'switches-search',
      'tab-raw': 'raw-search-input'
    };
    return map[tabId] ? document.getElementById(map[tabId]) : null;
  }

  window.addEventListener('keydown', (e) => {
    const key = (e.key || '').toLowerCase();
    const mod = e.ctrlKey || e.metaKey;

    if (mod && !e.shiftKey && key === 's') {
      e.preventDefault();
      if (currentAppMode === 'save' && currentFile && currentFile.parsedRoot) {
        downloadEditedSave();
      } else if (currentAppMode === 'database' && currentDb && currentDb.items && currentDb.items.length > 0) {
        downloadDatabaseFile();
      }
      return;
    }

    if (e.ctrlKey && e.shiftKey && key === 'g') {
      if (currentAppMode !== 'save' || !currentFile || !currentFile.parsedRoot || currentFile.engine === 'wolf') return;
      e.preventDefault();
      if (typeof currentGodModeHandler === 'function') currentGodModeHandler();
      return;
    }

    const active = document.activeElement;
    const isTyping = active && (
      active.tagName === 'INPUT' ||
      active.tagName === 'TEXTAREA' ||
      active.tagName === 'SELECT' ||
      active.isContentEditable
    );

    if (e.key === '/' && !mod && !e.altKey && !isTyping) {
      const searchEl = getActiveSearchInput();
      if (searchEl) {
        e.preventDefault();
        searchEl.focus();
        if (typeof searchEl.select === 'function') searchEl.select();
      }
      return;
    }

    if (e.key === 'Escape' && active && active.tagName === 'INPUT' && active.type === 'text' && active.value) {
      active.value = '';
      if (typeof active.oninput === 'function') active.oninput({ target: active });
      else if (typeof Event === 'function' && typeof active.dispatchEvent === 'function') {
        active.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
  });

  window.addEventListener('beforeunload', (e) => {
    if (hasUnsavedChanges()) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  // Tab switching in Save Editor
  window.switchTab = (tabId) => {
    document.querySelectorAll('.tab-btn').forEach(b => {
      const isActive = b.getAttribute('data-tab') === tabId;
      b.classList.toggle('active', isActive);
      b.setAttribute('aria-selected', String(isActive));
      b.setAttribute('tabindex', isActive ? '0' : '-1');
    });
    document.querySelectorAll('.section-panel').forEach(p => p.classList.toggle('active', p.id === tabId));
    if (tabId === 'tab-raw') renderRawTable();
  };
  document.querySelectorAll('.tab-btn').forEach(b => b.onclick = () => switchTab(b.getAttribute('data-tab')));
  const navTabList = document.getElementById('main-nav-tabs');
  if (navTabList && typeof navTabList.addEventListener === 'function') {
    navTabList.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Home' && e.key !== 'End') return;
      const tabs = Array.from(navTabList.querySelectorAll('.tab-btn')).filter(b => b.style.display !== 'none');
      if (tabs.length === 0) return;
      const currentIdx = tabs.indexOf(document.activeElement);
      if (currentIdx === -1) return;
      e.preventDefault();
      let nextIdx = currentIdx;
      if (e.key === 'ArrowRight') nextIdx = (currentIdx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') nextIdx = (currentIdx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = tabs.length - 1;
      const targetTab = tabs[nextIdx];
      switchTab(targetTab.getAttribute('data-tab'));
      targetTab.focus();
    });
  }

  // Offline PWA registration & install prompt
  let deferredInstallPrompt = null;
  const btnInstallPwa = document.getElementById('btn-install-pwa');
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (btnInstallPwa) btnInstallPwa.style.display = 'inline-flex';
    });
    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      if (btnInstallPwa) btnInstallPwa.style.display = 'none';
    });
  }
  if (btnInstallPwa) {
    btnInstallPwa.onclick = async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      if (choice && choice.outcome === 'accepted') {
        btnInstallPwa.style.display = 'none';
        showToast('Installed for offline use.', 'success');
      }
      deferredInstallPrompt = null;
    };
  }
  restoreGameDataCache();
  if (
    typeof navigator !== 'undefined' &&
    navigator.serviceWorker &&
    typeof window !== 'undefined' &&
    window.location &&
    (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
