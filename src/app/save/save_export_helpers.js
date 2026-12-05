  // Pure helpers for diff formatting, revert mutations, and export payload preparation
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

  function applyDiffRevertOnRoot(rootObj, pathTokens, beforeVal, diffType) {
    if (!rootObj || !Array.isArray(pathTokens) || pathTokens.length === 0) return false;
    let target = rootObj;
    for (let i = 0; i < pathTokens.length - 1; i++) {
      if (target === null || typeof target !== 'object') return false;
      target = target[pathTokens[i]];
    }
    if (target === null || typeof target !== 'object') return false;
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
    return true;
  }

  function buildDiffSummaryText(diffCount, errorCount, warningCount) {
    const parts = [`${diffCount} change${diffCount === 1 ? '' : 's'}`];
    if (errorCount > 0) parts.push(`${errorCount} error${errorCount === 1 ? '' : 's'}`);
    if (warningCount > 0) parts.push(`${warningCount} warning${warningCount === 1 ? '' : 's'}`);
    return parts.join(' · ');
  }

  function buildDecryptedJsonExportName(fileName) {
    const base = fileName ? String(fileName).replace(/\.[^/.]+$/, '') : 'save';
    return base + '_decrypted.json';
  }

  function buildSaveDownloadPayload(format, meta, serializedBytes) {
    const isMzText = format === 'rmmzsave' && (!meta || meta.variant === 'mz_text');
    return isMzText ? new TextDecoder('utf-8').decode(serializedBytes) : serializedBytes;
  }
