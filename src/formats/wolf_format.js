(function (root) {
  'use strict';

  const bin = root.SaveFormatBinaryUtils || (typeof require === 'function' ? require('./binary_utils.js') : null);
  const { startsWithAscii } = bin;

  function isWolfMagicBytes(rawBytes) {
    return startsWithAscii(rawBytes, 'WOLF') || startsWithAscii(rawBytes, 'WpDat');
  }

  function isWolfDatFileName(baseNameLower) {
    return /^save.*\.dat$/i.test(baseNameLower || '');
  }

  function isWolfDirectFileName(ext, baseNameLower) {
    return ext === '.sav' || baseNameLower === 'savedata' || baseNameLower === 'system.sav';
  }

  function makeWolfResult(rawBytes, fileName) {
    return {
      format: 'wolf_rpg',
      formatLabel: 'WOLF RPG Editor (Read-Only)',
      engine: 'wolf',
      root: {
        __wolf_rpg__: true,
        fileName: fileName || 'SaveData.sav',
        fileSizeBytes: rawBytes.byteLength,
        engine: 'WOLF RPG Editor'
      },
      meta: {}
    };
  }

  const api = {
    isWolfMagicBytes,
    isWolfDatFileName,
    isWolfDirectFileName,
    makeWolfResult
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.SaveFormatWolf = api;
})(typeof window !== 'undefined' ? window : globalThis);
