  // -------------------------------------------------------------
  // UNIVERSAL SAVE & DB DISPATCHER ON FILE DROP (MULTI-FILE READY)
  // -------------------------------------------------------------
  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('file-input');
  const dbDropBanner = document.getElementById('db-drop-banner');
  const dbMultiFileInput = document.getElementById('db-multi-file-input');

  dropzone.onclick = (e) => { if (e.target.tagName !== 'BUTTON') fileInput.click(); };
  dropzone.ondragover = (e) => { e.preventDefault(); dropzone.classList.add('drag-over'); };
  dropzone.ondragleave = () => { dropzone.classList.remove('drag-over'); };
  dropzone.ondrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dropzone.classList.remove('drag-over');
    if (hasDirectoryDrop(e.dataTransfer)) {
      extractFilesFromDropEvent(e.dataTransfer).then(handleIncomingFiles);
    } else if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleIncomingFiles(e.dataTransfer.files);
    }
  };
  fileInput.onchange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      handleIncomingFiles(e.target.files);
      fileInput.value = '';
    }
  };

  const btnSelectWelcomeFolder = document.getElementById('btn-select-game-folder-welcome');
  if (btnSelectWelcomeFolder) {
    btnSelectWelcomeFolder.onclick = () => pickGameFolder(handleIncomingFiles);
  }

  if (dbDropBanner && dbMultiFileInput) {
    dbDropBanner.onclick = (e) => {
      if (e.target.tagName !== 'BUTTON' && e.target.tagName !== 'INPUT') dbMultiFileInput.click();
    };
    dbDropBanner.ondrop = (e) => {
      e.preventDefault();
      e.stopPropagation();
      dbDropBanner.classList.remove('drag-over');
      if (hasDirectoryDrop(e.dataTransfer)) {
        extractFilesFromDropEvent(e.dataTransfer).then(handleIncomingFiles);
      } else if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        handleIncomingFiles(e.dataTransfer.files);
      }
    };
    dbMultiFileInput.onchange = (e) => {
      if (e.target.files && e.target.files.length > 0) {
        handleIncomingFiles(e.target.files);
        dbMultiFileInput.value = '';
      }
    };
  }

  window.addEventListener('dragover', (e) => {
    e.preventDefault();
    if (dbDropBanner) dbDropBanner.classList.add('drag-over');
    const dbDetailDrop = document.getElementById('db-detail-empty-dropzone');
    if (dbDetailDrop) dbDetailDrop.classList.add('drag-over');
  });
  window.addEventListener('dragleave', (e) => {
    if (!e.relatedTarget || e.relatedTarget.nodeName === 'HTML') {
      if (dbDropBanner) dbDropBanner.classList.remove('drag-over');
      const dbDetailDrop = document.getElementById('db-detail-empty-dropzone');
      if (dbDetailDrop) dbDetailDrop.classList.remove('drag-over');
    }
  });
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    if (dbDropBanner) dbDropBanner.classList.remove('drag-over');
    const dbDetailDrop = document.getElementById('db-detail-empty-dropzone');
    if (dbDetailDrop) dbDetailDrop.classList.remove('drag-over');
    if (hasDirectoryDrop(e.dataTransfer)) {
      extractFilesFromDropEvent(e.dataTransfer).then(handleIncomingFiles);
    } else if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleIncomingFiles(e.dataTransfer.files);
    }
  });

  function handleIncomingFile(file) {
    handleIncomingFiles([file]);
  }

  function handleIncomingFiles(fileList) {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    const isJson = (f) => f.name.toLowerCase().endsWith('.json');
    const isPng = (f) => f.name.toLowerCase().endsWith('.png');
    const saveFile = files.find(f => !isJson(f) && !isPng(f));
    const jsonFiles = files.filter(isJson);
    const iconFile = files.find(f => f.name.toLowerCase() === 'iconset.png') || files.find(isPng);
    if (saveFile) loadSaveFile(saveFile);
    if (iconFile) loadIconSetFile(iconFile);
    if (jsonFiles.length > 0) {
      jsonFiles.forEach((f, idx) => loadDatabaseFile(f, null, !saveFile && idx === 0));
    }
  }
