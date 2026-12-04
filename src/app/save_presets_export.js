  const dataDropzone = document.getElementById('data-dropzone');
  const dataFileInput = document.getElementById('data-file-input');
  function handleDataFiles(files) {
    Array.from(files).forEach(file => {
      if (file && file.size > 50 * 1024 * 1024) {
        showToast('File exceeds the 50MB safety limit.', 'danger');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const json = JSON.parse(reader.result);
          if (Array.isArray(json)) {
            if (isStatesJson(file.name, json)) {
              syncGameDataFromArray('states', json);
              refreshLoadedGameDataMeta();
            } else {
              const cat = detectDbCategory(file.name, json);
              if (!cat || !gameData[cat]) {
                showToast(`Skipped ${file.name}: Unsupported reference data file.`, 'warn');
                return;
              }
              syncGameDataFromArray(cat, json);
              if (cat === 'weapons' || cat === 'armors') scanNoteTagSchemas(cat, json);
              if (cat === 'skills') refreshLoadedGameDataMeta();
            }
          } else if (applySystemJsonData(json)) {
            refreshLoadedGameDataMeta();
          } else if (isTranslationMapObject(json)) {
            applyTranslationMapJson(file.name, json);
            return;
          } else {
            showToast(`Skipped ${file.name}: Unsupported reference data file.`, 'warn');
            return;
          }
          setupVisualEditor();
          renderDataFilesStatus();
          updateDbRefStatus();
          showToast(`Loaded names from ${file.name}`, 'success');
        } catch(e) {
          showToast(`Invalid JSON in ${file.name}`, 'danger');
        }
      };
      reader.readAsText(file);
    });
  }
  const hasBrowserAi = typeof window !== 'undefined' && Boolean(window.Translator);
  const btnTranslateJp = document.getElementById('btn-translate-jp');
  if (btnTranslateJp) {
    btnTranslateJp.onclick = runOfflineJpTranslationHelper;
    btnTranslateJp.style.display = hasBrowserAi ? '' : 'none';
  }
  const btnDbTranslateJp = document.getElementById('btn-db-translate-jp');
  if (btnDbTranslateJp) {
    btnDbTranslateJp.onclick = runOfflineJpTranslationHelper;
    btnDbTranslateJp.style.display = hasBrowserAi ? '' : 'none';
  }
  if (dataDropzone && dataFileInput) {
    dataDropzone.onclick = () => dataFileInput.click();
    dataDropzone.ondragover = (e) => { e.preventDefault(); dataDropzone.classList.add('drag-over'); };
    dataDropzone.ondragleave = () => { dataDropzone.classList.remove('drag-over'); };
    dataDropzone.ondrop = (e) => {
      e.preventDefault();
      e.stopPropagation();
      dataDropzone.classList.remove('drag-over');
      if (e.dataTransfer && e.dataTransfer.files) handleDataFiles(e.dataTransfer.files);
    };
    dataFileInput.onchange = (e) => {
      if (e.target.files) {
        handleDataFiles(e.target.files);
        dataFileInput.value = '';
      }
    };
  }

  // Save Export & Diff Review Modal
  const chkAutoBackupEl = document.getElementById('chk-auto-backup');
  if (chkAutoBackupEl) chkAutoBackupEl.checked = true;

  function formatDiffVal(v) {
    if (v === undefined) return '(none)';
    if (v === null) return 'null';
    if (v instanceof Uint8Array) return `Uint8Array(${v.length})`;
    if (typeof v === 'object') {
      try {
        const s = JSON.stringify(v);
        return s.length > 60 ? s.slice(0, 57) + '...' : s;
      } catch (_) {
        return '[Object]';
      }
    }
    const s = String(v);
    return s.length > 60 ? s.slice(0, 57) + '...' : s;
  }

  function cloneDiffValue(v) {
    if (v === null || v === undefined || typeof v !== 'object') return v;
    if (v instanceof Uint8Array) return new Uint8Array(v);
    try { return JSON.parse(JSON.stringify(v)); } catch (_) { return v; }
  }

  function revertSingleDiffPath(pathTokens, beforeVal, diffType) {
    if (!currentFile || !currentFile.parsedRoot || !Array.isArray(pathTokens) || pathTokens.length === 0) return;
    let target = currentFile.parsedRoot;
    for (let i = 0; i < pathTokens.length - 1; i++) {
      if (target === null || typeof target !== 'object') return;
      target = target[pathTokens[i]];
    }
    if (target === null || typeof target !== 'object') return;
    const lastKey = pathTokens[pathTokens.length - 1];
    if (diffType === 'added') {
      if (Array.isArray(target) && typeof lastKey === 'number') {
        target.splice(lastKey, 1);
      } else {
        delete target[lastKey];
      }
    } else {
      target[lastKey] = cloneDiffValue(beforeVal);
    }
    flatEntries = flattenObject(currentFile.parsedRoot).map((item, idx) => ({ ...item, id: idx }));
    setupVisualEditor();
    renderRawTable();
    renderDiffModal();
    showToast('Reverted ' + pathTokens.join('.'), 'info');
  }

  function closeDiffModal() {
    const modal = document.getElementById('diff-modal');
    if (modal) {
      closeModalOverlay(modal, false);
    }
  }

  function renderDiffModal() {
    if (!currentFile || !currentFile.parsedRoot) return;
    const summaryEl = document.getElementById('diff-modal-summary');
    const valEl = document.getElementById('diff-modal-validation');
    const tbody = document.getElementById('diff-modal-tbody');
    const dlBtn = document.getElementById('btn-modal-download');

    const diffs = currentFile.originalRoot
      ? SaveFormats.computeSaveDiff(currentFile.originalRoot, currentFile.parsedRoot, 500)
      : [];
    const validation = SaveFormats.validateSaveData(currentFile.parsedRoot, currentFile.format, currentFile.engine);

    if (summaryEl) {
      const parts = [`${diffs.length} change${diffs.length === 1 ? '' : 's'}`];
      if (validation.errors.length > 0) parts.push(`${validation.errors.length} error${validation.errors.length === 1 ? '' : 's'}`);
      if (validation.warnings.length > 0) parts.push(`${validation.warnings.length} warning${validation.warnings.length === 1 ? '' : 's'}`);
      summaryEl.textContent = parts.join(' · ');
    }

    if (valEl) {
      if (validation.errors.length === 0 && validation.warnings.length === 0) {
        valEl.style.display = 'none';
        valEl.innerHTML = '';
      } else {
        valEl.style.display = 'flex';
        let html = '';
        if (validation.errors.length > 0) {
          html += '<div class="diff-validation-box diff-validation-errors"><strong>Validation Errors (export blocked):</strong>' +
            validation.errors.map(e => `<div>• ${escapeHtml(e)}</div>`).join('') + '</div>';
        }
        if (validation.warnings.length > 0) {
          html += '<div class="diff-validation-box diff-validation-warnings"><strong>Warnings:</strong>' +
            validation.warnings.map(w => `<div>• ${escapeHtml(w)}</div>`).join('') + '</div>';
        }
        valEl.innerHTML = html;
      }
    }

    if (dlBtn) {
      dlBtn.disabled = validation.errors.length > 0;
    }

    if (tbody) {
      tbody.innerHTML = '';
      if (diffs.length === 0) {
        const tr = document.createElement('tr');
        tr.innerHTML = '<td colspan="5" style="text-align:center; color:var(--text-secondary); padding:18px;">No changes from original save file.</td>';
        tbody.appendChild(tr);
      } else {
        diffs.forEach((d) => {
          const tr = document.createElement('tr');
          const badgeCls = d.type === 'added' ? 'diff-badge-added' : (d.type === 'removed' ? 'diff-badge-removed' : 'diff-badge-changed');
          tr.innerHTML = `<td class="diff-path">${escapeHtml(d.path)}</td>` +
            `<td><span class="diff-badge ${badgeCls}">${escapeHtml(d.type)}</span></td>` +
            `<td class="diff-val diff-val-before" title="${escapeHtml(formatDiffVal(d.before))}">${escapeHtml(formatDiffVal(d.before))}</td>` +
            `<td class="diff-val diff-val-after" title="${escapeHtml(formatDiffVal(d.after))}">${escapeHtml(formatDiffVal(d.after))}</td>`;
          const tdAction = document.createElement('td');
          const revBtn = document.createElement('button');
          revBtn.type = 'button';
          revBtn.className = 'btn btn-secondary btn-sm';
          revBtn.textContent = 'Revert';
          revBtn.onclick = () => revertSingleDiffPath(d.pathTokens, d.before, d.type);
          tdAction.appendChild(revBtn);
          tr.appendChild(tdAction);
          tbody.appendChild(tr);
        });
      }
    }
  }

  function openDiffModal() {
    if (!currentFile || !currentFile.parsedRoot) {
      showToast('No save file loaded.', 'warn');
      return;
    }
    renderDiffModal();
    const modal = document.getElementById('diff-modal');
    const dlBtn = document.getElementById('btn-modal-download');
    const cancelBtn = document.getElementById('btn-modal-cancel');
    if (modal) {
      openModalOverlay(modal, {
        triggerEl: document.getElementById('btn-open-diff'),
        focusEl: (dlBtn && !dlBtn.disabled) ? dlBtn : cancelBtn
      });
    }
  }

  async function downloadEditedSave() {
    if (!currentFile || !currentFile.parsedRoot) {
      showToast('No save file loaded.', 'warn');
      return;
    }
    if (currentFile.engine === 'wolf' || currentFile.format === 'wolf_rpg') {
      showToast('WOLF RPG Pro uses proprietary encryption — please use Cheat Engine as described.', 'warn');
      return;
    }

    const libs = getSaveLibs();
    const validation = SaveFormats.validateSaveData(currentFile.parsedRoot, currentFile.format, currentFile.engine);
    if (validation.errors.length > 0) {
      const msg = 'Save validation failed: ' + validation.errors[0];
      showSaveErrorBanner(msg);
      showToast(msg, 'danger');
      return;
    }

    const rtCheck = SaveFormats.verifyRoundTripBeforeExport({
      root: currentFile.parsedRoot,
      format: currentFile.format,
      meta: currentFile.meta || {},
      name: currentFile.name || ''
    }, libs);
    if (!rtCheck.ok) {
      const msg = 'Export aborted (round-trip check failed): ' + (rtCheck.error || 'Unknown error');
      showSaveErrorBanner(msg);
      showToast(msg, 'danger');
      return;
    }

    let serialized;
    try {
      serialized = SaveFormats.serializeSaveData(currentFile.parsedRoot, currentFile.format, currentFile.meta || {}, libs);
    } catch (err) {
      const msg = 'Failed to serialize save: ' + (err && err.message ? err.message : String(err));
      showSaveErrorBanner(msg);
      showToast(msg, 'danger');
      return;
    }

    clearSaveErrorBanner();

    const chkAutoBackup = document.getElementById('chk-auto-backup');
    if (chkAutoBackup && chkAutoBackup.checked && currentFile.rawBytes) {
      const bakBlob = new Blob([currentFile.rawBytes], { type: 'application/octet-stream' });
      triggerBlobDownload(bakBlob, (currentFile.name || 'save') + '.bak', 'save.bak');
    }

    const isMzText = currentFile.format === 'rmmzsave' && (!currentFile.meta || currentFile.meta.variant === 'mz_text');
    const blobPayload = isMzText ? new TextDecoder('utf-8').decode(serialized.bytes) : serialized.bytes;
    const blob = new Blob([blobPayload], { type: serialized.mimeType });

    triggerBlobDownload(blob, currentFile.name, 'savegame.rpgsave');
    closeDiffModal();
    showToast('Download started.', 'success');
  }

  function downloadBackupRaw() {
    if (!currentFile || !currentFile.rawBytes) {
      showToast('No save file loaded.', 'warn');
      return;
    }
    const blob = new Blob([currentFile.rawBytes], { type: 'application/octet-stream' });
    triggerBlobDownload(blob, (currentFile.name || 'save') + '.bak', 'save.bak');
    showToast('Original backup (.bak) downloaded.', 'success');
  }

  async function performRevertAllSaveChanges() {
    try {
      const libs = getSaveLibs();
      const parsed = SaveFormats.parseSaveData(currentFile.rawBytes, currentFile.name, libs);
      const origParsed = SaveFormats.parseSaveData(currentFile.rawBytes, currentFile.name, libs);
      currentFile.parsedRoot = parsed.root;
      currentFile.originalRoot = origParsed.root;
      currentFile.meta = parsed.meta || {};
      flatEntries = flattenObject(currentFile.parsedRoot).map((item, idx) => ({ ...item, id: idx }));
      resetSaveModified();
      setupVisualEditor();
      renderRawTable();
      showToast('Reverted all save changes to original file.', 'success');
    } catch (err) {
      showToast('Revert failed: ' + err.message, 'danger');
    }
  }

  function revertAllSaveChanges() {
    if (!currentFile || !currentFile.rawBytes) {
      showToast('No save file loaded.', 'warn');
      return;
    }
    if (saveChanges.size === 0) {
      showToast('No save changes to revert.', 'info');
      return;
    }
    return openConfirmDialog({
      title: 'Revert all save changes?',
      message: `Discard ${saveChanges.size} unsaved change(s) and reload the original file from memory?`,
      confirmLabel: 'Revert All',
      danger: true,
      onConfirm: performRevertAllSaveChanges
    });
  }

  const btnRevDl = document.getElementById('btn-review-download');
  if (btnRevDl) btnRevDl.onclick = downloadEditedSave;
  const btnOpenDiff = document.getElementById('btn-open-diff');
  if (btnOpenDiff) btnOpenDiff.onclick = openDiffModal;
  const btnModalCancel = document.getElementById('btn-modal-cancel');
  if (btnModalCancel) btnModalCancel.onclick = closeDiffModal;
  const btnModalBak = document.getElementById('btn-modal-bak');
  if (btnModalBak) btnModalBak.onclick = downloadBackupRaw;
  const btnModalDownload = document.getElementById('btn-modal-download');
  if (btnModalDownload) btnModalDownload.onclick = downloadEditedSave;
  const btnRevSave = document.getElementById('btn-revert-save');
  if (btnRevSave) btnRevSave.onclick = revertAllSaveChanges;
  const btnBakRaw = document.getElementById('btn-backup-raw');
  if (btnBakRaw) btnBakRaw.onclick = downloadBackupRaw;

  const btnExpJson = document.getElementById('btn-export-json');
  if (btnExpJson) {
    btnExpJson.onclick = () => {
      if (!currentFile || !currentFile.parsedRoot) {
        showToast('No save file loaded.', 'warn');
        return;
      }
      try {
        const jsonOut = safeJsonStringify(currentFile.parsedRoot, 2);
        const blob = new Blob([jsonOut], { type: 'application/json' });
        const base = currentFile.name ? currentFile.name.replace(/\.[^/.]+$/, '') : 'save';
        triggerBlobDownload(blob, base + '_decrypted.json', 'save_decrypted.json');
        showToast('Decrypted JSON exported.', 'success');
      } catch (err) {
        showToast('Export failed: ' + err.message, 'danger');
      }
    };
  }

  function performClearSaveFile() {
    currentFile = {
      name: null, size: 0, rawBytes: null,
      format: null, formatLabel: null,
      parsedRoot: null, originalRoot: null, engine: null, meta: {}
    };
    clearSaveErrorBanner();
    closeDiffModal();
    flatEntries = [];
    compareBaseline = null;
    currentGodModeHandler = null;
    varsRenderLimit = 250;
    switchesRenderLimit = 250;
    rawRenderLimit = 100;
    activeCharacterIndex = 1;
    const btnClearCompare = document.getElementById('btn-clear-compare-vars');
    if (btnClearCompare) btnClearCompare.style.display = 'none';
    const diffBanner = document.getElementById('vars-diff-banner');
    if (diffBanner) diffBanner.style.display = 'none';
    resetSaveModified();
    if (fileInput) fileInput.value = '';
    labelFilename.textContent = 'None';
    labelFormat.textContent = 'None';
    labelSize.textContent = '0 B';
    uploadSection.style.display = 'flex';
    saveEditorScreen.style.display = 'none';
    updateSaveHeaderButtons();
    showToast('Save file cleared.', 'info');
  }

  function clearSaveFile() {
    if (!currentFile || (!currentFile.name && !currentFile.parsedRoot)) {
      showToast('No save file currently open.', 'info');
      return;
    }
    const msg = saveChanges.size > 0
      ? `You have ${saveChanges.size} unsaved save change(s). Close and clear this file from browser memory?`
      : `Close ${currentFile.name || 'this save file'} and return to the dropzone?`;
    openConfirmDialog({
      title: 'Clear loaded save file?',
      message: msg,
      confirmLabel: 'Clear file',
      danger: saveChanges.size > 0,
      onConfirm: performClearSaveFile
    });
  }

  const btnChangeFile = document.getElementById('btn-change-file');
  if (btnChangeFile) {
    btnChangeFile.onclick = () => {
      fileInput.click();
    };
  }

  const btnClearSave = document.getElementById('btn-clear-save');
  if (btnClearSave) {
    btnClearSave.onclick = clearSaveFile;
  }

  const btnClearDbHeader = document.getElementById('btn-clear-db-header');
  if (btnClearDbHeader) {
    btnClearDbHeader.onclick = clearAllDatabaseFiles;
  }
