(function (root) {
  'use strict';

  const bin = root.SaveFormatBinaryUtils || (typeof require === 'function' ? require('./binary_utils.js') : null);
  const { uint8Equal } = bin;

  function formatPath(tokens) {
    if (tokens.length === 0) return '$';
    let out = '';
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (typeof t === 'number') {
        out += '[' + t + ']';
      } else {
        out += (i === 0 ? '' : '.') + t;
      }
    }
    return out;
  }

  function isSamePrimitive(a, b) {
    if (a === b) return true; // handles -0 === 0
    return Number.isNaN(a) && Number.isNaN(b);
  }

  function computeSaveDiff(origRoot, currRoot, maxEntries) {
    const limit = typeof maxEntries === 'number' && maxEntries > 0 ? maxEntries : 500;
    const diffs = [];
    const activeOrig = new Set();
    const activeCurr = new Set();

    function pushDiff(tokens, before, after, type) {
      if (diffs.length >= limit) return;
      diffs.push({
        path: formatPath(tokens),
        pathTokens: tokens.slice(),
        before,
        after,
        type
      });
    }

    function compare(a, b, tokens) {
      if (diffs.length >= limit) return;
      if (isSamePrimitive(a, b)) return;

      const aIsObj = a !== null && typeof a === 'object';
      const bIsObj = b !== null && typeof b === 'object';

      if (!aIsObj || !bIsObj) {
        const type = a === undefined ? 'added' : (b === undefined ? 'removed' : 'changed');
        pushDiff(tokens, a, b, type);
        return;
      }

      const aIsBin = a instanceof Uint8Array;
      const bIsBin = b instanceof Uint8Array;
      if (aIsBin || bIsBin) {
        if (!(aIsBin && bIsBin) || !uint8Equal(a, b)) {
          pushDiff(tokens, a, b, 'changed');
        }
        return;
      }

      const aIsArr = Array.isArray(a);
      const bIsArr = Array.isArray(b);
      if (aIsArr !== bIsArr) {
        pushDiff(tokens, a, b, 'changed');
        return;
      }

      if (activeOrig.has(a) || activeCurr.has(b)) {
        return;
      }
      activeOrig.add(a);
      activeCurr.add(b);

      try {
        if (aIsArr) {
          const maxLen = Math.max(a.length, b.length);
          for (let i = 0; i < maxLen; i++) {
            if (diffs.length >= limit) break;
            const hasA = i < a.length;
            const hasB = i < b.length;
            tokens.push(i);
            if (!hasA && hasB) {
              pushDiff(tokens, undefined, b[i], 'added');
            } else if (hasA && !hasB) {
              pushDiff(tokens, a[i], undefined, 'removed');
            } else {
              compare(a[i], b[i], tokens);
            }
            tokens.pop();
          }
        } else {
          const keysA = Object.keys(a);
          const keysB = Object.keys(b);
          const seen = new Set();

          for (let i = 0; i < keysA.length; i++) {
            if (diffs.length >= limit) break;
            const k = keysA[i];
            seen.add(k);
            tokens.push(k);
            if (!Object.prototype.hasOwnProperty.call(b, k)) {
              pushDiff(tokens, a[k], undefined, 'removed');
            } else {
              compare(a[k], b[k], tokens);
            }
            tokens.pop();
          }

          for (let i = 0; i < keysB.length; i++) {
            if (diffs.length >= limit) break;
            const k = keysB[i];
            if (seen.has(k)) continue;
            tokens.push(k);
            pushDiff(tokens, undefined, b[k], 'added');
            tokens.pop();
          }
        }
      } finally {
        activeOrig.delete(a);
        activeCurr.delete(b);
      }
    }

    compare(origRoot, currRoot, []);
    return diffs;
  }

  const api = {
    formatPath,
    isSamePrimitive,
    computeSaveDiff
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.SaveFormatDiff = api;
})(typeof window !== 'undefined' ? window : globalThis);
