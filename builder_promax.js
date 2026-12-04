const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const readSrc = (relPath) => fs.readFileSync(path.join(__dirname, relPath), 'utf8').replace(/\r\n/g, '\n');

const pakoCode = readSrc('pako.min.js');
const lzCode = readSrc('node_modules/lz-string/libs/lz-string.min.js');
const rubyMarshalCode = readSrc('ruby_marshal.js');
const saveFormatsCode = readSrc('src/save_formats.js');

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
  'src/app/state.js',
  'src/app/ui_helpers.js',
  'src/app/file_router.js',
  'src/app/db_loader.js',
  'src/app/db_bulk.js',
  'src/app/db_traits.js',
  'src/app/db_detail.js',
  'src/app/db_editor.js',
  'src/app/save_loader.js',
  'src/app/save_characters.js',
  'src/app/save_jp_decoder.js',
  'src/app/save_tabs.js',
  'src/app/save_presets_export.js',
  'src/app/bootstrap.js'
];

const headHtml = readSrc('src/ui/head.html');
const stylesCss = styleFiles.map(readSrc).join('\n');
const bodyUiHtml = uiFiles.map(readSrc).join('\n');
const appJs = appFiles.map(readSrc).join('\n');

let htmlContent = `${headHtml}
<style>
${stylesCss}
</style>
${bodyUiHtml}
<!-- Embedded Libraries -->
<script>${pakoCode}</script>
<script>${lzCode}</script>
<script>${rubyMarshalCode}</script>
<script>${saveFormatsCode}</script>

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
