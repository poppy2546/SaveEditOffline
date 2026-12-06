  // -------------------------------------------------------------
  // GAME DATA STORAGE (IndexedDB), FOLDER SCANNER, ICONSET & INLINE PROMPTS
  // -------------------------------------------------------------
  const GD_DB_NAME = 'SaveEditOfflineDB';
  const GD_STORE_NAME = 'gameDataCache';
  const GD_CACHE_KEY = 'latest';
  const GD_INDEX_KEY = 'profiles_index';
  let gdSaveTimer = null;

  const RELEVANT_FOLDER_FILES = new Set([
    'items.json', 'weapons.json', 'armors.json', 'skills.json',
    'enemies.json', 'classes.json', 'actors.json',
    'states.json', 'system.json', 'iconset.png'
  ]);

  function openGameDataDb() {
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    return new Promise((resolve) => {
      try {
        const req = indexedDB.open(GD_DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(GD_STORE_NAME)) {
            db.createObjectStore(GD_STORE_NAME);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (e) {
        resolve(null);
      }
    });
  }

  function applyIconSetUrl(dataUrl) {
    gameData.iconSetUrl = dataUrl || '';
    if (typeof document === 'undefined' || !document.documentElement) return;
    if (gameData.iconSetUrl) {
      document.documentElement.style.setProperty('--rpg-iconset', `url("${gameData.iconSetUrl}")`);
    } else {
      document.documentElement.style.removeProperty('--rpg-iconset');
    }
  }

  function getIconHtml(iconIndex, size = 24) {
    const idx = Number(iconIndex) || 0;
    if (!gameData.iconSetUrl || idx <= 0) return '';
    const col = idx % 16;
    const row = Math.floor(idx / 16);
    const scale = size / 32;
    const bgW = Math.round(512 * scale);
    const posX = -Math.round(col * size);
    const posY = -Math.round(row * size);
    return `<span class="rpg-icon" aria-hidden="true" style="display:inline-block; flex:0 0 auto; width:${size}px; height:${size}px; background-image:var(--rpg-iconset); background-size:${bgW}px auto; background-position:${posX}px ${posY}px; background-repeat:no-repeat; image-rendering:pixelated; vertical-align:middle; border-radius:3px;"></span>`;
  }

  function loadIconSetFile(file) {
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      showToast('IconSet.png exceeds the 25MB safety limit.', 'danger');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result.startsWith('data:image/')) return;
      applyIconSetUrl(result);
      scheduleSaveGameDataCache();
      if (currentFile && currentFile.parsedRoot) setupVisualEditor();
      renderDataFilesStatus();
      showToast(`Loaded icons from ${file.name}`, 'success');
    };
    reader.readAsDataURL(file);
  }

  function extractSaveVersionId(root) {
    if (!root || typeof root !== 'object') return '';
    if (Array.isArray(root)) {
      const sys = root.find(x => x && typeof x === 'object' && x['@version_id'] !== undefined);
      return sys ? String(sys['@version_id']) : '';
    }
    if (root.system && typeof root.system === 'object') {
      const vid = root.system._versionId !== undefined ? root.system._versionId : root.system['@version_id'];
      if (vid !== undefined && vid !== null && vid !== '') return String(vid);
    }
    return '';
  }

  function getActiveProfileKey() {
    if (gameData.versionId) return 'profile_' + gameData.versionId;
    if (currentFile && currentFile.parsedRoot) {
      const svid = extractSaveVersionId(currentFile.parsedRoot);
      if (svid) return 'profile_' + svid;
    }
    return 'default';
  }

  function hasAnyLoadedGameData() {
    if (gameData.iconSetUrl) return true;
    const keys = ['items', 'weapons', 'armors', 'skills', 'states', 'variables', 'switches', 'elements', 'aiTrans'];
    return keys.some(k => gameData[k] && Object.keys(gameData[k]).length > 0);
  }

  function clearAllGameData(refreshUi = true) {
    ['items', 'itemTypes', 'weapons', 'armors', 'skills', 'states', 'elements', 'equipTypes', 'skillTypes', 'weaponTypes', 'armorTypes', 'variables', 'switches', 'aiTrans'].forEach(k => {
      if (gameData[k]) gameData[k] = {};
    });
    ['items', 'weapons', 'armors', 'skills', 'states'].forEach(k => {
      if (gameData.meta && gameData.meta[k]) gameData.meta[k] = {};
      if (gameData.rawArrays && k in gameData.rawArrays) gameData.rawArrays[k] = null;
    });
    if (gameData.noteTagSchemas) {
      gameData.noteTagSchemas.weapons = [];
      gameData.noteTagSchemas.armors = [];
    }
    gameData.versionId = '';
    gameData.gameTitle = '';
    applyIconSetUrl('');
    if (refreshUi) {
      renderDataFilesStatus();
      updateDbRefStatus();
      if (currentFile && currentFile.parsedRoot) setupVisualEditor();
    }
  }

  function idbGet(db, key) {
    return new Promise((resolve) => {
      try {
        const req = db.transaction(GD_STORE_NAME, 'readonly').objectStore(GD_STORE_NAME).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch (e) { resolve(null); }
    });
  }

  function idbPut(db, key, val) {
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(GD_STORE_NAME, 'readwrite');
        tx.objectStore(GD_STORE_NAME).put(val, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (e) { resolve(false); }
    });
  }

  function idbDelete(db, key) {
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(GD_STORE_NAME, 'readwrite');
        tx.objectStore(GD_STORE_NAME).delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (e) { resolve(false); }
    });
  }

  function applyCachedPayload(data) {
    if (!data || typeof data !== 'object') return false;
    let restoredCount = 0;
    gameData.versionId = data.versionId ? String(data.versionId) : '';
    gameData.gameTitle = data.gameTitle ? String(data.gameTitle) : '';
    if (data.systemData && typeof data.systemData === 'object') {
      ['variables', 'switches', 'elements', 'equipTypes', 'skillTypes', 'weaponTypes', 'armorTypes'].forEach(k => {
        if (data.systemData[k] && Object.keys(data.systemData[k]).length > 0) {
          gameData[k] = data.systemData[k];
          restoredCount++;
        }
      });
    }
    if (data.aiTrans && Object.keys(data.aiTrans).length > 0) {
      gameData.aiTrans = data.aiTrans;
    }
    if (data.rawArrays && typeof data.rawArrays === 'object') {
      ['states', 'skills', 'items', 'weapons', 'armors'].forEach(cat => {
        if (Array.isArray(data.rawArrays[cat])) {
          syncGameDataFromArray(cat, data.rawArrays[cat]);
          restoredCount++;
        }
      });
    }
    if (data.iconSetUrl) {
      applyIconSetUrl(data.iconSetUrl);
      restoredCount++;
    }
    if (restoredCount > 0) {
      refreshLoadedGameDataMeta();
      renderDataFilesStatus();
      updateDbRefStatus();
      if (currentFile && currentFile.parsedRoot) setupVisualEditor();
    }
    return restoredCount > 0;
  }

  async function saveGameDataCache() {
    const db = await openGameDataDb();
    if (!db) return;
    const key = getActiveProfileKey();
    const index = (await idbGet(db, GD_INDEX_KEY)) || { activeKey: key, profiles: {} };
    if (!hasAnyLoadedGameData()) {
      delete index.profiles[key];
      if (index.activeKey === key) index.activeKey = Object.keys(index.profiles)[0] || '';
      await idbDelete(db, key);
      await idbPut(db, GD_INDEX_KEY, index);
      renderDataFilesProfiles(index);
      return;
    }
    const payload = {
      versionId: gameData.versionId || '',
      gameTitle: gameData.gameTitle || '',
      rawArrays: {
        items: gameData.rawArrays.items || null,
        weapons: gameData.rawArrays.weapons || null,
        armors: gameData.rawArrays.armors || null,
        skills: gameData.rawArrays.skills || null,
        states: gameData.rawArrays.states || null
      },
      systemData: {
        variables: gameData.variables || {},
        switches: gameData.switches || {},
        elements: gameData.elements || {},
        equipTypes: gameData.equipTypes || {},
        skillTypes: gameData.skillTypes || {},
        weaponTypes: gameData.weaponTypes || {},
        armorTypes: gameData.armorTypes || {}
      },
      aiTrans: gameData.aiTrans || {},
      iconSetUrl: gameData.iconSetUrl || '',
      savedAt: Date.now()
    };
    const itemCount = Object.keys(gameData.items || {}).length + Object.keys(gameData.weapons || {}).length + Object.keys(gameData.armors || {}).length;
    const fallbackTitle = key === 'default' ? 'Default / Unidentified' : `Game #${key.replace('profile_', '').slice(0, 6)}`;
    index.activeKey = key;
    index.profiles[key] = {
      key,
      title: gameData.gameTitle || fallbackTitle,
      versionId: gameData.versionId || '',
      itemCount,
      updatedAt: Date.now()
    };
    await idbPut(db, key, payload);
    await idbPut(db, GD_INDEX_KEY, index);
    renderDataFilesProfiles(index);
  }

  function scheduleSaveGameDataCache() {
    if (typeof indexedDB === 'undefined') return;
    if (gdSaveTimer) clearTimeout(gdSaveTimer);
    gdSaveTimer = setTimeout(() => {
      gdSaveTimer = null;
      saveGameDataCache();
    }, 150);
  }

  async function restoreGameDataCache(targetKey = null) {
    const db = await openGameDataDb();
    if (!db) return false;
    const index = await idbGet(db, GD_INDEX_KEY);
    let key = targetKey || (index && index.activeKey) || '';
    let data = key ? await idbGet(db, key) : null;
    if (!data && !targetKey) {
      data = await idbGet(db, GD_CACHE_KEY);
    }
    const ok = applyCachedPayload(data);
    renderDataFilesProfiles(index);
    return ok;
  }

  async function reconcileGameProfileForSave(root, engine) {
    if (engine === 'renpy' || engine === 'wolf') return;
    const saveVid = extractSaveVersionId(root);
    if (!saveVid) return;
    if (gameData.versionId === saveVid) return;

    const db = await openGameDataDb();
    const targetKey = 'profile_' + saveVid;
    const cached = db ? await idbGet(db, targetKey) : null;
    if (cached) {
      clearAllGameData(false);
      applyCachedPayload(cached);
      const index = await idbGet(db, GD_INDEX_KEY);
      if (index) {
        index.activeKey = targetKey;
        await idbPut(db, GD_INDEX_KEY, index);
        renderDataFilesProfiles(index);
      }
      showToast(`Loaded cached game data (${cached.gameTitle || 'Game #' + saveVid.slice(0, 6)}).`, 'info');
      return;
    }

    const hadOldData = hasAnyLoadedGameData();
    if (hadOldData) {
      clearAllGameData(true);
      showToast('Switched to a different game save — cleared previous game data.', 'info');
    }
    gameData.versionId = saveVid;
  }

  async function renderDataFilesProfiles(cachedIndex = null) {
    if (typeof document === 'undefined') return;
    const sel = document.getElementById('datafiles-profile-select');
    const delBtn = document.getElementById('btn-delete-profile');
    if (!sel) return;
    let index = cachedIndex;
    if (!index) {
      const db = await openGameDataDb();
      index = db ? await idbGet(db, GD_INDEX_KEY) : null;
    }
    const profiles = index && index.profiles ? Object.values(index.profiles) : [];
    if (profiles.length === 0) {
      sel.style.display = 'none';
      if (delBtn) delBtn.style.display = 'none';
      return;
    }
    profiles.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    const activeKey = getActiveProfileKey();
    sel.style.display = 'inline-block';
    if (delBtn) delBtn.style.display = 'inline-block';
    sel.innerHTML = profiles.map(p => `<option value="${escapeHtml(p.key)}"${p.key === activeKey ? ' selected' : ''}>${escapeHtml(p.title)} (${p.itemCount || 0} items)</option>`).join('');
  }

  async function switchGameProfile(key) {
    if (!key) return;
    clearAllGameData(false);
    const ok = await restoreGameDataCache(key);
    const db = await openGameDataDb();
    if (db) {
      const index = await idbGet(db, GD_INDEX_KEY);
      if (index) {
        index.activeKey = key;
        await idbPut(db, GD_INDEX_KEY, index);
        renderDataFilesProfiles(index);
      }
    }
    if (ok) showToast('Switched cached game profile.', 'success');
  }

  async function deleteGameProfile(key) {
    if (!key) return;
    const db = await openGameDataDb();
    if (db) {
      const index = (await idbGet(db, GD_INDEX_KEY)) || { activeKey: '', profiles: {} };
      delete index.profiles[key];
      if (index.activeKey === key) index.activeKey = Object.keys(index.profiles)[0] || '';
      await idbDelete(db, key);
      await idbPut(db, GD_INDEX_KEY, index);
      renderDataFilesProfiles(index);
    }
    if (getActiveProfileKey() === key) clearAllGameData(true);
    showToast('Deleted cached game profile.', 'info');
  }

  function hasDirectoryDrop(dataTransfer) {
    if (!dataTransfer || !dataTransfer.items) return false;
    for (let i = 0; i < dataTransfer.items.length; i++) {
      const item = dataTransfer.items[i];
      if (item && typeof item.webkitGetAsEntry === 'function') {
        const entry = item.webkitGetAsEntry();
        if (entry && entry.isDirectory) return true;
      }
    }
    return false;
  }

  function readAllDirectoryEntries(dirReader) {
    return new Promise((resolve) => {
      const all = [];
      const readNext = () => {
        dirReader.readEntries((entries) => {
          if (!entries || entries.length === 0) resolve(all);
          else {
            all.push(...entries);
            readNext();
          }
        }, () => resolve(all));
      };
      readNext();
    });
  }

  async function collectFilesFromEntry(entry, depth = 0) {
    if (!entry || depth > 5) return [];
    if (entry.isFile) {
      return new Promise((resolve) => {
        entry.file((file) => {
          const lower = (file.name || '').toLowerCase();
          if (depth === 0 || RELEVANT_FOLDER_FILES.has(lower)) resolve([file]);
          else resolve([]);
        }, () => resolve([]));
      });
    }
    if (entry.isDirectory) {
      const lowerName = (entry.name || '').toLowerCase();
      if (lowerName === 'node_modules' || lowerName === '.git' || lowerName === 'audio' || lowerName === 'movies') {
        return [];
      }
      const entries = await readAllDirectoryEntries(entry.createReader());
      const nested = await Promise.all(entries.map(ent => collectFilesFromEntry(ent, depth + 1)));
      return nested.flat();
    }
    return [];
  }

  async function extractFilesFromDropEvent(dataTransfer) {
    if (!dataTransfer || !dataTransfer.items) return Array.from(dataTransfer && dataTransfer.files ? dataTransfer.files : []);
    const entries = [];
    for (let i = 0; i < dataTransfer.items.length; i++) {
      const item = dataTransfer.items[i];
      if (item && typeof item.webkitGetAsEntry === 'function') {
        const ent = item.webkitGetAsEntry();
        if (ent) entries.push(ent);
      }
    }
    if (entries.length === 0) return Array.from(dataTransfer.files || []);
    const collected = await Promise.all(entries.map(ent => collectFilesFromEntry(ent, 0)));
    return collected.flat();
  }

  function filterFolderFiles(fileList) {
    return Array.from(fileList || []).filter(f => RELEVANT_FOLDER_FILES.has((f.name || '').toLowerCase()));
  }

  function pickGameFolder(onFiles) {
    if (typeof document === 'undefined') return;
    let dirInput = document.getElementById('hidden-folder-picker');
    if (!dirInput) {
      dirInput = document.createElement('input');
      dirInput.type = 'file';
      dirInput.id = 'hidden-folder-picker';
      dirInput.multiple = true;
      dirInput.setAttribute('webkitdirectory', '');
      dirInput.setAttribute('directory', '');
      dirInput.style.display = 'none';
      document.body.appendChild(dirInput);
    }
    dirInput.onchange = (e) => {
      const matched = filterFolderFiles(e.target.files);
      dirInput.value = '';
      if (matched.length === 0) {
        showToast('No RPG Maker data JSONs or IconSet.png found in that folder.', 'warn');
        return;
      }
      onFiles(matched);
    };
    dirInput.click();
  }

  function pickRefFiles(onFiles) {
    if (typeof document === 'undefined') return;
    let fileInputEl = document.getElementById('hidden-ref-file-picker');
    if (!fileInputEl) {
      fileInputEl = document.createElement('input');
      fileInputEl.type = 'file';
      fileInputEl.id = 'hidden-ref-file-picker';
      fileInputEl.multiple = true;
      fileInputEl.accept = '.json,.png';
      fileInputEl.style.display = 'none';
      document.body.appendChild(fileInputEl);
    }
    fileInputEl.onchange = (e) => {
      const files = Array.from(e.target.files || []);
      fileInputEl.value = '';
      if (files.length > 0) onFiles(files);
    };
    fileInputEl.click();
  }

  function isRpgMakerSaveEngine() {
    const eng = currentFile && currentFile.engine;
    return eng !== 'renpy' && eng !== 'wolf';
  }

  function buildMissingDbBannerHtml(fileLabel, descText) {
    return `
      <div class="missing-db-prompt" style="grid-column:1 / -1; background:var(--bg-header); border:1px dashed var(--accent-amber); border-radius:var(--radius-md); padding:10px 14px; display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; margin-bottom:6px;">
        <div style="font-size:0.82rem; color:var(--text-secondary);">
          <strong style="color:var(--accent-amber);">Raw IDs only:</strong> Load <code style="color:var(--text-primary);">${escapeHtml(fileLabel)}</code> (or drop your game folder) ${escapeHtml(descText)}
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm btn-prompt-folder">Select Game Folder</button>
          <button type="button" class="btn btn-secondary btn-sm btn-prompt-files">Load ${escapeHtml(fileLabel)}</button>
        </div>
      </div>
    `;
  }

  function bindMissingDbPromptEvents(rootEl) {
    if (!rootEl) return;
    const folderBtn = rootEl.querySelector('.btn-prompt-folder');
    const filesBtn = rootEl.querySelector('.btn-prompt-files');
    if (folderBtn) folderBtn.onclick = () => pickGameFolder(handleDataFiles);
    if (filesBtn) filesBtn.onclick = () => pickRefFiles(handleDataFiles);
  }
