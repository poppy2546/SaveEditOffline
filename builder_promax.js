const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const readSrc = (relPath) => fs.readFileSync(path.join(__dirname, relPath), 'utf8').replace(/\r\n/g, '\n');

/** Strip comments and excess indentation from CSS while preserving @media spacing. */
function minifyCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n')
    .replace(/\s*\{\s*/g, '{')
    .replace(/\s*\}\s*/g, '}')
    .replace(/;\s*/g, ';');
}

/** Strip HTML comments and excess line indentation. */
function minifyHtml(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n');
}

/**
 * Strip JS comments and leading/trailing whitespace safely using a lexical scanner
 * that preserves strings, template literals, and regex literals, keeping newlines for ASI safety.
 */
function minifyJs(code) {
  let out = '';
  let i = 0;
  const n = code.length;
  let lastNonWs = '';

  const canPrecedeRegex = (ch) => !ch || '=(,[!&|?:;{}~+-*%^<>!'.includes(ch);

  while (i < n) {
    const ch = code[i];
    const next = code[i + 1];

    // Line comment
    if (ch === '/' && next === '/') {
      i += 2;
      while (i < n && code[i] !== '\n') i++;
      continue;
    }

    // Block comment
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < n && !(code[i] === '*' && code[i + 1] === '/')) i++;
      i += 2;
      continue;
    }

    // String or template literal
    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch;
      out += ch;
      i++;
      while (i < n) {
        const c = code[i];
        out += c;
        if (c === '\\') {
          if (i + 1 < n) out += code[++i];
        } else if (c === quote) {
          i++;
          break;
        }
        i++;
      }
      lastNonWs = quote;
      continue;
    }

    // Regex literal
    if (ch === '/' && canPrecedeRegex(lastNonWs)) {
      out += ch;
      i++;
      let inClass = false;
      while (i < n) {
        const c = code[i];
        out += c;
        if (c === '\\') {
          if (i + 1 < n) out += code[++i];
        } else if (c === '[') {
          inClass = true;
        } else if (c === ']' && inClass) {
          inClass = false;
        } else if (c === '/' && !inClass) {
          i++;
          break;
        } else if (c === '\n') {
          i++;
          break;
        }
        i++;
      }
      while (i < n && /[a-z]/i.test(code[i])) out += code[i++];
      lastNonWs = '/';
      continue;
    }

    if (ch !== ' ' && ch !== '\t' && ch !== '\n' && ch !== '\r') {
      lastNonWs = ch;
    }
    out += ch;
    i++;
  }

  return out
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n');
}

const pakoCode = readSrc('pako.min.js');
const lzCode = readSrc('node_modules/lz-string/libs/lz-string.min.js');
const rubyMarshalCode = readSrc('ruby_marshal.js');
const renpyZipCode = readSrc('src/renpy_zip.js');
const renpyPickleDecodeCode = readSrc('src/renpy_pickle_decode.js');
const renpyPickleEncodeCode = readSrc('src/renpy_pickle_encode.js');
const saveFormatBundleCode = [
  'src/formats/binary_utils.js',
  'src/formats/lsd_format.js',
  'src/formats/wolf_format.js',
  'src/formats/sugarcube_format.js',
  'src/formats/es3_format.js',
  'src/formats/save_diff.js',
  'src/formats/xml_format.js',
  'src/formats/save_validator.js',
  'src/save_formats.js'
].map(readSrc).join('\n');

const styleFiles = [
  'src/styles/tokens.css',
  'src/styles/workbench.css',
  'src/styles/database-modder.css',
  'src/styles/modals.css'
];

const uiFiles = [
  'src/ui/header.html',
  'src/ui/save-editor.html',
  'src/ui/database-modder.html',
  'src/ui/modals.html'
];

const appFiles = [
  'src/app/core/state.js',
  'src/app/core/ui_helpers.js',
  'src/app/core/modal_manager.js',
  'src/app/core/gamedata_storage.js',
  'src/app/core/file_router.js',
  'src/app/db/db_loader.js',
  'src/app/db/db_bulk.js',
  'src/app/db/db_traits_helpers.js',
  'src/app/db/db_traits.js',
  'src/app/db/db_detail.js',
  'src/app/db/db_editor.js',
  'src/app/save/save_adapters.js',
  'src/app/save/save_worker.js',
  'src/app/save/save_loader.js',
  'src/app/save/save_renpy_meta.js',
  'src/app/save/save_renpy.js',
  'src/app/save/save_characters.js',
  'src/app/save/save_jp_decoder.js',
  'src/app/save/save_tabs.js',
  'src/app/save/save_raw_table.js',
  'src/app/save/save_export_helpers.js',
  'src/app/save/save_presets_export.js',
  'src/app/core/bootstrap.js'
];

const headHtml = readSrc('src/ui/head.html');
const stylesCss = minifyCss(styleFiles.map(readSrc).join('\n'));
const bodyUiHtml = minifyHtml(uiFiles.map(readSrc).join('\n'));
const appJs = minifyJs(appFiles.map(readSrc).join('\n'));
const minRubyMarshal = minifyJs(rubyMarshalCode);
const minRenpyZip = minifyJs(renpyZipCode);
const minRenpyPickleDecode = minifyJs(renpyPickleDecodeCode);
const minRenpyPickleEncode = minifyJs(renpyPickleEncodeCode);
const minSaveFormatBundle = minifyJs(saveFormatBundleCode);

// Verify minified scripts parse cleanly before writing index.html
new Function(appJs);
new Function(minSaveFormatBundle);

let htmlContent = `${headHtml}
<style>
${stylesCss}
</style>
${bodyUiHtml}
<!-- Embedded Libraries -->
<script>${pakoCode}</script>
<script>${lzCode}</script>
<script>${minRubyMarshal}</script>
<script>${minRenpyZip}</script>
<script>${minRenpyPickleDecode}</script>
<script>${minRenpyPickleEncode}</script>
<script>${minSaveFormatBundle}</script>

<!-- Application Engine -->
<script>
(function() {
${appJs}
})();
</script>

</body>
</html>
`;

const scriptHashes = [...htmlContent.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map(m => `'sha256-${crypto.createHash('sha256').update(m[1], 'utf8').digest('base64')}'`)
  .join(' ');
htmlContent = htmlContent.replace('__CSP_SCRIPT_HASHES__', scriptHashes);

fs.writeFileSync(path.join(__dirname, 'index.html'), htmlContent);

// Sync strict SHA-256 script-src hashes into server.js and functions/_middleware.js
const scriptSrcPattern = /script-src 'self' (?:'unsafe-inline'|'sha256-[^']+'(?:\s+'sha256-[^']+')*)/;
for (const relTarget of ['server.js', 'functions/_middleware.js']) {
  const targetPath = path.join(__dirname, relTarget);
  if (fs.existsSync(targetPath)) {
    const src = fs.readFileSync(targetPath, 'utf8');
    const updated = src.replace(scriptSrcPattern, `script-src 'self' ${scriptHashes}`);
    if (updated !== src) fs.writeFileSync(targetPath, updated);
  }
}
console.log('Universal RPG Maker Save Editor built successfully!');
