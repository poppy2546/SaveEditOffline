  const WORKER_OFFLOAD_MIN_BYTES = 128 * 1024;
  let cachedWorkerBlobUrl = null;

  function canOffloadToWorker(fileName, byteLength, format) {
    if (typeof Worker !== 'function' || typeof Blob !== 'function' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return false;
    if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return false;
    if (byteLength !== undefined && byteLength < WORKER_OFFLOAD_MIN_BYTES) return false;
    const ext = String(fileName || '').toLowerCase().slice(String(fileName || '').lastIndexOf('.'));
    // Ruby Marshal and Ren'Py Pickle return/expect custom class prototypes or non-enumerable Table data
    if (format === 'ruby_marshal' || format === 'renpy_save') return false;
    if (ext === '.rvdata2' || ext === '.rvdata' || ext === '.rxdata' || ext === '.save') return false;
    return true;
  }

  function getSaveWorkerUrl() {
    if (cachedWorkerBlobUrl) return cachedWorkerBlobUrl;
    const scripts = Array.from(document.querySelectorAll('script'))
      .filter((s) => !s.src && s.textContent && !s.textContent.trimStart().startsWith('(function()'))
      .map((s) => s.textContent)
      .filter((txt) => txt.includes('SaveFormats') || txt.includes('LZString') || txt.includes('pako'));
    if (!scripts.some((txt) => txt.includes('SaveFormats'))) return null;
    const workerBootstrap = `
${scripts.join('\n')}
self.onmessage = function(e) {
  const { action, payload } = e.data || {};
  try {
    const libs = { pako: self.pako, LZString: self.LZString };
    if (action === 'parse') {
      const result = self.SaveFormats.parseSaveData(payload.rawBytes, payload.fileName, libs);
      self.postMessage({ ok: true, result });
    } else if (action === 'serialize') {
      const result = self.SaveFormats.serializeSaveData(payload.rootObj, payload.format, payload.meta, libs);
      self.postMessage({ ok: true, result }, result && result.bytes && result.bytes.buffer ? [result.bytes.buffer] : []);
    } else {
      throw new Error('Unknown worker action: ' + action);
    }
  } catch (err) {
    self.postMessage({ ok: false, error: err && err.message ? err.message : String(err) });
  }
};`;
    cachedWorkerBlobUrl = URL.createObjectURL(new Blob([workerBootstrap], { type: 'text/javascript' }));
    return cachedWorkerBlobUrl;
  }

  function runSaveWorkerTask(action, payload) {
    return new Promise((resolve, reject) => {
      const url = getSaveWorkerUrl();
      if (!url) {
        reject(new Error('WORKER_UNAVAILABLE'));
        return;
      }
      let worker;
      try {
        worker = new Worker(url);
      } catch (err) {
        reject(err);
        return;
      }
      worker.onmessage = (e) => {
        worker.terminate();
        const msg = e.data || {};
        if (msg.ok) resolve(msg.result);
        else reject(new Error(msg.error || 'Worker task failed'));
      };
      worker.onerror = (err) => {
        worker.terminate();
        reject(new Error(err && err.message ? err.message : 'WORKER_ERROR'));
      };
      worker.postMessage({ action, payload });
    });
  }

  async function parseSaveDataAsync(rawBytes, fileName) {
    const isRubyMagic = rawBytes && rawBytes.length >= 2 && rawBytes[0] === 0x04 && rawBytes[1] === 0x08;
    const isZipMagic = rawBytes && rawBytes.length >= 4 && rawBytes[0] === 0x50 && rawBytes[1] === 0x4b && rawBytes[2] === 0x03 && rawBytes[3] === 0x04;
    if (!isRubyMagic && !isZipMagic && canOffloadToWorker(fileName, rawBytes ? rawBytes.byteLength : 0)) {
      try {
        return await runSaveWorkerTask('parse', { rawBytes, fileName });
      } catch (err) {
        if (!err || (err.message !== 'WORKER_UNAVAILABLE' && err.message !== 'WORKER_ERROR')) {
          throw err;
        }
      }
    }
    return SaveFormats.parseSaveData(rawBytes, fileName, getSaveLibs());
  }

  async function serializeSaveDataAsync(rootObj, format, meta) {
    if (canOffloadToWorker('', currentFile ? currentFile.size : 0, format)) {
      try {
        return await runSaveWorkerTask('serialize', { rootObj, format, meta: meta || {} });
      } catch (err) {
        if (!err || (err.message !== 'WORKER_UNAVAILABLE' && err.message !== 'WORKER_ERROR')) {
          throw err;
        }
      }
    }
    return SaveFormats.serializeSaveData(rootObj, format, meta || {}, getSaveLibs());
  }
