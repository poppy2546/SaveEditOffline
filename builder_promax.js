const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const pakoCode = fs.readFileSync(path.join(__dirname, 'pako.min.js'), 'utf8');
const lzCode = fs.readFileSync(path.join(__dirname, 'node_modules/lz-string/libs/lz-string.min.js'), 'utf8');
const rubyMarshalCode = fs.readFileSync(path.join(__dirname, 'ruby_marshal.js'), 'utf8');
const saveFormatsCode = fs.readFileSync(path.join(__dirname, 'src/save_formats.js'), 'utf8');

let htmlContent = `<!DOCTYPE html>
<html lang="en" data-type="software" data-radius="sharp" data-ground="sand">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="page-type" content="software">
<meta name="site-kind" content="software">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' __CSP_SCRIPT_HASHES__ https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; connect-src 'self' https://cloudflareinsights.com; object-src 'none'; base-uri 'none'; form-action 'none';">
<title>Universal RPG Maker Save Editor</title>
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2064%2064'%3E%3Cdefs%3E%3ClinearGradient%20id='bg'%20x1='0%25'%20y1='0%25'%20x2='100%25'%20y2='100%25'%3E%3Cstop%20offset='0%25'%20stop-color='%23181512'/%3E%3Cstop%20offset='100%25'%20stop-color='%230c0a08'/%3E%3C/linearGradient%3E%3ClinearGradient%20id='gold'%20x1='0%25'%20y1='0%25'%20x2='100%25'%20y2='100%25'%3E%3Cstop%20offset='0%25'%20stop-color='%23f2dfb6'/%3E%3Cstop%20offset='100%25'%20stop-color='%23c9a45a'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20x='2'%20y='2'%20width='60'%20height='60'%20rx='8'%20fill='url(%23bg)'%20stroke='url(%23gold)'%20stroke-width='2.5'/%3E%3Cpath%20d='M18%2015h22l8%208v26a2%202%200%200%201-2%202H20a2%202%200%200%201-2-2V15z'%20fill='%2312100e'%20stroke='%238a7240'%20stroke-width='1.8'/%3E%3Crect%20x='24'%20y='15'%20width='14'%20height='10'%20rx='1'%20fill='url(%23gold)'/%3E%3Crect%20x='23'%20y='33'%20width='18'%20height='11'%20rx='1.5'%20fill='%23c9a45a'%20opacity='0.24'%20stroke='%23c9a45a'%20stroke-width='1.5'/%3E%3C/svg%3E">
<link rel="icon" type="image/svg+xml" href="favicon.svg">
<meta name="theme-color" content="#0c0a08">
<link rel="manifest" href="manifest.webmanifest">
<meta name="description" content="Universal RPG Maker Save Editor and JSON Database Modder running locally in browser memory for MZ, MV, VX Ace, VX, XP, 2000/2003 (.lsd), JSON/Gzip/Zlib/XML/Base64, and WOLF RPG read-only saves.">
<meta name="keywords" content="RPG Maker save editor, rmmzsave editor, rpgsave editor, rvdata2 editor, lsd editor, RPG Maker database modder, RPG save editor online">
<meta name="robots" content="index, follow">
<link rel="canonical" href="https://universal-rpg-save-editor.pages.dev/">
<meta property="og:title" content="Universal RPG Maker Save Editor">
<meta property="og:description" content="Universal RPG Maker Save Editor and Database Modder running locally in browser memory.">
<meta property="og:url" content="https://universal-rpg-save-editor.pages.dev/">
<meta property="og:type" content="website">
<meta property="og:image" content="share.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="share.jpg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wdth,wght@75..100,400..700&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>
  :root {
    --p-bg: #0c0a08; --p-surface: #181512; --p-ink: #ffffff; --p-muted: #b8b2aa;
    --p-accent: #c9a45a; --p-accent-ink: #0c0a08; --p-action: #c9a45a; --p-action-ink: #0c0a08;
    --p-inv-bg: #ffffff; --p-inv-surface: #ecedec; --p-inv-ink: #0c0a08; --p-inv-muted: #66615b;
    --p-inv-accent: #0c0a08; --p-inv-accent-ink: #ffffff; --p-inv-action: #0c0a08; --p-inv-action-ink: #ffffff;
    --action: var(--p-action);
    --action-ink: var(--p-action-ink);
    --font-display: "Instrument Sans", system-ui, sans-serif;
    --font-text: "Instrument Sans", system-ui, sans-serif;
    --font-mono: "DM Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
    --display-weight: 500;
    --display-tracking: -0.028em;
    --display-tracking-xl: -0.036em;
    --display-stretch: 96%;
    --ly-scale: 1.04;

    /* Layout & radius tokens (inlined from system.css) */
    --r-sm: 4px;
    --r-md: 6px;
    --r-lg: 8px;
    --r-btn: 6px;
    --s-4: 16px;
    --s-5: 20px;
    --s-6: 24px;
    --ease-ui: cubic-bezier(0.2, 0, 0, 1);
    --ease-out-ui: cubic-bezier(0.22, 1, 0.36, 1);
    --ease-in-ui: cubic-bezier(0.4, 0, 1, 1);
    --dur-fast: 110ms;
    --dur-ui: 150ms;
    --dur-modal: 170ms;

    /* Workbench surface & ink tokens mapped to warm-black-gold (shadcn dark neutral + warm gold accent) */
    --bg-main: var(--p-bg);
    --bg-header: #12100e;
    --bg-card: #181512;
    --bg-card-hover: #211d19;
    --bg-elevated: #28231e;
    --bg-input: #090806;
    --border-color: rgba(255, 255, 255, 0.16);
    --border-subtle: rgba(255, 255, 255, 0.09);
    --border-focus: #c9a45a;
    --text-primary: #ffffff;
    --text-secondary: #d4cec6;
    --text-muted: #b8b2aa;
    --accent-sand: #c9a45a;
    --accent-sand-hover: #dbb86e;
    --accent-sand-text: #0c0a08;
    --accent-sage: #8a7240;
    --accent-sage-bright: #e0be75;
    --accent-sage-bg: #241e14;
    --accent-amber: #e9c46a;
    --accent-amber-bg: #2c2415;
    --accent-terra: #e28570;
    --accent-terra-bg: #321b16;
    --font-sans: var(--font-text);
    --radius-sm: var(--r-sm);
    --radius-md: var(--r-md);
    --radius-lg: var(--r-lg);
  }

  *, *::before, *::after { box-sizing: border-box; }
  html { -webkit-text-size-adjust: 100%; margin: 0; }
  img, svg, video, canvas { display: block; max-width: 100%; }
  [hidden] { display: none !important; }
  a { color: inherit; text-decoration: none; }
  a:hover { text-decoration: underline; text-underline-offset: 3px; }
  button, input, select, textarea { font: inherit; color: inherit; }
  h1, h2, h3, h4, p, ul, ol { margin: 0; }
  code { font-family: var(--font-mono); }
  .wrap { margin-inline: auto; }
  ::selection { background: rgba(201, 164, 90, 0.3); }

  ::placeholder { color: var(--text-muted); opacity: 0.95; }

  a:focus-visible, button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible, [tabindex]:focus-visible {
    outline: 2px solid var(--accent-sand, #c9a45a);
    outline-offset: 2px;
  }

  #studio, #top, main section[id] {
    scroll-margin-top: 16px;
  }

  /* Skip link */
  .skip-link {
    position: fixed;
    left: 12px;
    top: -120px;
    z-index: 200;
    padding: 10px 14px;
    border-radius: var(--r-btn);
    background: var(--action);
    color: var(--action-ink);
    font: 500 14px/1 var(--font-text);
  }
  .skip-link:focus { top: 12px; }

  /* Workbench first-screen full-viewport layout */
  html, body {
    min-height: 100%;
  }
  body {
    margin: 0;
    min-height: 100vh;
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
    background: var(--bg-main);
    color: var(--text-primary);
    font-family: var(--font-text);
    font-size: 16px;
    line-height: 1.5;
    -webkit-font-smoothing: antialiased;
    text-rendering: optimizeLegibility;
    overflow-x: clip;
  }
  main {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  main > section.section.studio-section {
    flex: 1 1 auto;
    padding: 16px 0 20px !important;
    height: auto !important;
    min-height: 0 !important;
    display: flex !important;
    flex-direction: column;
    align-items: stretch;
  }
  main > section.section > .wrap { flex: 1 1 auto; }
  #studio > .wrap,
  footer.footer > .wrap {
    max-width: 1440px;
    width: 100%;
    padding-inline: 20px;
  }

  /* Studio Workbench Shell (ui-studio marks internal UI layout as product interface) */
  #studio > .wrap {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: var(--s-5);
    min-width: 0;
  }
  @media (min-width: 640px) and (max-width: 1023px) { #studio > .wrap { gap: var(--s-6); } }
  @media (max-width: 639px) {
    #studio > .wrap { gap: var(--s-4); height: 100%; }
  }
  #studio .section-head { margin-bottom: 0; }
  .studio-shell {
    background: var(--bg-main);
    border: 1px solid var(--border-color);
    border-radius: var(--r-lg);
    overflow: hidden;
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    min-height: 440px;
    min-width: 0;
    max-width: 100%;
  }
  @media (max-width: 639px) { .studio-shell { min-height: 0; flex: 1 1 auto; } }
  .studio-shell * { box-sizing: border-box; }
  #studio .ico {
    width: 15px;
    height: 15px;
    stroke: currentColor;
    stroke-width: 1.75;
    stroke-linecap: round;
    stroke-linejoin: round;
    fill: none;
    flex-shrink: 0;
  }
  #studio .ico-lg { width: 22px; height: 22px; stroke-width: 1.5; }
  #studio .ico-xl { width: 32px; height: 32px; stroke-width: 1.4; }

  .studio-header {
    background: var(--bg-header);
    border-bottom: 1px solid var(--border-color);
    padding: 12px 18px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  #header-db-actions {
    width: 100%;
    justify-content: center;
    flex-wrap: wrap;
    padding-top: 10px;
    border-top: 1px solid var(--border-subtle);
  }
  @media (max-width: 900px) {
    .studio-header {
      justify-content: center;
      text-align: center;
    }
    .studio-header .logo-wrap { justify-content: center; }
  }
  .logo-wrap { display: flex; align-items: center; gap: 10px; min-width: 0; max-width: 100%; }
  .logo-icon {
    width: 30px; height: 30px; flex-shrink: 0;
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-md);
    display: flex; align-items: center; justify-content: center;
    color: var(--accent-sand);
  }
  .brand-title {
    font-size: 0.98rem;
    font-weight: 500;
    letter-spacing: -0.02em;
    color: var(--text-primary);
    margin: 0;
  }
  .badge-promax, .badge-offline {
    font-family: var(--font-mono);
    font-size: 0.8125rem;
    font-weight: 500;
    letter-spacing: 0.02em;
    padding: 3px 8px;
    border-radius: var(--radius-sm);
    margin-left: 8px;
    white-space: nowrap;
  }
  .badge-promax {
    background: var(--bg-elevated);
    color: var(--accent-sand);
    border: 1px solid var(--border-color);
  }
  .badge-offline {
    background: var(--accent-sage-bg);
    color: var(--accent-sage-bright);
    border: 1px solid var(--accent-sage);
  }
  @media (max-width: 639px) {
    .badge-offline {
      font-size: 0.72rem;
      padding: 2px 7px;
      margin-left: 0;
    }
  }

  .header-controls {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    justify-content: center;
  }
  .mode-switch-bar {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    justify-content: center;
  }
  .mode-btn {
    height: 44px;
    min-height: 44px;
    padding: 0 16px;
    border-radius: var(--r-btn);
    border: 1px solid var(--border-color);
    background: var(--bg-card);
    color: var(--text-primary);
    font-family: var(--font-sans);
    font-size: 15px;
    font-weight: 500;
    cursor: pointer;
    transition: background var(--dur-fast) var(--ease-ui), color var(--dur-fast) var(--ease-ui), border-color var(--dur-fast) var(--ease-ui), transform var(--dur-fast) var(--ease-ui);
    display: inline-flex;
    align-items: center;
    gap: 7px;
  }
  .mode-btn:hover { background: var(--bg-card-hover); border-color: var(--text-secondary); }
  .mode-btn:active:not(:disabled) { transform: scale(0.98); }
  .mode-btn.active, .mode-btn.active-db {
    background: var(--bg-card);
    color: var(--accent-sand);
    border-color: var(--border-color);
    box-shadow: inset 0 -2px 0 var(--accent-sand);
  }

  .studio-container {
    max-width: none;
    width: 100%;
    margin: 0 auto;
    padding: 18px 20px;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    overflow-y: auto;
  }

  .studio-dropzone {
    width: 100%;
    flex: 1 1 auto;
    border: 1px dashed var(--border-color);
    border-radius: var(--radius-lg);
    background: var(--bg-card);
    padding: 32px 24px;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 12px;
    transition: border-color var(--dur-fast) var(--ease-ui), background var(--dur-fast) var(--ease-ui);
  }
  .studio-dropzone:hover, .studio-dropzone.drag-over { border-color: var(--accent-sand); background: var(--bg-card-hover); }
  .data-dropzone {
    border: 1px dashed var(--text-secondary);
    border-radius: var(--radius-md);
    padding: 32px;
    text-align: center;
    cursor: pointer;
    background: var(--bg-header);
    transition: border-color var(--dur-fast) var(--ease-ui), background var(--dur-fast) var(--ease-ui);
  }
  .data-dropzone:hover, .data-dropzone.drag-over {
    border-color: var(--accent-sand);
    background: var(--bg-card-hover);
  }
  .drop-label-mobile { display: none; }
  @media (hover: none), (max-width: 639px) {
    .drop-label-desktop { display: none; }
    .drop-label-mobile { display: inline; }
  }
  .studio-codec-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    width: 100%;
    margin-top: 10px;
    align-items: center;
    justify-content: center;
  }
  .studio-codec-tag {
    font-family: var(--font-mono);
    font-size: 13px;
    color: var(--text-secondary);
    background: var(--bg-card);
    border: 1px solid var(--border-subtle);
    border-radius: var(--r-sm);
    padding: 4px 10px;
  }

  /* Scoped Workbench Buttons (standardized 44px controls matching system 2-style scale) */
  #studio .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    height: 44px;
    min-height: 44px;
    padding: 0 18px;
    border-radius: var(--r-btn);
    font-size: 15px;
    font-weight: 500;
    font-family: var(--font-sans);
    letter-spacing: 0;
    text-decoration: none;
    cursor: pointer;
    border: 1px solid var(--border-color);
    background: var(--bg-card);
    color: var(--text-primary);
    transition: background-color 0.12s var(--ease-ui), border-color 0.12s var(--ease-ui), color 0.12s var(--ease-ui), opacity 0.12s var(--ease-ui), transform 0.12s var(--ease-ui);
    user-select: none;
    white-space: nowrap;
  }
  #studio .btn::after { display: none; content: none; }
  #studio .btn:hover:not(:disabled) { background: var(--bg-card-hover); border-color: var(--text-secondary); }
  #studio .btn:active:not(:disabled) { transform: scale(0.98); }
  #studio .btn:focus-visible { outline: 2px solid var(--border-focus); outline-offset: 2px; }
  #studio .btn:disabled { opacity: 0.45; cursor: not-allowed; pointer-events: none; }
  #studio .btn-primary, #studio .btn-blue {
    background: var(--accent-sand);
    color: var(--accent-sand-text);
    border-color: transparent;
    font-weight: 600;
  }
  #studio .btn-primary:hover:not(:disabled), #studio .btn-blue:hover:not(:disabled) {
    background: var(--accent-sand-hover);
    border-color: transparent;
    color: var(--accent-sand-text);
  }
  #studio .btn-secondary, #studio .btn-purple {
    background: var(--bg-card);
    color: var(--text-primary);
    border-color: var(--border-color);
  }
  #studio .btn-secondary:hover:not(:disabled), #studio .btn-purple:hover:not(:disabled) {
    background: var(--bg-card-hover);
    border-color: var(--text-secondary);
  }
  #studio .btn-gold, #studio .btn-secret, #studio .btn-warn {
    background: var(--bg-header);
    color: #f3d284;
    border-color: #8a6c2d;
  }
  #studio .btn-gold:hover:not(:disabled), #studio .btn-secret:hover:not(:disabled), #studio .btn-warn:hover:not(:disabled) {
    background: #2c2415;
    border-color: var(--accent-amber);
  }
  #studio .btn-danger {
    background: var(--accent-terra-bg);
    color: #f4aca0;
    border-color: #8a4332;
  }
  #studio .btn-danger:hover:not(:disabled) {
    background: #3f241f;
    border-color: var(--accent-terra);
  }
  #studio .studio-header .btn-sm { height: 44px; min-height: 44px; padding: 0 16px; font-size: 15px; border-radius: var(--r-btn); }
  #studio .section-panel .btn-sm,
  #studio #save-editor-screen .btn-sm,
  #studio #db-modder-screen .btn-sm { height: auto; min-height: 34px; padding: 6px 12px; font-size: 0.8125rem; border-radius: var(--r-sm); }

  /* Loaded-File Bar, More Menu, Gold Row, Change Pill */
  .loaded-file-bar, .quick-actions-bar {
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-lg);
    padding: 12px 16px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-width: 0;
    max-width: 100%;
  }
  .loaded-file-meta {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    min-width: 0;
    flex: 1 1 240px;
  }
  #label-filename {
    font-weight: 500;
    font-size: 0.96rem;
    color: var(--text-primary);
    font-family: var(--font-mono);
    word-break: break-word;
    min-width: 0;
  }
  .loaded-file-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    margin-left: auto;
  }
  .change-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 34px;
    padding: 5px 12px;
    border-radius: 999px;
    background: var(--bg-input);
    border: 1px solid var(--border-color);
    color: var(--text-secondary);
    font-family: var(--font-mono);
    font-size: 0.8125rem;
    font-weight: 500;
    cursor: pointer;
    transition: background var(--dur-fast) var(--ease-ui), border-color var(--dur-fast) var(--ease-ui), color var(--dur-fast) var(--ease-ui), transform var(--dur-fast) var(--ease-ui);
  }
  .change-pill:hover { border-color: var(--text-secondary); color: var(--text-primary); }
  .change-pill:active { transform: scale(0.98); }
  .change-pill.has-changes {
    background: rgba(201, 164, 90, 0.18);
    border-color: var(--accent-sand);
    color: #f3d284;
    font-weight: 600;
  }
  .unsaved-dot {
    display: none;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #0c0a08;
    box-shadow: 0 0 0 2px #f3d284;
    flex-shrink: 0;
  }
  #btn-review-download.has-unsaved .unsaved-dot { display: inline-block; }

  .more-menu-wrap { position: relative; }
  .more-menu {
    position: absolute;
    right: 0;
    top: calc(100% + 6px);
    min-width: 196px;
    background: var(--bg-elevated);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-md);
    padding: 6px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    z-index: 40;
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.6);
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transform-origin: top right;
    transform: translateY(-3px) scale(0.985);
    transition: opacity var(--dur-fast) var(--ease-in-ui), transform var(--dur-fast) var(--ease-in-ui), visibility 0s linear var(--dur-fast);
  }
  .more-menu.open {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transform: translateY(0) scale(1);
    transition: opacity var(--dur-ui) var(--ease-out-ui), transform var(--dur-ui) var(--ease-out-ui), visibility 0s;
  }
  #studio .more-menu .more-menu-item {
    width: 100%;
    justify-content: flex-start;
    text-align: left;
  }
  .more-menu-sep { height: 1px; background: var(--border-subtle); margin: 2px 4px; }

  .gold-bar {
    background: var(--bg-header);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-md);
    padding: 8px 12px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    max-width: 100%;
    min-width: 0;
  }
  .gold-input {
    background: var(--bg-input);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-sm);
    color: var(--text-primary);
    font-family: var(--font-mono);
    font-size: 0.9rem;
    font-weight: 500;
    width: 120px;
    max-width: 100%;
    min-width: 0;
    flex: 1 1 96px;
    padding: 6px 8px;
  }
  .char-select {
    min-width: 0;
    flex: 1 1 200px;
    max-width: 100%;
  }
  .empty-state {
    grid-column: 1 / -1;
    background: var(--bg-header);
    border: 1px dashed var(--border-color);
    border-radius: var(--radius-md);
    padding: 28px 16px;
    text-align: center;
    color: var(--text-secondary);
    font-size: 0.9375rem;
  }

  @media (max-width: 639px) {
    #studio .studio-header { padding: 10px 12px; gap: 8px; }
    #studio .studio-container { padding: 12px; }
    #studio .studio-dropzone { padding: 18px 14px; gap: 10px; }
    #studio .mode-btn, #studio .studio-header .btn, #studio #btn-select-save-file, #studio #btn-quick-open-db {
      padding: 0 12px; font-size: 14px;
    }
    .loaded-file-bar, .quick-actions-bar { padding: 10px 12px; gap: 10px; }
    .loaded-file-actions { width: 100%; justify-content: flex-start; margin-left: 0; }
    .gold-bar { width: 100%; }
    #studio .section-panel .btn-sm,
    #studio #save-editor-screen .btn-sm,
    #studio #db-modder-screen .btn-sm,
    #studio .tab-btn,
    #studio .revert-btn,
    #studio .change-pill {
      min-height: 40px;
      min-width: 40px;
    }
    .studio-codec-tag { padding: 6px 10px; }
  }

  /* Workbench Section Tabs */
  .nav-tabs {
    display: flex;
    flex-wrap: wrap;
    align-items: stretch;
    gap: 4px;
    border-bottom: 1px solid var(--border-color);
    padding-bottom: 0;
  }
  .tab-divider {
    width: 1px;
    align-self: stretch;
    margin: 6px 4px 6px auto;
    background: var(--border-color);
    flex: none;
  }
  @media (max-width: 1023px) {
    .nav-tabs {
      flex-wrap: nowrap;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: thin;
      max-width: 100%;
    }
    .tab-divider { margin-left: 4px; }
  }
  .tab-btn {
    padding: 9px 12px;
    border: none;
    background: transparent;
    color: var(--text-secondary);
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 8px;
    border-bottom: 2px solid transparent;
    transition: color var(--dur-fast) var(--ease-ui), border-color var(--dur-fast) var(--ease-ui), background var(--dur-fast) var(--ease-ui), transform var(--dur-fast) var(--ease-ui);
    white-space: nowrap;
    flex-shrink: 0;
  }
  .tab-btn:hover { color: var(--text-primary); background: rgba(201, 164, 90, 0.06); }
  .tab-btn:active:not(:disabled) { transform: scale(0.98); }
  .tab-btn.active {
    color: var(--accent-sand);
    border-bottom-color: var(--accent-sand);
    background: rgba(201, 164, 90, 0.12);
  }
  .tab-badge {
    background: var(--bg-input);
    color: var(--text-secondary);
    padding: 1px 6px;
    border-radius: var(--radius-sm);
    font-size: 0.8125rem;
    font-family: var(--font-mono);
    border: 1px solid var(--border-subtle);
  }
  .tab-btn.active .tab-badge {
    background: var(--bg-elevated);
    color: var(--accent-sand);
    border-color: var(--border-color);
  }

  /* Section Panels & Workspace Screen Transitions */
  .section-panel { display: none; flex-direction: column; gap: 16px; }
  .section-panel.active { display: flex; }
  @media (prefers-reduced-motion: no-preference) {
    .section-panel.active,
    #upload-section,
    #save-editor-screen,
    #db-modder-screen {
      opacity: 1;
      transform: translateY(0);
      transition: opacity 140ms var(--ease-out-ui), transform 140ms var(--ease-out-ui);
    }
    @starting-style {
      .section-panel.active,
      #upload-section,
      #save-editor-screen,
      #db-modder-screen {
        opacity: 0;
        transform: translateY(4px);
      }
    }
  }

  /* Card and Stat Inputs */
  .stat-card {
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-md);
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    transition: border-color 0.12s var(--ease-ui);
  }
  .stat-card:hover { border-color: var(--text-secondary); }
  .stat-title {
    font-weight: 700;
    font-size: 0.82rem;
    color: var(--accent-sand);
    font-family: var(--font-mono);
    letter-spacing: 0.02em;
  }
  .stat-desc { font-size: 0.78rem; color: var(--text-secondary); }
  .stat-input {
    flex: 1;
    width: 100%;
    min-width: 0;
    box-sizing: border-box;
    padding: 7px 10px;
    background: var(--bg-input);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-sm);
    color: var(--text-primary);
    font-family: var(--font-mono);
    font-size: 0.88rem;
    font-weight: 500;
  }
  .stat-input:focus {
    outline: none;
    border-color: var(--border-focus);
  }

  /* Item / Weapon / Armor Grid */
  .items-card-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 12px;
  }
  .item-card {
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-md);
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    transition: border-color 0.12s var(--ease-ui);
  }
  .item-card:hover { border-color: var(--text-secondary); }
  .item-card.is-modified {
    border-color: var(--accent-sage);
    background: var(--accent-sage-bg);
  }

  /* Switch Toggle */
  .toggle-switch {
    position: relative;
    width: 40px;
    height: 22px;
    display: inline-block;
    flex-shrink: 0;
  }
  .toggle-switch input { opacity: 0; width: 0; height: 0; }
  .slider {
    position: absolute;
    cursor: pointer;
    top: 0; left: 0; right: 0; bottom: 0;
    background-color: var(--bg-input);
    border: 1px solid var(--border-color);
    transition: background-color 0.15s var(--ease-ui), border-color 0.15s var(--ease-ui);
    border-radius: 22px;
  }
  .slider:before {
    position: absolute;
    content: "";
    height: 14px;
    width: 14px;
    left: 3px;
    bottom: 3px;
    background-color: var(--text-secondary);
    transition: transform 0.15s var(--ease-ui), background-color 0.15s var(--ease-ui);
    border-radius: 50%;
  }
  input:checked + .slider {
    background-color: var(--accent-sage-bg);
    border-color: var(--accent-sage-bright);
  }
  input:checked + .slider:before {
    transform: translateX(18px);
    background-color: var(--accent-sand);
  }

  /* Revert Icon Button */
  .revert-btn {
    background: transparent;
    border: 1px solid transparent;
    color: var(--text-secondary);
    cursor: pointer;
    font-size: 0.85rem;
    padding: 2px 6px;
    border-radius: var(--radius-sm);
    display: none;
    transition: background var(--dur-fast) var(--ease-ui), color var(--dur-fast) var(--ease-ui), border-color var(--dur-fast) var(--ease-ui), transform var(--dur-fast) var(--ease-ui);
  }
  .revert-btn.show {
    display: inline-block;
    color: var(--accent-amber);
    border-color: var(--border-color);
  }
  .revert-btn:hover {
    color: var(--text-primary);
    background: var(--bg-elevated);
  }
  .revert-btn:active { transform: scale(0.97); }

  /* ============================================================== */
  /* DATABASE MODDER STUDIO (MASTER - DETAIL 2-COLUMN LAYOUT)       */
  /* ============================================================== */
  #db-modder-screen {
    display: none;
    flex-direction: column;
    gap: 14px;
    width: 100%;
  }
  .db-toolbar {
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-lg);
    padding: 12px 18px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
  }
  .db-layout {
    display: grid;
    grid-template-columns: 330px 1fr;
    gap: 16px;
    min-height: 680px;
  }
  @media (max-width: 920px) {
    .db-layout { grid-template-columns: 1fr; }
  }

  /* Left Master List */
  .db-list-panel {
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-lg);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .db-search-box {
    padding: 12px;
    border-bottom: 1px solid var(--border-color);
    background: var(--bg-header);
  }
  .db-search-input {
    width: 100%;
    padding: 7px 11px;
    background: var(--bg-input);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-sm);
    color: var(--text-primary);
    font-size: 0.84rem;
    font-family: var(--font-sans);
  }
  .db-search-input:focus {
    outline: none;
    border-color: var(--border-focus);
  }

  .db-items-scroll {
    overflow-y: auto;
    flex: 1;
    max-height: calc(100vh - 280px);
  }
  .db-list-row {
    padding: 9px 14px;
    border-bottom: 1px solid var(--border-subtle);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    transition: background var(--dur-fast) var(--ease-ui), box-shadow var(--dur-fast) var(--ease-ui);
  }
  .db-list-row:hover { background: var(--bg-card-hover); }
  .db-list-row.active {
    background: var(--bg-elevated);
    box-shadow: inset 3px 0 0 var(--accent-sand);
  }
  .db-list-row.is-modified .db-row-name {
    color: var(--accent-sage-bright);
    font-weight: 700;
  }
  .db-row-id {
    font-size: 0.78rem;
    color: var(--text-secondary);
    font-family: var(--font-mono);
    min-width: 30px;
  }
  .db-row-name {
    font-size: 0.84rem;
    font-weight: 500;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 185px;
  }

  /* Right Detail Editor */
  .db-detail-panel {
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-lg);
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .db-item-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 16px;
    border-bottom: 1px solid var(--border-color);
    gap: 14px;
    flex-wrap: wrap;
  }
  .db-item-title-group { display: flex; align-items: center; gap: 12px; flex: 1; }
  .db-icon-box {
    width: 40px;
    height: 40px;
    border-radius: var(--radius-md);
    background: var(--bg-input);
    border: 1px solid var(--border-color);
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--accent-sand);
    font-family: var(--font-mono);
    font-size: 0.8rem;
    font-weight: 700;
  }
  .db-name-input {
    font-size: 1.05rem;
    font-weight: 600;
    color: var(--text-primary);
    background: var(--bg-input);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-md);
    padding: 7px 12px;
    flex: 1;
    min-width: 200px;
  }
  .db-name-input:focus {
    outline: none;
    border-color: var(--border-focus);
  }

  .db-field-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
    gap: 12px;
  }
  .db-field-box {
    display: flex;
    flex-direction: column;
    gap: 6px;
    background: var(--bg-header);
    padding: 12px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border-subtle);
  }
  .db-field-label {
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--text-secondary);
    text-transform: uppercase;
    letter-spacing: 0.03em;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .db-textarea {
    width: 100%;
    height: 68px;
    background: var(--bg-input);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-sm);
    color: var(--text-primary);
    font-size: 0.84rem;
    font-family: var(--font-sans);
    padding: 8px 10px;
    resize: vertical;
  }
  .db-textarea:focus {
    outline: none;
    border-color: var(--border-focus);
  }

  /* Preset Bar */
  .preset-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    background: var(--bg-header);
    padding: 10px 14px;
    border-radius: var(--radius-md);
    border: 1px solid var(--border-color);
  }

  /* DB Drop Banner & Category Slots */
  .db-drop-banner {
    background: var(--bg-card);
    border: 1px dashed var(--text-secondary);
    border-radius: var(--radius-lg);
    padding: 14px 18px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    flex-wrap: wrap;
    transition: border-color 0.12s var(--ease-ui), background 0.12s var(--ease-ui);
    cursor: pointer;
  }
  .db-drop-banner:hover, .db-drop-banner.drag-over {
    border-color: var(--accent-sand);
    background: var(--bg-card-hover);
  }
  .db-slot-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 10px;
    width: 100%;
  }
  @media (max-width: 900px) {
    .db-slot-grid { grid-template-columns: repeat(2, 1fr); }
  }
  @media (max-width: 520px) {
    .db-slot-grid { grid-template-columns: 1fr; }
  }
  .db-cat-btn {
    min-width: 0;
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-md);
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    cursor: pointer;
    transition: background var(--dur-fast) var(--ease-ui), border-color var(--dur-fast) var(--ease-ui), box-shadow var(--dur-fast) var(--ease-ui), transform var(--dur-fast) var(--ease-ui);
    text-align: left;
    color: var(--text-primary);
  }
  .db-cat-btn:hover {
    background: var(--bg-card-hover);
    border-color: var(--text-secondary);
  }
  .db-cat-btn:active:not(:disabled) {
    transform: scale(0.985);
  }
  .db-cat-btn.active {
    background: var(--bg-elevated);
    border-color: var(--accent-sand);
  }
  .db-cat-btn.loaded {
    box-shadow: inset 3px 0 0 var(--accent-sage-bright);
  }
  .db-slot-top {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 2px 6px;
    width: 100%;
    font-weight: 600;
    font-size: 0.86rem;
  }
  .db-slot-sub {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 2px 6px;
    width: 100%;
    font-size: 0.78rem;
    color: var(--text-secondary);
  }
  .db-ref-status-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    font-size: 0.78rem;
    color: var(--text-secondary);
  }
  .db-ref-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-sm);
    padding: 4px 10px;
    font-family: var(--font-mono);
    font-size: 0.76rem;
    color: var(--text-secondary);
  }
  .db-ref-pill.loaded {
    border-color: var(--accent-sage);
    color: var(--accent-sage-bright);
  }

  .meta-pill {
    background: var(--bg-input);
    border: 1px solid var(--border-color);
    padding: 3px 9px;
    border-radius: var(--radius-sm);
    font-size: 0.8125rem;
    font-family: var(--font-mono);
    color: var(--text-secondary);
  }

  /* Confirm, Diff & Help Modals + Toast scoped inside #studio */
  .confirm-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(8, 7, 5, 0.78);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    z-index: 1200;
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    overscroll-behavior: contain;
    transition: opacity var(--dur-fast) var(--ease-in-ui), visibility 0s linear var(--dur-fast);
  }
  .confirm-backdrop.is-open {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transition: opacity var(--dur-modal) var(--ease-out-ui), visibility 0s;
  }
  .confirm-dialog {
    width: 100%;
    max-width: 440px;
    background: var(--bg-card);
    border: 1px solid var(--accent-sand);
    border-radius: var(--radius-lg);
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.75);
    overscroll-behavior: contain;
    transform: translateY(3px) scale(0.985);
    transition: transform var(--dur-fast) var(--ease-in-ui);
  }
  .confirm-backdrop.is-open .confirm-dialog {
    transform: translateY(0) scale(1);
    transition: transform var(--dur-modal) var(--ease-out-ui);
  }
  @media (prefers-reduced-motion: no-preference) {
    @starting-style {
      .confirm-backdrop.is-open { opacity: 0; }
      .confirm-backdrop.is-open .confirm-dialog { transform: translateY(6px) scale(0.96); }
    }
  }
  .help-dialog {
    max-width: 640px;
    max-height: 86vh;
    overflow-y: auto;
  }
  .help-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }
  @media (max-width: 639px) {
    .help-grid { grid-template-columns: 1fr; }
  }
  .help-card {
    background: var(--bg-header);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-md);
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .help-card h4 {
    font-size: 0.86rem;
    font-weight: 600;
    color: var(--accent-sand);
    margin: 0;
  }
  .help-card p, .help-card ul {
    font-size: 0.8125rem;
    line-height: 1.5;
    color: var(--text-secondary);
    margin: 0;
  }
  .help-card ul {
    padding-left: 16px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .help-card code, .kbd-tag {
    font-family: var(--font-mono);
    font-size: 0.76rem;
    background: var(--bg-input);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    padding: 1px 5px;
    color: var(--text-primary);
  }
  .kbd-tag {
    border-color: var(--border-color);
    color: #f3d284;
  }
  #save-error-banner {
    opacity: 0;
    transform-origin: top center;
    transform: translateY(-3px);
    transition: opacity var(--dur-fast) var(--ease-in-ui), transform var(--dur-fast) var(--ease-in-ui);
  }
  #save-error-banner.is-open {
    opacity: 1;
    transform: translateY(0);
    transition: opacity var(--dur-ui) var(--ease-out-ui), transform var(--dur-ui) var(--ease-out-ui);
  }
  #save-changes-drawer {
    display: flex;
    background: var(--bg-card);
    border: 1px solid var(--accent-sage);
    border-radius: var(--radius-md);
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    padding: 10px 14px;
    opacity: 0;
    transform-origin: top center;
    transform: translateY(-3px);
    pointer-events: none;
    transition: opacity var(--dur-fast) var(--ease-in-ui), transform var(--dur-fast) var(--ease-in-ui);
  }
  #save-changes-drawer.is-open {
    opacity: 1;
    transform: translateY(0);
    pointer-events: auto;
    transition: opacity var(--dur-ui) var(--ease-out-ui), transform var(--dur-ui) var(--ease-out-ui);
  }
  .confirm-dialog h3 {
    margin: 0;
    font-size: 1.05rem;
    font-weight: 600;
    color: var(--text-primary);
  }
  .confirm-dialog p {
    margin: 0;
    font-size: 0.9rem;
    line-height: 1.5;
    color: var(--text-secondary);
  }
  .confirm-actions {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    flex-wrap: wrap;
    margin-top: 4px;
  }

  /* Diff Review Modal */
  .diff-dialog {
    max-width: 780px;
    max-height: 85vh;
  }
  .diff-modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
  }
  .diff-validation-box {
    border-radius: var(--radius-md);
    padding: 10px 12px;
    font-size: 0.8125rem;
    line-height: 1.45;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .diff-validation-errors {
    background: var(--accent-terra-bg);
    border: 1px solid var(--accent-terra);
    color: #f4aca0;
  }
  .diff-validation-warnings {
    background: var(--accent-amber-bg);
    border: 1px solid var(--accent-amber);
    color: #f3d284;
  }
  .diff-table-wrap {
    overflow: auto;
    max-height: 44vh;
    border: 1px solid var(--border-color);
    border-radius: var(--radius-md);
    background: var(--bg-header);
  }
  .diff-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.8125rem;
  }
  .diff-table th, .diff-table td {
    padding: 8px 10px;
    border-bottom: 1px solid var(--border-subtle);
    text-align: left;
    vertical-align: middle;
  }
  .diff-table th {
    background: var(--bg-elevated);
    color: var(--text-secondary);
    font-weight: 600;
    position: sticky;
    top: 0;
  }
  .diff-path {
    font-family: var(--font-mono);
    color: var(--text-primary);
    word-break: break-all;
  }
  .diff-val {
    font-family: var(--font-mono);
    max-width: 180px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .diff-val-before { color: #f4aca0; }
  .diff-val-after { color: #e0be75; }
  .diff-badge {
    display: inline-block;
    padding: 2px 7px;
    border-radius: var(--radius-sm);
    font-family: var(--font-mono);
    font-size: 0.72rem;
    font-weight: 600;
    text-transform: uppercase;
  }
  .diff-badge-changed { background: var(--accent-amber-bg); color: #f3d284; border: 1px solid #8a6c2d; }
  .diff-badge-added { background: var(--accent-sage-bg); color: var(--accent-sage-bright); border: 1px solid var(--accent-sage); }
  .diff-badge-removed { background: var(--accent-terra-bg); color: #f4aca0; border: 1px solid #8a4332; }
  .diff-backup-opt {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.85rem;
    color: var(--text-secondary);
    cursor: pointer;
    user-select: none;
  }

  .toast {
    position: fixed;
    bottom: 24px;
    right: 24px;
    max-width: calc(100vw - 32px);
    background: var(--bg-elevated);
    color: var(--text-primary);
    border: 1px solid var(--accent-sand);
    padding: 10px 16px;
    border-radius: var(--radius-md);
    font-size: 0.875rem;
    font-weight: 500;
    opacity: 0;
    transform-origin: bottom right;
    transform: translateY(4px) scale(0.99);
    transition: opacity var(--dur-fast) var(--ease-in-ui), transform var(--dur-fast) var(--ease-in-ui);
    z-index: 1100;
    pointer-events: none;
    display: flex;
    align-items: center;
    gap: 10px;
    overflow-wrap: anywhere;
  }
  .toast.show {
    opacity: 1;
    transform: translateY(0) scale(1);
    pointer-events: auto;
    transition: opacity var(--dur-modal) var(--ease-out-ui), transform var(--dur-modal) var(--ease-out-ui);
  }
  .toast-undo {
    background: var(--bg-card);
    color: #f3d284;
    border: 1px solid #8a6c2d;
    border-radius: var(--radius-sm);
    padding: 4px 10px;
    font-size: 0.8125rem;
    font-weight: 600;
    cursor: pointer;
    min-height: 30px;
    flex-shrink: 0;
    transition: background var(--dur-fast) var(--ease-ui), border-color var(--dur-fast) var(--ease-ui), transform var(--dur-fast) var(--ease-ui);
  }
  .toast-undo:active { transform: scale(0.97); }
  @media (max-width: 639px) {
    .toast {
      left: 12px;
      right: 12px;
      bottom: 12px;
      max-width: none;
      justify-content: space-between;
      flex-wrap: wrap;
      word-break: break-word;
      transform-origin: bottom center;
    }
  }
  .toast-undo:hover { background: #3a341e; border-color: var(--accent-amber); }
  .toast.success { border-color: var(--accent-sage-bright); background: var(--accent-sage-bg); color: var(--text-primary); }
  .toast.warn { border-color: var(--accent-amber); background: var(--accent-amber-bg); }
  .toast.error, .toast.danger { border-color: var(--accent-terra); background: var(--accent-terra-bg); }
  .pwa-install-btn {
    display: none;
    align-items: center;
    padding: 4px 10px;
    font-size: 0.78rem;
    border-radius: var(--r-sm);
    border: 1px solid var(--border-color);
    background: var(--bg-card);
    color: var(--text-primary);
    cursor: pointer;
    transition: background var(--dur-fast) var(--ease-ui), border-color var(--dur-fast) var(--ease-ui), transform var(--dur-fast) var(--ease-ui);
  }
  .pwa-install-btn:hover { background: var(--bg-card-hover); border-color: var(--text-secondary); }
  .pwa-install-btn:active { transform: scale(0.98); }
  @media (prefers-reduced-motion: reduce) {
    html { scroll-behavior: auto !important; }
    #studio,
    #studio *,
    .confirm-backdrop,
    .confirm-dialog,
    .more-menu,
    #save-error-banner,
    #save-changes-drawer,
    .toast,
    .toast-undo,
    .slider,
    .slider:before,
    .btn,
    .mode-btn,
    .tab-btn,
    .db-cat-btn,
    .change-pill,
    .revert-btn,
    .pwa-install-btn {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
    .confirm-dialog,
    .confirm-backdrop.is-open .confirm-dialog,
    .more-menu,
    .more-menu.open,
    #save-error-banner,
    #save-error-banner.is-open,
    #save-changes-drawer,
    #save-changes-drawer.is-open,
    .toast,
    .toast.show {
      transform: none !important;
    }
  }
</style>
</head>
<body>
<a class="skip-link" href="#studio">Skip to workbench</a>

<main id="top">
  <section class="section ground-surface studio-section" id="studio" aria-label="Universal RPG Maker Save Editor">
    <div class="wrap">
      <div class="studio-shell ui ui-studio" data-visual>
        <div class="studio-header">
          <div class="logo-wrap">
            <div class="logo-icon" aria-hidden="true" style="padding:2px; background:transparent; border:none;">
              <svg viewBox="0 0 64 64" style="width:100%; height:100%; display:block;">
                <rect x="2" y="2" width="60" height="60" rx="8" fill="#0c0a08" stroke="#c9a45a" stroke-width="2.5"/>
                <path d="M18 15h22l8 8v26a2 2 0 0 1-2 2H20a2 2 0 0 1-2-2V15z" fill="#181512" stroke="#8a7240" stroke-width="1.8" stroke-linejoin="round"/>
                <rect x="24" y="15" width="14" height="10" rx="1" fill="#c9a45a"/>
                <rect x="23" y="33" width="18" height="11" rx="1.5" fill="#c9a45a" opacity="0.28" stroke="#c9a45a" stroke-width="1.5"/>
              </svg>
            </div>
            <div>
              <div style="display:flex; align-items:center; flex-wrap:wrap; gap:6px;">
                <span class="brand-title">Universal RPG Maker Save Editor</span>
              </div>
            </div>
          </div>

          <!-- Primary Mode Switcher & Help Trigger -->
          <div class="header-controls">
            <div class="mode-switch-bar" role="group" aria-label="Workspace Mode">
              <button class="mode-btn active" id="btn-mode-save" type="button">
                <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
                Save Editor
              </button>
              <button class="mode-btn" id="btn-mode-db" type="button">
                <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>
                Database Modder
              </button>
            </div>
            <button class="btn btn-secondary btn-sm" id="btn-open-help" type="button" aria-haspopup="dialog" aria-expanded="false" aria-controls="help-modal" title="Quick guide: save folders, reference JSON, .bak recovery &amp; shortcuts">
              <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.3 9a2.7 2.7 0 0 1 5.2 0.9c0 1.8-2.5 2.2-2.5 3.6"/><circle cx="12" cy="17.2" r="0.6" fill="currentColor"/></svg>
              Help (?)
            </button>
          </div>

          <!-- Database Modder Header Actions -->
          <div style="display:none; align-items:center; gap:8px;" id="header-db-actions">
            <button class="btn btn-secondary btn-sm" id="btn-open-db-file" type="button">
              <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
              Open JSON File(s)
            </button>
            <button class="btn btn-secondary btn-sm" id="btn-clear-db-header" type="button" title="Clear all loaded database files">
              <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              Clear Files
            </button>
            <button class="btn btn-primary btn-sm" id="btn-db-download" type="button">
              <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              Download .json
            </button>
            <button class="btn btn-secondary btn-sm" id="btn-db-download-all" type="button" title="Download all modified database JSON files at once">Download All Modified</button>
          </div>
        </div>

        <div class="container studio-container">

  <div id="save-error-banner" role="alert" style="display:none; align-items:center; justify-content:space-between; gap:12px; background:var(--accent-terra-bg); border:1px solid var(--accent-terra); color:#f4aca0; border-radius:var(--radius-md); padding:10px 14px; margin-bottom:12px; font-size:0.875rem;">
    <span id="save-error-banner-msg"></span>
    <button type="button" class="btn btn-secondary btn-sm" id="btn-dismiss-save-error" aria-label="Dismiss error">Dismiss</button>
  </div>

  <!-- ========================================================= -->
  <!-- 1. WELCOME / DROPZONE SCREEN                             -->
  <!-- ========================================================= -->
  <div id="upload-section" style="display:flex; flex-direction:column; align-items:stretch; flex:1 1 auto; width:100%; text-align:center;">
    <div class="studio-dropzone" id="dropzone">
      <div style="color:var(--accent-sand);" aria-hidden="true">
        <svg class="ico ico-xl" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
      </div>
      <div style="font-size:1.125rem; font-weight:500; color:var(--text-primary); letter-spacing:-0.01em;">
        <span class="drop-label-desktop">Drop a save file or data/*.json</span>
        <span class="drop-label-mobile">Choose a save file or data/*.json</span>
      </div>
      <div style="color:#e2ddd6; font-size:0.875rem; line-height:1.5;">
        Runs locally in your browser.
      </div>
      <input type="file" id="file-input" multiple style="display:none;">
      <div style="display:flex; gap:10px; margin-top:4px; flex-wrap:wrap; justify-content:center;">
        <button class="btn btn-primary" type="button" id="btn-select-save-file">Open save file</button>
        <button class="btn btn-secondary" type="button" id="btn-quick-open-db">Open database JSON</button>
      </div>
      <div class="studio-codec-bar" aria-label="Supported formats">
        <span class="studio-codec-tag">.rmmzsave</span>
        <span class="studio-codec-tag">.rpgsave</span>
        <span class="studio-codec-tag">.rvdata2 / .rvdata / .rxdata</span>
        <span class="studio-codec-tag">.lsd</span>
        <span class="studio-codec-tag">.json / .gz / .xml</span>
        <span class="studio-codec-tag">.sav (WOLF read-only)</span>
        <span class="studio-codec-tag">+ DB JSON</span>
      </div>
    </div>
  </div>

  <!-- ========================================================= -->
  <!-- 2. GAME SAVE EDITOR SCREEN                                -->
  <!-- ========================================================= -->
  <div id="save-editor-screen" style="display:none; flex-direction:column; gap:16px; width:100%;">
    <!-- Merged Loaded-File Bar -->
    <div class="loaded-file-bar">
      <div class="loaded-file-meta">
        <span id="label-filename">savegame.rpgsave</span>
        <span class="meta-pill" id="label-format">FORMAT</span>
        <span class="meta-pill" id="label-size">0 KB</span>
      </div>
      <div class="loaded-file-actions">
        <button class="change-pill" id="label-changes" title="Click to inspect changes" type="button" aria-expanded="false">0 CHANGES</button>
        <button class="btn btn-secondary btn-sm" id="btn-open-diff" type="button" title="Review diff &amp; backup">Review Diff</button>
        <button class="btn btn-primary btn-sm" id="btn-review-download" type="button">
          <span class="unsaved-dot" aria-hidden="true"></span>
          <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Download save
        </button>
        <div class="more-menu-wrap">
          <button class="btn btn-secondary btn-sm" id="btn-more-actions" type="button" aria-haspopup="menu" aria-expanded="false">More &#9662;</button>
          <div class="more-menu" id="more-actions-menu" role="menu">
            <button class="btn btn-secondary btn-sm more-menu-item" id="btn-export-json" type="button" role="menuitem">Export JSON</button>
            <button class="btn btn-secondary btn-sm more-menu-item" id="btn-backup-raw" type="button" role="menuitem" title="Download original .bak">Backup (.bak)</button>
            <button class="btn btn-secondary btn-sm more-menu-item" id="btn-change-file" type="button" role="menuitem">Open another file</button>
            <div class="more-menu-sep" role="separator"></div>
            <button class="btn btn-warn btn-sm more-menu-item" id="btn-revert-save" type="button" role="menuitem" title="Reset all changes">Revert All</button>
            <button class="btn btn-danger btn-sm more-menu-item" id="btn-clear-save" type="button" role="menuitem" title="Close current file">Clear file</button>
          </div>
        </div>
      </div>
    </div>
    <div id="save-changes-drawer" style="display:none;"></div>

    <!-- Quick Gold Edit & Max Preset -->
    <div class="quick-actions-bar">
      <div class="gold-bar">
        <span style="font-weight:500; color:var(--accent-sand); font-size:0.8125rem; text-transform:uppercase; letter-spacing:0.03em;">Gold</span>
        <input type="number" class="gold-input" id="quick-gold-input" value="0" aria-label="Party Gold">
        <button class="revert-btn" id="gold-revert-btn" title="Revert Gold to original value" type="button">Revert</button>
        <button class="btn btn-secondary btn-sm" id="btn-gold-add-10k" type="button">+10K</button>
        <button class="btn btn-secondary btn-sm" id="btn-gold-add-100k" type="button">+100K</button>
        <button class="btn btn-warn btn-sm" id="btn-gold-max" type="button">Max 9.9M</button>
      </div>
      <button class="btn btn-warn btn-sm" id="btn-secret-godmode" type="button" title="Max gold, HP/MP, stats &amp; owned items (Ctrl+Shift+G)">
        Max All Party &amp; Inventory
      </button>
    </div>

    <!-- Navigation Tabs -->
    <div class="nav-tabs" id="main-nav-tabs" role="group" aria-label="Save Editor Sections">
      <button class="tab-btn active" data-tab="tab-characters" type="button">Characters <span class="tab-badge" id="badge-char-count">0</span></button>
      <button class="tab-btn" data-tab="tab-inventory" type="button">Inventory <span class="tab-badge" id="badge-item-count">0</span></button>
      <button class="tab-btn" data-tab="tab-weapons" type="button">Weapons <span class="tab-badge" id="badge-weapon-count">0</span></button>
      <button class="tab-btn" data-tab="tab-armors" type="button">Armors <span class="tab-badge" id="badge-armor-count">0</span></button>
      <button class="tab-btn" data-tab="tab-variables" type="button">Variables <span class="tab-badge" id="badge-var-count">0</span></button>
      <button class="tab-btn" data-tab="tab-switches" type="button">Switches <span class="tab-badge" id="badge-switch-count">0</span></button>
      <span class="tab-divider" aria-hidden="true"></span>
      <button class="tab-btn" data-tab="tab-datafiles" type="button">Data Files (.json)</button>
      <button class="tab-btn" data-tab="tab-raw" type="button">Raw Tree</button>
    </div>

    <!-- TAB 1: CHARACTERS -->
    <div class="section-panel active" id="tab-characters">
      <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap; background:var(--bg-card); padding:12px 16px; border-radius:var(--radius-md); border:1px solid var(--border-color);">
        <label for="char-dropdown" style="font-weight:600; color:var(--text-secondary); font-size:0.82rem; text-transform:uppercase; letter-spacing:0.03em;">Character</label>
        <select class="char-select" id="char-dropdown" style="padding:6px 12px; background:var(--bg-input); border:1px solid var(--border-color); border-radius:var(--radius-sm); color:var(--text-primary); font-size:0.88rem; font-weight:500;"></select>
        <div style="display:flex; gap:8px; margin-left:auto; flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm" id="btn-char-cure-states" type="button" title="Clear poison, death, and negative status effects">Cure States</button>
          <button class="btn btn-secondary btn-sm" id="btn-char-full-heal" type="button">Full Restore (HP/MP)</button>
          <button class="btn btn-warn btn-sm" id="btn-char-max-stats" type="button">Max All Stats (9999)</button>
        </div>
      </div>
      <div id="qol-system-bar" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(190px, 1fr)); gap:10px;"></div>
      <div class="stats-grid" id="char-stats-container" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:12px;"></div>
      <div id="char-skills-panel" style="background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:14px 16px;"></div>
    </div>

    <!-- TAB 2: INVENTORY -->
    <div class="section-panel" id="tab-inventory">
      <div style="background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:12px 16px; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px;">
        <div style="flex:1 1 200px; min-width:0;">
          <input type="text" id="inventory-search" placeholder="Filter by item ID or name..." style="width:100%; min-width:0; padding:7px 11px; background:var(--bg-input); border:1px solid var(--border-color); border-radius:var(--radius-sm); color:var(--text-primary); font-size:0.84rem;">
        </div>
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <label style="font-size:0.82rem; color:var(--text-secondary); cursor:pointer; display:flex; align-items:center; gap:6px;">
            <input type="checkbox" id="inventory-owned-only" checked> Owned only (&gt;0)
          </label>
          <select id="inventory-picker-select" style="display:none; height:34px; line-height:1.2; min-width:0; max-width:240px; padding:4px 8px; background:var(--bg-input); border:1px solid var(--border-color); border-radius:var(--radius-sm); color:var(--text-primary); font-size:0.82rem;"></select>
          <button class="btn btn-secondary btn-sm" id="btn-items-set-all-99" type="button">Set All Owned to 99</button>
          <button class="btn btn-warn btn-sm" id="btn-items-unlock-safe" type="button" title="Add all regular items (skips Key Items)">Add All Regular Items</button>
          <input type="number" id="inventory-add-id" placeholder="ID" min="1" aria-label="Item ID to add" style="width:72px; padding:5px 8px; background:var(--bg-input); border:1px solid var(--border-color); border-radius:var(--radius-sm); color:var(--text-primary); font-size:0.82rem;">
          <input type="number" id="inventory-add-qty" value="99" min="1" title="Quantity" aria-label="Item quantity to add" style="width:64px; padding:5px 8px; background:var(--bg-input); border:1px solid var(--border-color); border-radius:var(--radius-sm); color:var(--text-primary); font-size:0.82rem;">
          <button class="btn btn-primary btn-sm" id="btn-add-item-dialog" type="button">+ Add Item</button>
        </div>
      </div>
      <div class="items-card-grid" id="inventory-cards-container"></div>
    </div>

    <!-- TAB 3: WEAPONS -->
    <div class="section-panel" id="tab-weapons">
      <div style="background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:12px 16px; display:flex; flex-wrap:wrap; justify-content:space-between; gap:12px;">
        <input type="text" id="weapons-search" placeholder="Filter by weapon ID or name..." style="flex:1 1 200px; min-width:0; padding:7px 11px; background:var(--bg-input); border:1px solid var(--border-color); border-radius:var(--radius-sm); color:var(--text-primary); font-size:0.84rem;">
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <label style="font-size:0.82rem; color:var(--text-secondary); cursor:pointer; display:flex; align-items:center; gap:6px;">
            <input type="checkbox" id="weapons-owned-only" checked> Owned only (&gt;0)
          </label>
          <select id="weapons-picker-select" style="display:none; height:34px; line-height:1.2; min-width:0; max-width:240px; padding:4px 8px; background:var(--bg-input); border:1px solid var(--border-color); border-radius:var(--radius-sm); color:var(--text-primary); font-size:0.82rem;"></select>
          <button class="btn btn-secondary btn-sm" id="btn-weapons-set-all-99" type="button">Set Owned to 99</button>
          <button class="btn btn-warn btn-sm" id="btn-weapons-unlock-all" type="button">Grant All DB Weapons</button>
          <input type="number" id="weapons-add-id" placeholder="ID" min="1" aria-label="Weapon ID to add" style="width:72px; padding:5px 8px; background:var(--bg-input); border:1px solid var(--border-color); border-radius:var(--radius-sm); color:var(--text-primary); font-size:0.82rem;">
          <button class="btn btn-primary btn-sm" id="btn-add-weapon-dialog" type="button">+ Add Weapon</button>
        </div>
      </div>
      <div class="items-card-grid" id="weapons-cards-container"></div>
    </div>

    <!-- TAB 4: ARMORS -->
    <div class="section-panel" id="tab-armors">
      <div style="background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:12px 16px; display:flex; flex-wrap:wrap; justify-content:space-between; gap:12px;">
        <input type="text" id="armors-search" placeholder="Filter by armor ID or name..." style="flex:1 1 200px; min-width:0; padding:7px 11px; background:var(--bg-input); border:1px solid var(--border-color); border-radius:var(--radius-sm); color:var(--text-primary); font-size:0.84rem;">
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <label style="font-size:0.82rem; color:var(--text-secondary); cursor:pointer; display:flex; align-items:center; gap:6px;">
            <input type="checkbox" id="armors-owned-only" checked> Owned only (&gt;0)
          </label>
          <select id="armors-picker-select" style="display:none; height:34px; line-height:1.2; min-width:0; max-width:240px; padding:4px 8px; background:var(--bg-input); border:1px solid var(--border-color); border-radius:var(--radius-sm); color:var(--text-primary); font-size:0.82rem;"></select>
          <button class="btn btn-secondary btn-sm" id="btn-armors-set-all-99" type="button">Set Owned to 99</button>
          <button class="btn btn-warn btn-sm" id="btn-armors-unlock-all" type="button">Grant All DB Armors</button>
          <input type="number" id="armors-add-id" placeholder="ID" min="1" aria-label="Armor ID to add" style="width:72px; padding:5px 8px; background:var(--bg-input); border:1px solid var(--border-color); border-radius:var(--radius-sm); color:var(--text-primary); font-size:0.82rem;">
          <button class="btn btn-primary btn-sm" id="btn-add-armor-dialog" type="button">+ Add Armor</button>
        </div>
      </div>
      <div class="items-card-grid" id="armors-cards-container"></div>
    </div>

    <!-- TAB 5: VARIABLES -->
    <div class="section-panel" id="tab-variables">
      <div style="background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:12px 16px; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px;">
        <input type="text" id="variables-search" placeholder="Filter by variable ID (#1-9999), name, or value..." style="flex:1 1 200px; min-width:0; padding:7px 11px; background:var(--bg-input); border:1px solid var(--border-color); border-radius:var(--radius-sm); color:var(--text-primary); font-size:0.84rem;">
        <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
          <label style="font-size:0.82rem; color:var(--text-secondary); cursor:pointer; display:flex; align-items:center; gap:6px;">
            <input type="checkbox" id="vars-nonzero-only" checked> Non-zero only
          </label>
          <input type="file" id="compare-save-input" style="display:none;">
          <button class="btn btn-secondary btn-sm" id="btn-compare-save-vars" type="button" title="Compare with another save file to find which variables changed">Compare save</button>
          <button class="btn btn-secondary btn-sm" id="btn-clear-compare-vars" type="button" style="display:none;">Clear Diff</button>
        </div>
      </div>
      <div id="vars-diff-banner" style="display:none; background:var(--bg-header); border:1px solid var(--accent-sand); border-radius:var(--radius-sm); padding:8px 14px; font-size:0.8rem; color:var(--accent-sand);"></div>
      <div class="items-card-grid" id="variables-cards-container"></div>
    </div>

    <!-- TAB 6: SWITCHES -->
    <div class="section-panel" id="tab-switches">
      <div style="background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:12px 16px; display:flex; flex-wrap:wrap; justify-content:space-between; gap:12px;">
        <input type="text" id="switches-search" placeholder="Filter by switch ID (#1-9999) or name..." style="flex:1 1 200px; min-width:0; padding:7px 11px; background:var(--bg-input); border:1px solid var(--border-color); border-radius:var(--radius-sm); color:var(--text-primary); font-size:0.84rem;">
        <select id="switches-filter" style="padding:6px 12px; background:var(--bg-input); border:1px solid var(--border-color); border-radius:var(--radius-sm); color:var(--text-primary); font-size:0.84rem;">
          <option value="all">All Switches</option>
          <option value="on">ON Only</option>
          <option value="off">OFF Only</option>
          <option value="diff">Changed in Diff Only</option>
        </select>
      </div>
      <div class="items-card-grid" id="switches-cards-container"></div>
    </div>

    <!-- TAB 7: DATA FILES -->
    <div class="section-panel" id="tab-datafiles">
      <div style="background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-lg); padding:24px;">
        <h3 style="font-size:1rem; color:var(--text-primary); margin-bottom:6px; font-weight:600;">Load Game Reference Data (Optional)</h3>
        <p style="color:var(--text-secondary); font-size:0.84rem; margin-bottom:16px;">
          Drop <code>Items.json</code>, <code>Weapons.json</code>, <code>Armors.json</code>, or <code>System.json</code> to resolve raw IDs into readable names across all tabs.
        </p>
        <div class="data-dropzone" id="data-dropzone">
          <div style="color:var(--accent-sand); margin-bottom:8px;" aria-hidden="true">
            <svg class="ico ico-lg" viewBox="0 0 24 24"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
          </div>
          <div style="font-weight:600; color:var(--text-primary); font-size:0.88rem;">Drop JSON reference files here or click to browse</div>
          <input type="file" id="data-file-input" multiple accept=".json" style="display:none;">
        </div>
        <div style="margin-top:14px; display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
          <span style="font-size:0.78rem; color:var(--text-secondary);">Japanese RPG files auto-decode stats &amp; tags offline.</span>
          <button class="btn btn-secondary btn-sm" id="btn-translate-jp" type="button" style="display:none;">Translate JP (Browser AI)</button>
        </div>
        <div id="datafiles-status-list" style="margin-top:12px; display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:10px;"></div>
      </div>
    </div>

    <!-- TAB 8: RAW TREE -->
    <div class="section-panel" id="tab-raw">
      <div style="background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:10px 14px; display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
        <input type="text" id="raw-search-input" placeholder="Search property path or value..." style="flex:1 1 180px; min-width:0; padding:7px 11px; background:var(--bg-input); border:1px solid var(--border-color); border-radius:var(--radius-sm); color:var(--text-primary); font-size:0.84rem;">
        <span id="raw-showing-label" class="meta-pill">0 entries</span>
      </div>
      <div style="background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-md); overflow-x:auto; max-width:100%;">
        <table style="width:100%; min-width:560px; border-collapse:collapse; font-size:0.82rem;">
          <thead>
            <tr style="background:var(--bg-header); text-align:left; color:var(--text-secondary); border-bottom:1px solid var(--border-color);">
              <th style="padding:10px 14px; width:35%;">Property Path</th>
              <th style="padding:10px 14px; width:10%;">Type</th>
              <th style="padding:10px 14px; width:25%;">Original</th>
              <th style="padding:10px 14px; width:25%;">Current Value</th>
              <th style="padding:10px 14px; width:5%;">Reset</th>
            </tr>
          </thead>
          <tbody id="raw-tbody"></tbody>
        </table>
      </div>
    </div>
  </div>

  <!-- ========================================================= -->
  <!-- 3. GAME DATABASE MODDER STUDIO                            -->
  <!-- ========================================================= -->
  <div id="db-modder-screen">
    <!-- Top Multi-File Drop Guide -->
    <div class="db-drop-banner" id="db-drop-banner">
      <div style="display:flex; align-items:center; gap:14px;">
        <div style="color:var(--accent-sand); display:flex; align-items:center;" aria-hidden="true">
          <svg class="ico ico-lg" viewBox="0 0 24 24"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
        </div>
        <div>
          <div style="font-weight:600; font-size:0.92rem; color:var(--text-primary);">Drop Database JSON files here or click to browse (Multi-file supported)</div>
          <div style="font-size:0.78rem; color:var(--text-secondary);">
            Locate files in your game's <code>data/</code> or <code>www/data/</code> folder (<code>Weapons.json</code>, <code>Armors.json</code>, <code>Items.json</code>, <code>Skills.json</code>, <code>Enemies.json</code>, <code>Classes.json</code>, <code>Actors.json</code>, <code>States.json</code>, <code>System.json</code>) and drop them together.
          </div>
        </div>
      </div>
      <input type="file" id="db-multi-file-input" multiple accept=".json" style="display:none;">
    </div>

    <!-- Category Status Cards -->
    <div class="db-slot-grid">
      <button class="db-cat-btn active" data-cat="weapons" id="slot-btn-weapons" type="button">
        <div class="db-slot-top">
          <span>Weapons</span>
          <span id="db-slot-file-weapons" style="font-size:0.78rem; font-family:var(--font-mono); color:var(--text-secondary);">Weapons.json</span>
        </div>
        <div class="db-slot-sub">
          <span id="db-slot-status-weapons">Not loaded</span>
          <span id="db-slot-mod-weapons" style="color:var(--accent-sage-bright); font-weight:600; font-family:var(--font-mono);"></span>
        </div>
      </button>

      <button class="db-cat-btn" data-cat="armors" id="slot-btn-armors" type="button">
        <div class="db-slot-top">
          <span>Armors</span>
          <span id="db-slot-file-armors" style="font-size:0.78rem; font-family:var(--font-mono); color:var(--text-secondary);">Armors.json</span>
        </div>
        <div class="db-slot-sub">
          <span id="db-slot-status-armors">Not loaded</span>
          <span id="db-slot-mod-armors" style="color:var(--accent-sage-bright); font-weight:600; font-family:var(--font-mono);"></span>
        </div>
      </button>

      <button class="db-cat-btn" data-cat="items" id="slot-btn-items" type="button">
        <div class="db-slot-top">
          <span>Items</span>
          <span id="db-slot-file-items" style="font-size:0.78rem; font-family:var(--font-mono); color:var(--text-secondary);">Items.json</span>
        </div>
        <div class="db-slot-sub">
          <span id="db-slot-status-items">Not loaded</span>
          <span id="db-slot-mod-items" style="color:var(--accent-sage-bright); font-weight:600; font-family:var(--font-mono);"></span>
        </div>
      </button>

      <button class="db-cat-btn" data-cat="skills" id="slot-btn-skills" type="button">
        <div class="db-slot-top">
          <span>Skills</span>
          <span id="db-slot-file-skills" style="font-size:0.78rem; font-family:var(--font-mono); color:var(--text-secondary);">Skills.json</span>
        </div>
        <div class="db-slot-sub">
          <span id="db-slot-status-skills">Not loaded</span>
          <span id="db-slot-mod-skills" style="color:var(--accent-sage-bright); font-weight:600; font-family:var(--font-mono);"></span>
        </div>
      </button>

      <button class="db-cat-btn" data-cat="enemies" id="slot-btn-enemies" type="button">
        <div class="db-slot-top">
          <span>Enemies</span>
          <span id="db-slot-file-enemies" style="font-size:0.78rem; font-family:var(--font-mono); color:var(--text-secondary);">Enemies.json</span>
        </div>
        <div class="db-slot-sub">
          <span id="db-slot-status-enemies">Not loaded</span>
          <span id="db-slot-mod-enemies" style="color:var(--accent-sage-bright); font-weight:600; font-family:var(--font-mono);"></span>
        </div>
      </button>

      <button class="db-cat-btn" data-cat="classes" id="slot-btn-classes" type="button">
        <div class="db-slot-top">
          <span>Classes</span>
          <span id="db-slot-file-classes" style="font-size:0.78rem; font-family:var(--font-mono); color:var(--text-secondary);">Classes.json</span>
        </div>
        <div class="db-slot-sub">
          <span id="db-slot-status-classes">Not loaded</span>
          <span id="db-slot-mod-classes" style="color:var(--accent-sage-bright); font-weight:600; font-family:var(--font-mono);"></span>
        </div>
      </button>

      <button class="db-cat-btn" data-cat="actors" id="slot-btn-actors" type="button">
        <div class="db-slot-top">
          <span>Actors</span>
          <span id="db-slot-file-actors" style="font-size:0.78rem; font-family:var(--font-mono); color:var(--text-secondary);">Actors.json</span>
        </div>
        <div class="db-slot-sub">
          <span id="db-slot-status-actors">Not loaded</span>
          <span id="db-slot-mod-actors" style="color:var(--accent-sage-bright); font-weight:600; font-family:var(--font-mono);"></span>
        </div>
      </button>
    </div>

    <div class="db-ref-status-bar" id="db-ref-status-bar" aria-live="polite">
      <span style="font-size:0.74rem; font-weight:600; text-transform:uppercase; letter-spacing:0.04em;">Reference Data:</span>
      <span class="db-ref-pill" id="db-ref-states-pill">States.json: Not loaded</span>
      <span class="db-ref-pill" id="db-ref-system-pill">System.json: Not loaded</span>
    </div>

    <!-- Active Category Toolbar & Bulk Actions -->
    <div class="db-toolbar">
      <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
        <span style="font-size:0.92rem; font-weight:700; color:var(--accent-sand); letter-spacing:0.03em; text-transform:uppercase;" id="db-label-type">WEAPONS DATABASE</span>
        <span class="meta-pill" style="color:var(--text-primary);" id="db-label-filename">Weapons.json</span>
        <span class="meta-pill" id="db-label-count">0 ITEMS</span>
        <span class="meta-pill" style="color:var(--accent-sage-bright); border-color:var(--accent-sage); display:none;" id="db-label-modified">0 MODIFIED</span>
        <button class="btn btn-secondary btn-sm" id="btn-db-translate-jp" type="button" style="display:none;" title="Translate Japanese names (offline)">Translate JP</button>
      </div>

      <!-- Bulk Quick-Mod Actions for Current File -->
      <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;" id="db-bulk-actions">
        <!-- Populated dynamically per category -->
      </div>
    </div>

    <!-- Master - Detail Layout -->
    <div class="db-layout">
      <!-- Left List Panel -->
      <div class="db-list-panel">
        <div class="db-search-box" style="display:flex; flex-direction:column; gap:8px;">
          <input type="text" class="db-search-input" id="db-search-input" placeholder="Search by ID, name, or description...">
          <div style="display:flex; align-items:center; justify-content:space-between; font-size:0.75rem; color:var(--text-secondary);">
            <label style="cursor:pointer; display:flex; align-items:center; gap:6px;">
              <input type="checkbox" id="db-filter-modified"> Modified only
            </label>
            <span id="db-list-showing-label" style="font-family:var(--font-mono);">0 entries</span>
          </div>
        </div>
        <div class="db-items-scroll" id="db-items-list-container">
          <!-- Dynamically populated list rows -->
        </div>
      </div>

      <!-- Right Detail Panel -->
      <div class="db-detail-panel" id="db-detail-container">
        <div style="text-align:center; padding:64px 20px; color:var(--text-secondary);">
          <div style="font-size:1rem; font-weight:500; color:var(--text-primary);">No Database Loaded</div>
          <div style="font-size:0.875rem; margin-top:6px;">Drop <code>Weapons.json</code>, <code>Armors.json</code>, <code>Items.json</code>, or <code>Skills.json</code> from your game's <code>data/</code> directory.</div>
        </div>
      </div>
    </div>
  </div>

        </div>
      </div>
      <div id="studio-confirm-modal" class="confirm-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-modal-title" aria-describedby="confirm-modal-msg" style="display:none;">
        <div class="confirm-dialog">
          <h3 id="confirm-modal-title">Confirm Action</h3>
          <p id="confirm-modal-msg"></p>
          <div class="confirm-actions">
            <button class="btn btn-secondary btn-sm" id="btn-confirm-cancel" type="button">Cancel</button>
            <button class="btn btn-danger btn-sm" id="btn-confirm-ok" type="button">Confirm</button>
          </div>
        </div>
      </div>
      <div id="diff-modal" class="confirm-backdrop" role="dialog" aria-modal="true" aria-labelledby="diff-modal-title" style="display:none;">
        <div class="confirm-dialog diff-dialog">
          <div class="diff-modal-header">
            <h3 id="diff-modal-title">Review Save Changes</h3>
            <span class="meta-pill" id="diff-modal-summary">0 changes</span>
          </div>
          <div id="diff-modal-validation" style="display:none; flex-direction:column; gap:8px;"></div>
          <div class="diff-table-wrap" id="diff-modal-table-wrap">
            <table class="diff-table">
              <thead>
                <tr>
                  <th>Path</th>
                  <th>Type</th>
                  <th>Before</th>
                  <th>After</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody id="diff-modal-tbody"></tbody>
            </table>
          </div>
          <label class="diff-backup-opt">
            <input type="checkbox" id="chk-auto-backup" checked>
            <span>Auto-download original .bak backup before saving</span>
          </label>
          <div class="confirm-actions">
            <button class="btn btn-secondary btn-sm" id="btn-modal-bak" type="button">Download .bak Only</button>
            <button class="btn btn-secondary btn-sm" id="btn-modal-cancel" type="button">Cancel</button>
            <button class="btn btn-primary btn-sm" id="btn-modal-download" type="button">Confirm &amp; Download</button>
          </div>
        </div>
      </div>
      <div id="help-modal" class="confirm-backdrop" role="dialog" aria-modal="true" aria-labelledby="help-modal-title" style="display:none;">
        <div class="confirm-dialog help-dialog">
          <div class="diff-modal-header">
            <h3 id="help-modal-title">Quick Guide &amp; Shortcuts</h3>
            <button class="btn btn-secondary btn-sm" id="btn-help-close-top" type="button" aria-label="Close help dialog">Close</button>
          </div>
          <div class="help-grid">
            <div class="help-card">
              <h4>1. Save Folder Locations</h4>
              <ul>
                <li><b>RPG Maker MZ</b> (<code>.rmmzsave</code>): <code>save/</code></li>
                <li><b>RPG Maker MV</b> (<code>.rpgsave</code>): <code>www/save/</code></li>
                <li><b>VX Ace / VX / XP / 2000–2003</b> (<code>.rvdata2</code>, <code>.rvdata</code>, <code>.rxdata</code>, <code>.lsd</code>): main game root folder</li>
              </ul>
            </div>
            <div class="help-card">
              <h4>2. Load Item &amp; Variable Names</h4>
              <p>Drag <code>data/Items.json</code>, <code>Weapons.json</code>, <code>Armors.json</code>, <code>Skills.json</code>, or <code>System.json</code> (from <code>data/</code> or <code>www/data/</code>) into the <b>Data Files (.json)</b> tab to resolve raw IDs into game names.</p>
            </div>
            <div class="help-card">
              <h4>3. Restore from .bak Backup</h4>
              <p>To restore an original save, remove the <code>.bak</code> suffix at the end of the backup filename (e.g. <code>file1.rmmzsave.bak</code> &rarr; <code>file1.rmmzsave</code>) and overwrite the file in your game folder.</p>
            </div>
            <div class="help-card">
              <h4>4. Keyboard Shortcuts</h4>
              <ul>
                <li><span class="kbd-tag">Ctrl+Shift+G</span> Max All Party &amp; Inventory</li>
                <li><span class="kbd-tag">Ctrl+S</span> Download edited save / JSON</li>
                <li><span class="kbd-tag">/</span> Focus active search box</li>
                <li><span class="kbd-tag">Esc</span> Close modal, menu, or clear search</li>
              </ul>
            </div>
          </div>
          <div class="confirm-actions">
            <button class="btn btn-primary btn-sm" id="btn-help-close" type="button">Got it</button>
          </div>
        </div>
      </div>
      <div class="toast" id="toast" role="status" aria-live="polite"></div>
    </div>
  </section>
</main>

<footer class="footer footer--dark" style="padding:14px 0; border-top:1px solid var(--border-subtle); flex-shrink:0;">
  <div class="wrap" style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px; font-size:0.8125rem; color:var(--text-muted);">
    <span>Universal RPG Maker Save Editor · Local workbench</span>
    <span style="display:flex; align-items:center; gap:14px; flex-wrap:wrap;"><a href="privacy.html">Privacy</a><a href="terms.html">Terms</a><a href="https://github.com/poppy2546/SaveEditOffline" target="_blank" rel="noopener noreferrer">GitHub</a><button type="button" id="btn-install-pwa" class="pwa-install-btn">Install Offline App</button></span>
  </div>
</footer>

<!-- Embedded Libraries -->
<script>${pakoCode}</script>
<script>${lzCode}</script>
<script>${rubyMarshalCode}</script>
<script>${saveFormatsCode}</script>

<!-- Application Engine -->
<script>
(function() {
  // App Mode State: 'save' or 'database'
  let currentAppMode = 'save';

  // Active Save State
  let currentFile = {
    name: '', size: 0, rawBytes: null, format: '', formatLabel: '', parsedRoot: null, originalRoot: null, engine: '', meta: {}
  };

  function getSaveLibs() {
    return {
      pako: typeof pako !== 'undefined' ? pako : null,
      LZString: typeof LZString !== 'undefined' ? LZString : null,
      RubyMarshal: typeof RubyMarshal !== 'undefined' ? RubyMarshal : null
    };
  }

  function showWithTransition(el, displayVal = 'flex') {
    if (!el) return;
    el.style.display = displayVal;
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => el.classList.add('is-open'));
    } else {
      el.classList.add('is-open');
    }
  }

  function closeWithTransition(el, ms = 125) {
    if (!el) return;
    el.classList.remove('is-open');
    const canAnimate =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
      typeof requestAnimationFrame === 'function';
    if (canAnimate) {
      setTimeout(() => {
        if (!el.classList.contains('is-open')) {
          el.style.display = 'none';
        }
      }, ms);
    } else {
      el.style.display = 'none';
    }
  }

  function showSaveErrorBanner(msg) {
    const banner = document.getElementById('save-error-banner');
    const msgEl = document.getElementById('save-error-banner-msg');
    if (msgEl) msgEl.textContent = String(msg || 'Failed to process save file.');
    showWithTransition(banner, 'flex');
  }

  function clearSaveErrorBanner() {
    const banner = document.getElementById('save-error-banner');
    const msgEl = document.getElementById('save-error-banner-msg');
    if (msgEl) msgEl.textContent = '';
    closeWithTransition(banner, 125);
  }

  const btnDismissSaveError = document.getElementById('btn-dismiss-save-error');
  if (btnDismissSaveError) btnDismissSaveError.onclick = clearSaveErrorBanner;

  // Multi-file Database Store (keeps Weapons, Armors, Items, Skills, Enemies, Classes, Actors in memory simultaneously)
  const dbStore = {
    weapons: null,
    armors: null,
    items: null,
    skills: null,
    enemies: null,
    classes: null,
    actors: null
  };

  // Active Database State
  let currentDb = {
    category: 'weapons',
    fileName: 'Weapons.json',
    fileHandle: null,
    items: [],
    origItemsJson: '[]',
    selectedId: null,
    modifiedIds: new Set()
  };

  const gameData = {
    items: {}, itemTypes: {}, weapons: {}, armors: {}, skills: {}, states: {},
    elements: {}, equipTypes: {}, skillTypes: {}, weaponTypes: {}, armorTypes: {},
    variables: {}, switches: {},
    meta: { items: {}, weapons: {}, armors: {}, skills: {}, states: {} },
    rawArrays: { items: null, weapons: null, armors: null, skills: null, states: null },
    noteTagSchemas: { weapons: [], armors: [] },
    aiTrans: {}
  };
  let compareBaseline = null;
  let flatEntries = [];
  let activeCharacterIndex = 1;
  let originalGold = 0;

  // DOM Elements
  const btnModeSave = document.getElementById('btn-mode-save');
  const btnModeDb = document.getElementById('btn-mode-db');
  const headerDbActions = document.getElementById('header-db-actions');
  const appBadgeMode = document.getElementById('app-badge-mode');

  const uploadSection = document.getElementById('upload-section');
  const saveEditorScreen = document.getElementById('save-editor-screen');
  const dbModderScreen = document.getElementById('db-modder-screen');

  const labelFilename = document.getElementById('label-filename');
  const labelFormat = document.getElementById('label-format');
  const labelSize = document.getElementById('label-size');
  const labelChanges = document.getElementById('label-changes');

  let toastTimer = null;
  let toastRemainingMs = 0;
  let toastStartedAt = 0;
  const toastRootEl = document.getElementById('toast');
  function scheduleToastHide(ms) {
    const t = toastRootEl || document.getElementById('toast');
    if (!t) return;
    if (toastTimer) clearTimeout(toastTimer);
    toastRemainingMs = ms;
    toastStartedAt = Date.now();
    toastTimer = setTimeout(() => {
      t.className = 'toast';
      toastTimer = null;
      toastRemainingMs = 0;
    }, ms);
  }
  if (toastRootEl) {
    toastRootEl.onmouseenter = () => {
      if (!toastTimer) return;
      clearTimeout(toastTimer);
      toastTimer = null;
      toastRemainingMs = Math.max(800, toastRemainingMs - (Date.now() - toastStartedAt));
    };
    toastRootEl.onmouseleave = () => {
      if (!toastTimer && toastRootEl.classList.contains('show') && toastRemainingMs > 0) {
        scheduleToastHide(toastRemainingMs);
      }
    };
  }
  function showToast(msg, type = 'info', undoFn = null) {
    const t = toastRootEl || document.getElementById('toast');
    if (!t) return;
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
    if (typeof undoFn === 'function' && typeof document.createElement === 'function') {
      t.textContent = '';
      const span = document.createElement('span');
      span.textContent = msg;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toast-undo';
      btn.textContent = 'Undo';
      btn.onclick = () => {
        if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
        toastRemainingMs = 0;
        t.className = 'toast';
        undoFn();
      };
      t.appendChild(span);
      t.appendChild(btn);
    } else {
      t.textContent = msg;
    }
    t.className = 'toast show ' + type;
    const duration = undoFn ? 6000 : ((type === 'danger' || type === 'error') ? 4500 : (type === 'warn' ? 3500 : 2600));
    scheduleToastHide(duration);
  }

  const activeModalStack = [];
  function openModalOverlay(modal, opts = {}) {
    if (!modal) return () => {};
    if (typeof modal._closeActiveModal === 'function') {
      modal._closeActiveModal(false, true);
    }
    const prevFocus = document.activeElement;
    const triggerEl = opts.triggerEl || null;
    if (triggerEl && typeof triggerEl.setAttribute === 'function') {
      triggerEl.setAttribute('aria-expanded', 'true');
    }
    activeModalStack.push(modal);
    showWithTransition(modal, 'flex');

    const close = (result = false, silent = false) => {
      const idx = activeModalStack.lastIndexOf(modal);
      if (idx !== -1) activeModalStack.splice(idx, 1);
      modal._closeActiveModal = null;
      if (typeof document.removeEventListener === 'function') {
        document.removeEventListener('keydown', onKey);
      }
      modal.onclick = null;
      if (triggerEl && typeof triggerEl.setAttribute === 'function') {
        triggerEl.setAttribute('aria-expanded', 'false');
      }
      closeWithTransition(modal, 125);
      if (!silent && prevFocus && typeof prevFocus.focus === 'function') {
        prevFocus.focus();
      }
      if (!silent && typeof opts.onClose === 'function') {
        opts.onClose(result);
      }
    };

    const onKey = (e) => {
      if (activeModalStack[activeModalStack.length - 1] !== modal) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (typeof e.stopPropagation === 'function') e.stopPropagation();
        close(false);
        return;
      }
      if (e.key === 'Tab') {
        const focusables = modal.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');
        if (!focusables || focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;
        if (e.shiftKey) {
          if (active === first || (typeof modal.contains === 'function' && !modal.contains(active))) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (active === last || (typeof modal.contains === 'function' && !modal.contains(active))) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    modal._closeActiveModal = close;
    if (typeof document.addEventListener === 'function') {
      document.addEventListener('keydown', onKey);
    }
    modal.onclick = (e) => { if (e && e.target === modal) close(false); };
    if (opts.focusEl && typeof opts.focusEl.focus === 'function') {
      opts.focusEl.focus();
    }
    return close;
  }

  function closeModalOverlay(modal, result = false) {
    if (!modal) return;
    if (typeof modal._closeActiveModal === 'function') {
      modal._closeActiveModal(result);
    } else {
      closeWithTransition(modal, 125);
    }
  }

  function openConfirmDialog({ title, message, confirmLabel = 'Confirm', danger = true, onConfirm }) {
    const modal = document.getElementById('studio-confirm-modal');
    if (!modal || typeof document.addEventListener !== 'function') {
      return typeof onConfirm === 'function' ? onConfirm() : undefined;
    }
    const titleEl = document.getElementById('confirm-modal-title');
    const msgEl = document.getElementById('confirm-modal-msg');
    const btnOk = document.getElementById('btn-confirm-ok');
    const btnCancel = document.getElementById('btn-confirm-cancel');

    if (titleEl) titleEl.textContent = title || 'Confirm Action';
    if (msgEl) msgEl.textContent = message || '';
    if (btnOk) {
      btnOk.textContent = confirmLabel;
      btnOk.className = 'btn btn-sm ' + (danger ? 'btn-danger' : 'btn-warn');
    }

    const close = openModalOverlay(modal, {
      focusEl: btnCancel,
      onClose: (confirmed) => {
        if (btnCancel) btnCancel.onclick = null;
        if (btnOk) btnOk.onclick = null;
        if (confirmed && typeof onConfirm === 'function') onConfirm();
      }
    });
    if (btnCancel) btnCancel.onclick = () => close(false);
    if (btnOk) btnOk.onclick = () => close(true);
  }

  const btnOpenHelp = document.getElementById('btn-open-help');
  const helpModalEl = document.getElementById('help-modal');
  const btnHelpClose = document.getElementById('btn-help-close');
  const btnHelpCloseTop = document.getElementById('btn-help-close-top');
  function closeHelpModal() {
    closeModalOverlay(helpModalEl, false);
  }
  function openHelpModal() {
    if (!helpModalEl) return;
    openModalOverlay(helpModalEl, {
      triggerEl: btnOpenHelp,
      focusEl: btnHelpClose || btnHelpCloseTop
    });
  }
  if (btnOpenHelp) btnOpenHelp.onclick = openHelpModal;
  if (btnHelpClose) btnHelpClose.onclick = closeHelpModal;
  if (btnHelpCloseTop) btnHelpCloseTop.onclick = closeHelpModal;

  function formatBytes(b) {
    if (!b) return '0 B';
    const k = 1024, s = ['B','KB','MB'];
    const i = Math.floor(Math.log(b)/Math.log(k));
    return parseFloat((b/Math.pow(k,i)).toFixed(1)) + ' ' + s[i];
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/[\\u200e\\u200f\\u202a-\\u202e\\u2066-\\u2069]/g, '')
      .replace(/[\\u{E0000}-\\u{E007F}]/gu, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function isSafeKey(k) {
    const s = String(k);
    return s !== '__proto__' && s !== 'constructor' && s !== 'prototype';
  }

  function sanitizeDownloadName(name, fallback) {
    const cleaned = String(name || '')
      .replace(/[\\u200e\\u200f\\u202a-\\u202e\\u2066-\\u2069]/g, '')
      .replace(/[\\u{E0000}-\\u{E007F}]/gu, '')
      .replace(/[<>:"/\\\\|?*\\x00-\\x1f]/g, '_')
      .replace(/^[.\\s]+|[.\\s]+$/g, '');
    return cleaned || fallback;
  }

  function triggerBlobDownload(blob, fileName, fallback) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = sanitizeDownloadName(fileName, fallback);
    document.body.appendChild(a);
    a.click();
    if (typeof document.body.removeChild === 'function') document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function isDangerousFormula(formula) {
    if (typeof formula !== 'string' || !formula) return false;
    return /\\b(require|child_process|process|globalThis|window|document|Function|eval|fetch|XMLHttpRequest|WebSocket|localStorage)\\b/i.test(formula);
  }

  function safeJsonStringify(root, space = 2, maxNodes = 250000) {
    const ancestors = [];
    let count = 0;
    return JSON.stringify(root, function(key, val) {
      if (++count > maxNodes) {
        throw new Error('Object graph exceeds safe serialization limit (possible reference amplification attack)');
      }
      if (typeof val === 'object' && val !== null) {
        while (ancestors.length > 0 && ancestors[ancestors.length - 1] !== this) {
          ancestors.pop();
        }
        if (ancestors.includes(val)) return '[Circular]';
        ancestors.push(val);
      }
      return val;
    }, space);
  }

  function getJsonExArray(val, depth = 0) {
    if (!val || depth > 8) return [];
    if (Array.isArray(val)) return val;
    if (typeof val === 'object') {
      if (Array.isArray(val.__table_data__)) return val.__table_data__;
      if (Array.isArray(val['@a'])) return val['@a'];
      if (val['@data'] && typeof val['@data'] === 'object') return getJsonExArray(val['@data'], depth + 1);
      if (val._data && typeof val._data === 'object') return getJsonExArray(val._data, depth + 1);
    }
    return [];
  }

  function getPartyBag(partyObj, baseName) {
    if (!partyObj || typeof partyObj !== 'object') return {};
    const rubyKey = '@' + baseName;
    const mzKey = '_' + baseName;
    if (partyObj[rubyKey] && typeof partyObj[rubyKey] === 'object') return partyObj[rubyKey];
    if (partyObj[mzKey] && typeof partyObj[mzKey] === 'object') return partyObj[mzKey];
    if (partyObj[baseName] && typeof partyObj[baseName] === 'object') return partyObj[baseName];
    return {};
  }

  function ensurePartyBag(partyObj, baseName) {
    if (!partyObj || typeof partyObj !== 'object') return {};
    const rubyKey = '@' + baseName;
    const mzKey = '_' + baseName;
    if (partyObj[rubyKey] && typeof partyObj[rubyKey] === 'object') return partyObj[rubyKey];
    if (partyObj[mzKey] && typeof partyObj[mzKey] === 'object') return partyObj[mzKey];
    if (partyObj[baseName] && typeof partyObj[baseName] === 'object') return partyObj[baseName];
    const isRuby = currentFile.engine === 'ruby' || partyObj.__ruby_class__ || partyObj['@gold'] !== undefined;
    const targetKey = isRuby ? rubyKey : mzKey;
    partyObj[targetKey] = {};
    return partyObj[targetKey];
  }

  function updateSaveHeaderButtons() {
    const hasSave = Boolean(currentFile && currentFile.parsedRoot);
    const ids = ['btn-clear-save', 'btn-revert-save', 'btn-review-download', 'btn-open-diff'];
    ids.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = hasSave ? '' : 'none';
    });
  }

  function updateDbHeaderButtons() {
    const hasAnyDb = Object.keys(dbStore).some(c => dbStore[c] && dbStore[c].items && dbStore[c].items.length > 0);
    const hasCurrentDb = Boolean(currentDb && currentDb.items && currentDb.items.length > 0);
    ['btn-clear-db-header', 'btn-db-download-all'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = hasAnyDb ? '' : 'none';
    });
    const dlBtn = document.getElementById('btn-db-download');
    if (dlBtn) dlBtn.style.display = hasCurrentDb ? '' : 'none';
  }

  // Switch App Modes
  function switchAppMode(mode) {
    const wasNotSave = currentAppMode !== 'save';
    currentAppMode = mode;
    if (mode === 'save') {
      btnModeSave.className = 'mode-btn active';
      btnModeDb.className = 'mode-btn';
      if (appBadgeMode) {
        appBadgeMode.textContent = 'SAVE EDITOR';
        appBadgeMode.className = 'badge-promax';
      }
      if (headerDbActions) headerDbActions.style.display = 'none';
      updateSaveHeaderButtons();
      if (currentFile.parsedRoot) {
        if (wasNotSave) setupVisualEditor();
        uploadSection.style.display = 'none';
        saveEditorScreen.style.display = 'flex';
        dbModderScreen.style.display = 'none';
      } else {
        uploadSection.style.display = 'flex';
        saveEditorScreen.style.display = 'none';
        dbModderScreen.style.display = 'none';
      }
    } else {
      btnModeSave.className = 'mode-btn';
      btnModeDb.className = 'mode-btn active-db';
      if (appBadgeMode) {
        appBadgeMode.textContent = 'DB MODDER';
        appBadgeMode.className = 'badge-promax';
      }
      if (headerDbActions) headerDbActions.style.display = 'flex';
      uploadSection.style.display = 'none';
      saveEditorScreen.style.display = 'none';
      dbModderScreen.style.display = 'flex';
      updateDbSlotBadges();
      renderDbBulkActions();
      renderDbMasterList();
    }
  }
  updateSaveHeaderButtons();
  updateDbHeaderButtons();

  btnModeSave.onclick = () => switchAppMode('save');
  btnModeDb.onclick = () => switchAppMode('database');
  const btnMoreActions = document.getElementById('btn-more-actions');
  const moreActionsMenu = document.getElementById('more-actions-menu');
  function closeMoreActionsMenu() {
    if (moreActionsMenu) moreActionsMenu.classList.remove('open');
    if (btnMoreActions) btnMoreActions.setAttribute('aria-expanded', 'false');
  }
  if (btnMoreActions && moreActionsMenu) {
    btnMoreActions.onclick = (e) => {
      if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
      const willOpen = !moreActionsMenu.classList.contains('open');
      moreActionsMenu.classList.toggle('open', willOpen);
      btnMoreActions.setAttribute('aria-expanded', String(willOpen));
    };
    moreActionsMenu.onclick = (e) => {
      if (e && e.target && e.target.tagName === 'BUTTON') closeMoreActionsMenu();
    };
    if (typeof document.addEventListener === 'function') {
      document.addEventListener('click', (e) => {
        if (!moreActionsMenu.classList.contains('open')) return;
        const wrap = btnMoreActions.parentElement;
        if (wrap && typeof wrap.contains === 'function' && !wrap.contains(e.target)) {
          closeMoreActionsMenu();
        }
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && moreActionsMenu.classList.contains('open')) {
          closeMoreActionsMenu();
          if (typeof btnMoreActions.focus === 'function') btnMoreActions.focus();
        }
      });
    }
  }
  const btnSelectSave = document.getElementById('btn-select-save-file');
  if (btnSelectSave) btnSelectSave.onclick = () => fileInput.click();
  document.getElementById('btn-quick-open-db').onclick = () => {
    switchAppMode('database');
    document.getElementById('btn-open-db-file').click();
  };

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
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleIncomingFiles(e.dataTransfer.files);
    }
  };
  fileInput.onchange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      handleIncomingFiles(e.target.files);
      fileInput.value = '';
    }
  };

  if (dbDropBanner && dbMultiFileInput) {
    dbDropBanner.onclick = (e) => {
      if (e.target.tagName !== 'BUTTON' && e.target.tagName !== 'INPUT') dbMultiFileInput.click();
    };
    dbDropBanner.ondrop = (e) => {
      e.preventDefault();
      e.stopPropagation();
      dbDropBanner.classList.remove('drag-over');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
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
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleIncomingFiles(e.dataTransfer.files);
    }
  });

  function handleIncomingFile(file) {
    handleIncomingFiles([file]);
  }

  function handleIncomingFiles(fileList) {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    const saveFile = files.find(f => !f.name.toLowerCase().endsWith('.json'));
    const jsonFiles = files.filter(f => f.name.toLowerCase().endsWith('.json'));
    if (saveFile) loadSaveFile(saveFile);
    if (jsonFiles.length > 0) {
      jsonFiles.forEach((f, idx) => loadDatabaseFile(f, null, !saveFile && idx === 0));
    }
  }

  // -------------------------------------------------------------
  // DATABASE MODDER LOGIC
  // -------------------------------------------------------------
  function detectDbCategory(fileName, jsonArr) {
    if (!Array.isArray(jsonArr)) return null;
    const sample = jsonArr.find(x => x && typeof x === 'object' && x.id);
    if (sample) {
      // Reject unsupported RPG Maker tables (States, Troops, Tilesets, MapInfos, CommonEvents, Animations)
      if ('restriction' in sample || 'autoRemovalTiming' in sample || 'members' in sample || 'pages' in sample ||
          'tilesetNames' in sample || 'parentId' in sample || 'list' in sample || 'frames' in sample ||
          'timings' in sample || 'effectName' in sample) {
        return null;
      }
      if ((Array.isArray(sample.params) && Array.isArray(sample.params[0])) || 'expParams' in sample || 'learnings' in sample) {
        return 'classes';
      }
      if ('classId' in sample || 'initialLevel' in sample || 'maxLevel' in sample || 'equips' in sample) {
        return 'actors';
      }
      if ('dropItems' in sample || 'actions' in sample || 'battlerName' in sample) {
        return 'enemies';
      }
      if ('wtypeId' in sample) return 'weapons';
      if ('atypeId' in sample || 'etypeId' in sample) return 'armors';
      if ('stypeId' in sample || 'mpCost' in sample || 'tpCost' in sample) return 'skills';
      if ('itypeId' in sample || 'consumable' in sample) return 'items';
    }
    const baseName = String(fileName || '').replace(/\\.json$/i, '').toLowerCase();
    if (baseName.includes('weapon')) return 'weapons';
    if (baseName.includes('armor')) return 'armors';
    if (baseName.includes('item')) return 'items';
    if (baseName.includes('skill')) return 'skills';
    if (baseName.includes('enem')) return 'enemies';
    if (baseName.includes('class')) return 'classes';
    if (baseName.includes('actor')) return 'actors';
    return null;
  }

  function isTranslationMapObject(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
    if (obj.party || obj.actors || obj.variables || obj.switches || obj.__ruby_class__) return false;
    const keys = Object.keys(obj);
    return keys.length > 0 && keys.every(k => typeof k === 'string' && typeof obj[k] === 'string');
  }

  function refreshLoadedGameDataMeta() {
    ['items', 'weapons', 'armors', 'skills'].forEach(cat => {
      const src = gameData.rawArrays ? gameData.rawArrays[cat] : null;
      if (Array.isArray(src)) syncGameDataFromArray(cat, src);
    });
  }

  function applyTranslationMapJson(fileName, obj) {
    let added = 0;
    Object.keys(obj).forEach(k => {
      if (!isSafeKey(k)) return;
      const val = String(obj[k] || '').trim();
      if (!val) return;
      gameData.aiTrans[k] = val;
      added++;
    });
    refreshLoadedGameDataMeta();
    if (currentFile && currentFile.parsedRoot) setupVisualEditor();
    if (currentAppMode === 'database') renderDbMasterList();
    renderDataFilesStatus();
    showToast(\`Loaded \${added} translations from \${fileName}\`, 'success');
    return true;
  }

  function isStatesJson(fileName, jsonArr) {
    if (!Array.isArray(jsonArr)) return false;
    const sample = jsonArr.find(x => x && typeof x === 'object' && x.id);
    if (sample) return ('restriction' in sample || 'autoRemovalTiming' in sample) && 'traits' in sample;
    return /^states(\\.json)?$/i.test(String(fileName || '').trim());
  }

  function applySystemJsonData(json) {
    if (!json || typeof json !== 'object' || Array.isArray(json)) return false;
    const mapArray = (arr, target) => {
      if (!Array.isArray(arr)) return false;
      Object.keys(target).forEach(k => delete target[k]);
      arr.forEach((n, i) => { if (i > 0 && n) target[i] = n; });
      return true;
    };
    let touched = false;
    if (Array.isArray(json.variables)) {
      gameData.variables = {};
      json.variables.forEach((n, i) => { if (n) gameData.variables[i] = n; });
      touched = true;
    }
    if (Array.isArray(json.switches)) {
      gameData.switches = {};
      json.switches.forEach((n, i) => { if (n) gameData.switches[i] = n; });
      touched = true;
    }
    if (mapArray(json.elements, gameData.elements)) touched = true;
    if (mapArray(json.equipTypes, gameData.equipTypes)) touched = true;
    if (mapArray(json.skillTypes, gameData.skillTypes)) touched = true;
    if (mapArray(json.weaponTypes, gameData.weaponTypes)) touched = true;
    if (mapArray(json.armorTypes, gameData.armorTypes)) touched = true;
    return touched;
  }

  function getStateLabel(id) {
    const nm = gameData.states && gameData.states[id];
    return nm ? \`\${nm} (#\${id})\` : \`State #\${id}\`;
  }

  function getElementLabel(id) {
    const nm = gameData.elements && gameData.elements[id];
    return nm ? \`\${nm} (#\${id})\` : \`Element #\${id}\`;
  }

  function getEquipTypeLabel(id) {
    const nm = gameData.equipTypes && gameData.equipTypes[id];
    return nm ? \`\${nm} (#\${id})\` : \`Slot #\${id}\`;
  }

  function applyDatabaseJson(fileName, json, handle = null, autoSwitch = true) {
    if (!Array.isArray(json) && json && typeof json === 'object') {
      if (isTranslationMapObject(json)) {
        return applyTranslationMapJson(fileName, json);
      }
      if (applySystemJsonData(json)) {
        refreshLoadedGameDataMeta();
        if (currentFile.parsedRoot) setupVisualEditor();
        renderDataFilesStatus();
        updateDbRefStatus();
        if (!(currentFile && currentFile.parsedRoot) && autoSwitch) {
          switchAppMode('database');
        } else if (currentAppMode === 'database' && currentDb.items.length > 0) {
          renderDbMasterList(true);
          const sel = currentDb.items.find(x => x && x.id === currentDb.selectedId);
          if (sel) renderDbDetail(sel);
        }
        showToast(\`Loaded System data (Variables/Switches/Elements) from \${fileName}\`, 'success');
        return true;
      }
      showToast(\`Skipped \${fileName}: unsupported JSON table.\`, 'warn');
      return false;
    }

    if (!Array.isArray(json)) throw new Error('Database file (.json) must be a valid RPG Maker JSON array.');

    if (isStatesJson(fileName, json)) {
      syncGameDataFromArray('states', json);
      refreshLoadedGameDataMeta();
      const count = Object.keys(gameData.states).length;
      if (currentFile.parsedRoot) setupVisualEditor();
      renderDataFilesStatus();
      updateDbRefStatus();
      if (!(currentFile && currentFile.parsedRoot) && autoSwitch) {
        switchAppMode('database');
      } else if (currentAppMode === 'database' && currentDb.items.length > 0) {
        renderDbMasterList(true);
        const sel = currentDb.items.find(x => x && x.id === currentDb.selectedId);
        if (sel) renderDbDetail(sel);
      }
      showToast(\`Loaded \${count} states from \${fileName}\`, 'success');
      return true;
    }

    const cat = detectDbCategory(fileName, json);
    if (!cat) {
      showToast(\`Skipped \${fileName}: Unsupported database file.\`, 'warn');
      return false;
    }
    const validItems = json.filter(x => x && x.id && isSafeKey(x.id));
    const hasRiskyFormula = validItems.some(x => x.damage && isDangerousFormula(x.damage.formula));

    if (gameData[cat]) {
      syncGameDataFromArray(cat, json);
      if (cat === 'skills') refreshLoadedGameDataMeta();
    }
    if (cat === 'weapons' || cat === 'armors') {
      scanNoteTagSchemas(cat, json);
    }
    if (currentFile.parsedRoot) setupVisualEditor();
    renderDataFilesStatus();

    dbStore[cat] = {
      category: cat,
      fileName: fileName,
      fileHandle: handle,
      items: json,
      origItemsJson: JSON.stringify(json),
      selectedId: validItems.length > 0 ? validItems[0].id : null,
      modifiedIds: new Set()
    };

    if (autoSwitch || !dbStore[currentDb.category] || currentDb.category === cat) {
      syncCurrentDbFromStore(cat);
    }
    switchAppMode('database');
    updateDbCategoryButtons(currentDb.category);
    updateDbSlotBadges();
    renderDbBulkActions();
    renderDbMasterList();
    if (hasRiskyFormula) {
      showToast(\`Warning: \${fileName} contains suspicious script calls in damage.formula!\`, 'danger');
    } else {
      showToast(\`Loaded \${fileName} (\${validItems.length} entries)\`, 'success');
    }
    return true;
  }

  function loadDatabaseFile(file, handle = null, autoSwitch = true) {
    if (file && file.size > 50 * 1024 * 1024) {
      showToast('File exceeds the 50MB safety limit.', 'danger');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const json = JSON.parse(reader.result);
        const isSaveJson = json && typeof json === 'object' && (
          (!Array.isArray(json) && (json.party || json.actors)) ||
          (Array.isArray(json) && json.some(x => x && (x.__ruby_class__ || x['@gold'] !== undefined || x['@data'] !== undefined)))
        );
        if (isSaveJson && !handle) {
          loadSaveFile(file);
          return;
        }
        applyDatabaseJson(file.name, json, handle, autoSwitch);
      } catch(e) {
        showToast(\`Failed to parse \${file.name}: \${e.message}\`, 'danger');
      }
    };
    reader.readAsText(file);
  }

  function syncCurrentDbFromStore(cat) {
    const defaultNames = {
      weapons: 'Weapons.json', armors: 'Armors.json', items: 'Items.json', skills: 'Skills.json',
      enemies: 'Enemies.json', classes: 'Classes.json', actors: 'Actors.json'
    };
    if (dbStore[cat]) {
      currentDb.category = cat;
      currentDb.fileName = dbStore[cat].fileName;
      currentDb.fileHandle = dbStore[cat].fileHandle;
      currentDb.items = dbStore[cat].items;
      currentDb.origItemsJson = dbStore[cat].origItemsJson;
      currentDb.selectedId = dbStore[cat].selectedId;
      currentDb.modifiedIds = dbStore[cat].modifiedIds;
    } else {
      currentDb.category = cat;
      currentDb.fileName = defaultNames[cat] || (cat.charAt(0).toUpperCase() + cat.slice(1) + '.json');
      currentDb.fileHandle = null;
      currentDb.items = [];
      currentDb.origItemsJson = '[]';
      currentDb.selectedId = null;
      currentDb.modifiedIds = new Set();
    }
  }

  function clearDatabaseCategory(cat) {
    if (!cat) cat = currentDb.category;
    if (!dbStore[cat] && (!currentDb.items || currentDb.items.length === 0)) return;
    dbStore[cat] = null;
    if (gameData && gameData[cat]) {
      gameData[cat] = {};
      if (gameData.meta && gameData.meta[cat]) gameData.meta[cat] = {};
      if (gameData.rawArrays && cat in gameData.rawArrays) gameData.rawArrays[cat] = null;
    }
    if (gameData.noteTagSchemas && (cat === 'weapons' || cat === 'armors')) {
      gameData.noteTagSchemas[cat] = [];
    }
    if (cat === 'skills') refreshLoadedGameDataMeta();
    syncCurrentDbFromStore(cat);
    updateDbCategoryButtons(cat);
    updateDbSlotBadges();
    renderDbBulkActions();
    renderDbMasterList();
    renderDataFilesStatus();
    if (currentFile && currentFile.parsedRoot) setupVisualEditor();
    if (dbMultiFileInput) dbMultiFileInput.value = '';
    showToast(\`Cleared \${cat.charAt(0).toUpperCase() + cat.slice(1)} database file.\`, 'info');
  }

  function hasUnsavedDbChanges() {
    return Object.keys(dbStore).some(c => dbStore[c] && dbStore[c].modifiedIds && dbStore[c].modifiedIds.size > 0);
  }

  function hasUnsavedChanges() {
    return (saveChanges && saveChanges.size > 0) || hasUnsavedDbChanges();
  }

  function performClearAllDatabaseFiles() {
    const allCats = ['weapons', 'armors', 'items', 'skills', 'enemies', 'classes', 'actors'];
    allCats.forEach(c => {
      dbStore[c] = null;
      if (gameData && gameData[c]) {
        gameData[c] = {};
        if (gameData.meta && gameData.meta[c]) gameData.meta[c] = {};
        if (gameData.rawArrays && c in gameData.rawArrays) gameData.rawArrays[c] = null;
      }
      if (gameData.noteTagSchemas && (c === 'weapons' || c === 'armors')) {
        gameData.noteTagSchemas[c] = [];
      }
    });
    syncCurrentDbFromStore(currentDb.category);
    updateDbCategoryButtons(currentDb.category);
    updateDbSlotBadges();
    renderDbBulkActions();
    renderDbMasterList();
    renderDataFilesStatus();
    if (currentFile && currentFile.parsedRoot) setupVisualEditor();
    if (dbMultiFileInput) dbMultiFileInput.value = '';
    showToast('All database files cleared.', 'info');
  }

  function clearAllDatabaseFiles() {
    const allCats = ['weapons', 'armors', 'items', 'skills', 'enemies', 'classes', 'actors'];
    const loaded = allCats.some(c => dbStore[c] && dbStore[c].items && dbStore[c].items.length > 0);
    if (!loaded) {
      showToast('No database files are currently loaded.', 'info');
      return;
    }
    const modCount = allCats.reduce((sum, c) => sum + (dbStore[c] && dbStore[c].modifiedIds ? dbStore[c].modifiedIds.size : 0), 0);
    openConfirmDialog({
      title: 'Clear all database files?',
      message: modCount > 0
        ? \`You have \${modCount} unsaved database modification(s). Clear all loaded database files anyway?\`
        : 'Clear all loaded database files from browser memory?',
      confirmLabel: 'Clear all',
      danger: modCount > 0,
      onConfirm: performClearAllDatabaseFiles
    });
  }

  function updateDbRefStatus() {
    const statesPill = document.getElementById('db-ref-states-pill');
    const systemPill = document.getElementById('db-ref-system-pill');
    if (statesPill) {
      const stCount = Object.keys(gameData.states || {}).length;
      statesPill.classList.toggle('loaded', stCount > 0);
      statesPill.textContent = stCount > 0 ? \`States.json: \${stCount} states\` : 'States.json: Not loaded';
    }
    if (systemPill) {
      const elemCount = Object.keys(gameData.elements || {}).length;
      const equipCount = Object.keys(gameData.equipTypes || {}).length;
      const varCount = Object.keys(gameData.variables || {}).length;
      const swCount = Object.keys(gameData.switches || {}).length;
      const hasSys = elemCount > 0 || equipCount > 0 || varCount > 0 || swCount > 0;
      systemPill.classList.toggle('loaded', hasSys);
      if (hasSys) {
        const parts = [];
        if (elemCount > 0) parts.push(\`\${elemCount} elem\`);
        if (equipCount > 0) parts.push(\`\${equipCount} slots\`);
        if (varCount > 0) parts.push(\`\${varCount} vars\`);
        if (swCount > 0) parts.push(\`\${swCount} sw\`);
        systemPill.textContent = \`System.json: \${parts.join(' · ')}\`;
      } else {
        systemPill.textContent = 'System.json: Not loaded';
      }
    }
  }

  function updateDbSlotBadges() {
    const defaultNames = {
      weapons: 'Weapons.json', armors: 'Armors.json', items: 'Items.json', skills: 'Skills.json',
      enemies: 'Enemies.json', classes: 'Classes.json', actors: 'Actors.json'
    };
    Object.keys(defaultNames).forEach(cat => {
      const slotBtn = document.getElementById('slot-btn-' + cat);
      const statusEl = document.getElementById('db-slot-status-' + cat);
      const modEl = document.getElementById('db-slot-mod-' + cat);
      const fileEl = document.getElementById('db-slot-file-' + cat);
      const store = dbStore[cat];
      if (!slotBtn || !statusEl || !modEl) return;

      if (store && store.items && store.items.length > 0) {
        const count = store.items.filter(x => x && x.id).length;
        slotBtn.classList.add('loaded');
        statusEl.innerHTML = \`Loaded: <b>\${count}</b> entries\`;
        statusEl.style.color = 'var(--accent-sage-bright)';
        modEl.textContent = store.modifiedIds.size > 0 ? \`\${store.modifiedIds.size} edited\` : '';
        if (fileEl) fileEl.textContent = store.fileName || defaultNames[cat];
      } else {
        slotBtn.classList.remove('loaded');
        statusEl.textContent = 'Not loaded (click or drop)';
        statusEl.style.color = 'var(--text-secondary)';
        modEl.textContent = '';
        if (fileEl) fileEl.textContent = defaultNames[cat];
      }
    });

    const modBadge = document.getElementById('db-label-modified');
    if (modBadge) {
      const modCount = currentDb.modifiedIds ? currentDb.modifiedIds.size : 0;
      modBadge.style.display = modCount > 0 ? 'inline-block' : 'none';
      modBadge.textContent = \`\${modCount} MODIFIED\`;
    }
    updateDbRefStatus();
    updateDbHeaderButtons();
  }

  function updateDbCategoryButtons(cat) {
    document.querySelectorAll('.db-cat-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-cat') === cat);
    });
    document.getElementById('db-label-filename').textContent = currentDb.fileName;
    const catTitles = {
      weapons: 'WEAPONS DATABASE',
      armors: 'ARMORS DATABASE',
      items: 'ITEMS DATABASE',
      skills: 'SKILLS DATABASE',
      enemies: 'ENEMIES DATABASE',
      classes: 'CLASSES DATABASE',
      actors: 'ACTORS DATABASE'
    };
    document.getElementById('db-label-type').textContent = catTitles[cat] || 'DATABASE MODDER';
  }

  document.querySelectorAll('.db-cat-btn').forEach(btn => {
    btn.onclick = () => {
      const cat = btn.getAttribute('data-cat');
      syncCurrentDbFromStore(cat);
      updateDbCategoryButtons(cat);
      updateDbSlotBadges();
      renderDbBulkActions();
      renderDbMasterList();
    };
  });

  function renderDbBulkActions() {
    const bulkContainer = document.getElementById('db-bulk-actions');
    if (!bulkContainer) return;
    const validItems = currentDb.items.filter(x => x && x.id);
    if (validItems.length === 0) {
      bulkContainer.innerHTML = '';
      return;
    }

    const cat = currentDb.category;
    let buttonsHtml = \`<span style="font-size:0.75rem; color:var(--text-secondary); font-weight:600; text-transform:uppercase; letter-spacing:0.03em;">Batch Actions:</span>\`;
    if (cat === 'weapons' || cat === 'armors') {
      buttonsHtml += \`
        <button class="btn btn-gold btn-sm" id="btn-bulk-god-all" type="button">\${cat==='weapons'?'All ATK/MAT 9999':'All DEF/MDF 9999'}</button>
        <button class="btn btn-secondary btn-sm" id="btn-bulk-free-all" type="button">All Price 0</button>
      \`;
    } else if (cat === 'items') {
      buttonsHtml += \`
        <button class="btn btn-warn btn-sm" id="btn-bulk-infinite-all" type="button">All Non-Consumable</button>
        <button class="btn btn-secondary btn-sm" id="btn-bulk-free-all" type="button">All Price 0</button>
        <button class="btn btn-secondary btn-sm" id="btn-bulk-zero-weight-all" type="button">All Zero Weight [0W]</button>
      \`;
    } else if (cat === 'skills') {
      buttonsHtml += \`
        <button class="btn btn-warn btn-sm" id="btn-bulk-free-mp-all" type="button">All 0 MP/TP Cost</button>
      \`;
    } else if (cat === 'enemies') {
      buttonsHtml += \`
        <button class="btn btn-gold btn-sm" id="btn-bulk-enemy-drops" type="button">All 100% Drop Rate</button>
        <button class="btn btn-secondary btn-sm" id="btn-bulk-enemy-rewards" type="button">All EXP/Gold x5</button>
        <button class="btn btn-secondary btn-sm" id="btn-bulk-enemy-1hp" type="button">All 1 HP (Easy Win)</button>
      \`;
    } else if (cat === 'classes') {
      buttonsHtml += \`
        <button class="btn btn-gold btn-sm" id="btn-bulk-class-fast-exp" type="button">All Fast EXP Curve</button>
        <button class="btn btn-secondary btn-sm" id="btn-bulk-class-lv1-skills" type="button">All Skills at Lv 1</button>
      \`;
    } else if (cat === 'actors') {
      buttonsHtml += \`
        <button class="btn btn-gold btn-sm" id="btn-bulk-actor-maxlv" type="button">All Max Level 999</button>
        <button class="btn btn-secondary btn-sm" id="btn-bulk-actor-initlv" type="button">All Initial Level 99</button>
      \`;
    }
    buttonsHtml += \`
      <button class="btn btn-secret btn-sm" id="btn-secret-db-god" type="button" title="Max stats &amp; 0 cost for all rows">Max Table Preset</button>
      <button class="btn btn-secondary btn-sm" id="btn-bulk-revert-all" type="button" title="Restore all entries in this file to original values">Revert File</button>
      <button class="btn btn-secondary btn-sm" id="btn-bulk-clear-file" type="button" title="Clear this database file">Clear File</button>
    \`;
    bulkContainer.innerHTML = buttonsHtml;

    const btnSecretDb = document.getElementById('btn-secret-db-god');
    if (btnSecretDb) {
      btnSecretDb.onclick = () => {
        openConfirmDialog({
          title: 'Apply Max Table Preset?',
          message: \`Apply max parameters and zero cost across all \${validItems.length} entries in \${currentDb.fileName}?\`,
          confirmLabel: 'Apply preset',
          danger: false,
          onConfirm: () => {
            validItems.forEach(it => {
              if (cat === 'weapons') {
                if (!it.params) it.params = [0,0,0,0,0,0,0,0];
                it.params[2] = 9999; it.params[4] = 9999;
                if (it.price !== undefined) it.price = 0;
              } else if (cat === 'armors') {
                if (!it.params) it.params = [0,0,0,0,0,0,0,0];
                it.params[3] = 9999; it.params[5] = 9999;
                if (it.price !== undefined) it.price = 0;
              } else if (cat === 'items') {
                if (it.consumable !== undefined) it.consumable = false;
                if (it.price !== undefined) it.price = 0;
                zeroItemWeight(it);
              } else if (cat === 'skills') {
                if (it.mpCost !== undefined) it.mpCost = 0;
                if (it.tpCost !== undefined) it.tpCost = 0;
              } else if (cat === 'enemies') {
                if (Array.isArray(it.dropItems)) it.dropItems.forEach(d => { if (d && d.kind > 0) d.denominator = 1; });
                if (typeof it.exp === 'number') it.exp = Math.max(100, it.exp * 10);
                if (typeof it.gold === 'number') it.gold = Math.max(100, it.gold * 10);
              } else if (cat === 'classes') {
                it.expParams = [10, 0, 0, 0];
                if (Array.isArray(it.learnings)) it.learnings.forEach(l => { if (l) l.level = 1; });
              } else if (cat === 'actors') {
                it.maxLevel = 999;
                it.initialLevel = 99;
              }
              currentDb.modifiedIds.add(it.id);
            });
            finishBulkAction('Applied Max Table Preset to all entries.');
          }
        });
      };
    }

    const btnEnemyDrops = document.getElementById('btn-bulk-enemy-drops');
    if (btnEnemyDrops) {
      btnEnemyDrops.onclick = () => {
        validItems.forEach(it => {
          if (Array.isArray(it.dropItems)) {
            it.dropItems.forEach(d => { if (d && d.kind > 0) d.denominator = 1; });
            currentDb.modifiedIds.add(it.id);
          }
        });
        finishBulkAction('Set all enemy drop rates to 100% (1/1).');
      };
    }
    const btnEnemyRewards = document.getElementById('btn-bulk-enemy-rewards');
    if (btnEnemyRewards) {
      btnEnemyRewards.onclick = () => {
        validItems.forEach(it => {
          if (typeof it.exp === 'number') it.exp *= 5;
          if (typeof it.gold === 'number') it.gold *= 5;
          currentDb.modifiedIds.add(it.id);
        });
        finishBulkAction('Multiplied all enemy EXP and Gold rewards by 5x.');
      };
    }
    const btnEnemy1Hp = document.getElementById('btn-bulk-enemy-1hp');
    if (btnEnemy1Hp) {
      btnEnemy1Hp.onclick = () => {
        validItems.forEach(it => {
          if (Array.isArray(it.params) && !Array.isArray(it.params[0])) {
            it.params[0] = 1;
            currentDb.modifiedIds.add(it.id);
          }
        });
        finishBulkAction('Set all enemy Max HP to 1.');
      };
    }
    const btnClassFastExp = document.getElementById('btn-bulk-class-fast-exp');
    if (btnClassFastExp) {
      btnClassFastExp.onclick = () => {
        validItems.forEach(it => {
          it.expParams = [10, 0, 0, 0];
          currentDb.modifiedIds.add(it.id);
        });
        finishBulkAction('Set fast leveling EXP curve on all classes.');
      };
    }
    const btnClassLv1Skills = document.getElementById('btn-bulk-class-lv1-skills');
    if (btnClassLv1Skills) {
      btnClassLv1Skills.onclick = () => {
        validItems.forEach(it => {
          if (Array.isArray(it.learnings)) {
            it.learnings.forEach(l => { if (l) l.level = 1; });
            currentDb.modifiedIds.add(it.id);
          }
        });
        finishBulkAction('Set all class skills to unlock at Level 1.');
      };
    }
    const btnActorMaxLv = document.getElementById('btn-bulk-actor-maxlv');
    if (btnActorMaxLv) {
      btnActorMaxLv.onclick = () => {
        validItems.forEach(it => {
          it.maxLevel = 999;
          currentDb.modifiedIds.add(it.id);
        });
        finishBulkAction('Set Max Level cap to 999 for all actors.');
      };
    }
    const btnActorInitLv = document.getElementById('btn-bulk-actor-initlv');
    if (btnActorInitLv) {
      btnActorInitLv.onclick = () => {
        validItems.forEach(it => {
          it.initialLevel = 99;
          currentDb.modifiedIds.add(it.id);
        });
        finishBulkAction('Set Initial Level to 99 for all actors.');
      };
    }

    const btnBulkFree = document.getElementById('btn-bulk-free-all');
    if (btnBulkFree) {
      btnBulkFree.onclick = () => {
        currentDb.items.filter(x => x && x.id).forEach(it => { if (it.price !== undefined) { it.price = 0; currentDb.modifiedIds.add(it.id); } });
        finishBulkAction('Set price to 0 for all entries.');
      };
    }
    const btnBulkGod = document.getElementById('btn-bulk-god-all');
    if (btnBulkGod) {
      btnBulkGod.onclick = () => {
        currentDb.items.filter(x => x && x.id).forEach(it => {
          if (!it.params) it.params = [0,0,0,0,0,0,0,0];
          if (cat === 'weapons') { it.params[2] = 9999; it.params[4] = 9999; }
          else { it.params[3] = 9999; it.params[5] = 9999; }
          currentDb.modifiedIds.add(it.id);
        });
        finishBulkAction('Set primary combat stats to 9999 for all entries.');
      };
    }
    const btnBulkInf = document.getElementById('btn-bulk-infinite-all');
    if (btnBulkInf) {
      btnBulkInf.onclick = () => {
        currentDb.items.filter(x => x && x.id).forEach(it => {
          if (it.consumable) { it.consumable = false; currentDb.modifiedIds.add(it.id); }
        });
        finishBulkAction('Set all items to non-consumable (infinite use).');
      };
    }
    const btnBulkWeight = document.getElementById('btn-bulk-zero-weight-all');
    if (btnBulkWeight) {
      btnBulkWeight.onclick = () => {
        currentDb.items.filter(x => x && x.id).forEach(it => {
          if (zeroItemWeight(it)) currentDb.modifiedIds.add(it.id);
        });
        finishBulkAction('Set weight tags to 0W across all items.');
      };
    }
    const btnBulkMp = document.getElementById('btn-bulk-free-mp-all');
    if (btnBulkMp) {
      btnBulkMp.onclick = () => {
        currentDb.items.filter(x => x && x.id).forEach(it => {
          it.mpCost = 0;
          it.tpCost = 0;
          currentDb.modifiedIds.add(it.id);
        });
        finishBulkAction('Set MP and TP cost to 0 for all skills.');
      };
    }
    const btnBulkRev = document.getElementById('btn-bulk-revert-all');
    if (btnBulkRev) {
      btnBulkRev.onclick = () => {
        if (!currentDb.origItemsJson) return;
        openConfirmDialog({
          title: 'Revert database file?',
          message: \`Restore all entries in \${currentDb.fileName} back to their originally loaded values?\`,
          confirmLabel: 'Revert file',
          danger: true,
          onConfirm: () => {
            currentDb.items = JSON.parse(currentDb.origItemsJson);
            currentDb.modifiedIds.clear();
            if (dbStore[cat]) {
              dbStore[cat].items = currentDb.items;
            }
            if (gameData[cat]) {
              syncGameDataFromArray(cat, currentDb.items);
              if (cat === 'skills') refreshLoadedGameDataMeta();
              renderDataFilesStatus();
            }
            if (currentFile && currentFile.parsedRoot) setupVisualEditor();
            updateDbSlotBadges();
            renderDbBulkActions();
            renderDbMasterList();
            showToast('File reset to original.', 'info');
          }
        });
      };
    }
    const btnBulkClear = document.getElementById('btn-bulk-clear-file');
    if (btnBulkClear) {
      btnBulkClear.onclick = () => {
        const modCount = currentDb.modifiedIds ? currentDb.modifiedIds.size : 0;
        openConfirmDialog({
          title: 'Clear database file?',
          message: modCount > 0
            ? \`You have \${modCount} unsaved modification(s) in \${currentDb.fileName}. Clear this file anyway?\`
            : \`Clear \${currentDb.fileName} from browser memory?\`,
          confirmLabel: 'Clear file',
          danger: modCount > 0,
          onConfirm: () => clearDatabaseCategory(cat)
        });
      };
    }
  }

  function zeroItemWeight(item) {
    if (!item || typeof item !== 'object') return false;
    let changed = false;
    if (typeof item.description === 'string') {
      if (/weight\\s*:\\s*\\d+/i.test(item.description)) {
        item.description = item.description.replace(/(weight\\s*:\\s*)\\d+(\\s*w?)/gi, '$10$2');
        changed = true;
      } else if (!item.description.includes('[0W]')) {
        item.description = (item.description ? item.description + ' ' : '') + '[0W]';
        changed = true;
      }
    }
    if (typeof item.note === 'string') {
      if (/weight\\s*:\\s*\\d+/i.test(item.note)) {
        item.note = item.note.replace(/(weight\\s*:\\s*)\\d+(\\s*w?)/gi, '$10$2');
        changed = true;
      } else if (!item.note.includes('<Weight: 0>')) {
        item.note = (item.note ? item.note + '\\n' : '') + '<Weight: 0>';
        changed = true;
      }
    } else if (item.note === undefined) {
      item.note = '<Weight: 0>';
      changed = true;
    }
    return changed;
  }

  function finishBulkAction(msg) {
    if (['items', 'weapons', 'armors', 'skills'].includes(currentDb.category)) {
      syncGameDataFromArray(currentDb.category, currentDb.items);
      if (currentDb.category === 'skills') refreshLoadedGameDataMeta();
    }
    if (currentFile && currentFile.parsedRoot) setupVisualEditor();
    updateDbSlotBadges();
    renderDbMasterList();
    const cur = currentDb.items.find(x => x && x.id === currentDb.selectedId);
    if (cur) renderDbDetail(cur);
    showToast(msg, 'success');
  }

  // Render Master List (Left Pane)
  function renderDbMasterList(skipDetailRender = false) {
    const container = document.getElementById('db-items-list-container');
    const detailContainer = document.getElementById('db-detail-container');
    const showingLabel = document.getElementById('db-list-showing-label');
    if (!container) return;
    container.innerHTML = '';

    const validItems = currentDb.items.filter(x => x && x.id);
    document.getElementById('db-label-count').textContent = \`\${validItems.length} ITEMS\`;

    if (validItems.length === 0) {
      if (showingLabel) showingLabel.textContent = 'Not loaded';
      const safeDbFileName = escapeHtml(currentDb.fileName);
      const openDbPicker = () => (dbMultiFileInput ? dbMultiFileInput.click() : fileInput.click());
      container.innerHTML = \`
        <div id="db-list-empty-dropzone" style="padding:36px 20px; text-align:center; color:var(--text-secondary); cursor:pointer; flex:1 1 auto; display:flex; flex-direction:column; align-items:center; justify-content:center;">
          <div style="font-weight:600; color:var(--text-primary); margin-bottom:6px; font-size:0.88rem;">\${safeDbFileName} is not loaded</div>
          <div style="font-size:0.78rem; margin-bottom:14px; line-height:1.5;">Drop <b>\${safeDbFileName}</b> from your game's <code>data/</code> folder or click to select.</div>
          <button class="btn btn-secondary btn-sm" id="btn-empty-load-cat" type="button">Select \${safeDbFileName}</button>
        </div>
      \`;
      const dbListDrop = document.getElementById('db-list-empty-dropzone');
      if (dbListDrop) {
        dbListDrop.onclick = (e) => {
          if (!e || !e.target || e.target.tagName !== 'BUTTON') openDbPicker();
        };
      }
      if (detailContainer) {
        detailContainer.innerHTML = \`
          <div class="studio-dropzone" id="db-detail-empty-dropzone">
            <div style="font-size:1.05rem; font-weight:600; color:var(--text-primary);">No \${safeDbFileName} File Loaded</div>
            <div style="font-size:0.84rem; margin-top:2px; color:var(--text-secondary); line-height:1.6;">
              Drop <code>Weapons.json</code>, <code>Armors.json</code>, <code>Items.json</code>, and <code>Skills.json</code><br>
              from your game's <code>data/</code> folder all at once, or click anywhere here.
            </div>
            <button class="btn btn-primary" style="margin-top:8px;" id="btn-detail-empty-browse" type="button">Browse JSON File(s)</button>
          </div>
        \`;
        const dbDetailDrop = document.getElementById('db-detail-empty-dropzone');
        if (dbDetailDrop) {
          dbDetailDrop.onclick = (e) => {
            if (!e || !e.target || e.target.tagName !== 'BUTTON') openDbPicker();
          };
          dbDetailDrop.ondragover = (e) => { e.preventDefault(); dbDetailDrop.classList.add('drag-over'); };
          dbDetailDrop.ondragleave = () => { dbDetailDrop.classList.remove('drag-over'); };
          dbDetailDrop.ondrop = (e) => {
            e.preventDefault();
            e.stopPropagation();
            dbDetailDrop.classList.remove('drag-over');
            if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
              handleIncomingFiles(e.dataTransfer.files);
            }
          };
        }
        const b2 = document.getElementById('btn-detail-empty-browse');
        if (b2) b2.onclick = openDbPicker;
      }
      const b1 = document.getElementById('btn-empty-load-cat');
      if (b1) b1.onclick = openDbPicker;
      return;
    }

    const q = (document.getElementById('db-search-input').value || '').trim().toLowerCase();
    const onlyModEl = document.getElementById('db-filter-modified');
    const onlyMod = onlyModEl && onlyModEl.checked;

    let shownCount = 0;
    const cleanQ = q.replace(/^#/, '');
    validItems.forEach(item => {
      const name = item.name || '(Unnamed)';
      const idStr = String(item.id);
      const desc = item.description || '';
      const meta = decodeEntitySummary(item, currentDb.category);
      if (onlyMod && !currentDb.modifiedIds.has(item.id)) return;
      if (q && !idStr.includes(cleanQ) && !name.toLowerCase().includes(q) && !desc.toLowerCase().includes(q) && !meta.searchBlob.includes(q)) return;

      shownCount++;
      const row = document.createElement('div');
      row.className = \`db-list-row \${currentDb.selectedId === item.id ? 'active' : ''} \${currentDb.modifiedIds.has(item.id) ? 'is-modified' : ''}\`;
      row.innerHTML = \`
        <div style="display:flex; align-items:center; gap:8px; min-width:0;">
          <span class="db-row-id">#\${escapeHtml(item.id)}</span>
          <span class="db-row-name" title="\${escapeHtml(name)}">\${escapeHtml(name)}</span>
        </div>
        <span style="font-size:0.78rem; color:var(--text-secondary); font-family:var(--font-mono); white-space:nowrap;">\${escapeHtml(getQuickPreviewBadge(item))}</span>
      \`;

      row.onclick = () => {
        currentDb.selectedId = item.id;
        if (dbStore[currentDb.category]) dbStore[currentDb.category].selectedId = item.id;
        document.querySelectorAll('.db-list-row').forEach(r => r.classList.remove('active'));
        row.classList.add('active');
        renderDbDetail(item);
      };

      container.appendChild(row);
    });

    if (showingLabel) showingLabel.textContent = \`Showing \${shownCount} / \${validItems.length}\`;

    const selectedObj = validItems.find(x => x.id === currentDb.selectedId) || validItems[0];
    if (selectedObj) {
      currentDb.selectedId = selectedObj.id;
      if (skipDetailRender !== true) renderDbDetail(selectedObj);
    }
  }

  function getQuickPreviewBadge(item) {
    const meta = decodeEntitySummary(item, currentDb.category);
    if (currentDb.category === 'weapons' || currentDb.category === 'armors') {
      const params = item.params || [];
      const atk = params[2] || 0;
      const def = params[3] || 0;
      const primary = currentDb.category === 'weapons' ? atk : def;
      if (primary === 0 && meta.badgeText) return meta.badgeText.slice(0, 26);
      return currentDb.category === 'weapons' ? \`ATK \${atk}\` : \`DEF \${def}\`;
    }
    if (currentDb.category === 'skills') {
      if ((item.mpCost || 0) === 0 && meta.badgeText) return meta.badgeText.slice(0, 26);
      return \`\${item.mpCost || 0} MP\`;
    }
    if (currentDb.category === 'items') {
      const inf = item.consumable === false ? 'INF · ' : '';
      if (meta.badgeText) return inf + meta.badgeText.slice(0, 26);
      return inf + (item.price !== undefined ? \`\${item.price} G\` : '');
    }
    if (currentDb.category === 'enemies') {
      return \`\${item.exp || 0} EXP · \${item.gold || 0} G\`;
    }
    if (currentDb.category === 'classes') {
      const skillsCount = Array.isArray(item.learnings) ? item.learnings.length : 0;
      return \`\${skillsCount} skills\`;
    }
    if (currentDb.category === 'actors') {
      return \`Lv \${item.initialLevel || 1}–\${item.maxLevel || 99}\`;
    }
    return '';
  }

  document.getElementById('db-search-input').oninput = renderDbMasterList;
  const dbFilterMod = document.getElementById('db-filter-modified');
  if (dbFilterMod) dbFilterMod.onchange = renderDbMasterList;

  function getEffectValue(item, code, field) {
    if (!Array.isArray(item.effects)) return 0;
    const eff = item.effects.find(e => e && e.code === code && (!e.dataId || e.dataId === 0));
    if (!eff) return 0;
    if (field === 'pct') return Math.round((eff.value1 || 0) * 100);
    if (code === 13) return eff.value1 ?? 0;
    return eff.value2 ?? 0;
  }

  function setEffectValue(item, code, pctVal, flatVal) {
    if (!Array.isArray(item.effects)) item.effects = [];
    let eff = item.effects.find(e => e && e.code === code && (!e.dataId || e.dataId === 0));
    if (!eff) {
      eff = { code: code, dataId: 0, value1: 0, value2: 0 };
      item.effects.push(eff);
    }
    if (code === 13) {
      eff.value1 = Number(pctVal) || 0;
      eff.value2 = 0;
    } else {
      eff.value1 = (Number(pctVal) || 0) / 100;
      eff.value2 = Number(flatVal) || 0;
    }
  }

  function getTraitValue(item, code, dataId, defaultVal = 0) {
    if (!item || !Array.isArray(item.traits)) return defaultVal;
    const t = item.traits.find(x => x && x.code === code && x.dataId === dataId);
    return t ? Number(t.value) : defaultVal;
  }

  function setTraitValue(item, code, dataId, value, removeIfDefault = true, defaultVal = 0) {
    if (!item) return;
    if (!Array.isArray(item.traits)) item.traits = [];
    const numVal = Number(value);
    const idx = item.traits.findIndex(x => x && x.code === code && x.dataId === dataId);
    if (removeIfDefault && (!Number.isFinite(numVal) || Math.abs(numVal - defaultVal) < 1e-6)) {
      if (idx >= 0) item.traits.splice(idx, 1);
      return;
    }
    if (idx >= 0) {
      item.traits[idx].value = numVal;
    } else {
      item.traits.push({ code, dataId, value: numVal });
    }
  }

  function scanNoteTagSchemas(cat, jsonArr) {
    if (!gameData.noteTagSchemas || (cat !== 'weapons' && cat !== 'armors') || !Array.isArray(jsonArr)) return;
    const tagMap = new Map();
    const tagRe = /<([A-Za-z0-9][A-Za-z0-9 _-]{1,40}):\\s*([+-]?\\d+(?:\\.\\d+)?)\\s*(%)?>/g;
    const priorityRe = /crit|dmg|damage|heal|regen|life\\s*steal|drain|absorb|passive|state|weight|eva|hit|counter|reflect|tp|mp|hp|atk|def|mat|mdf|agi|luk|rate|mult|boost|power/i;

    jsonArr.forEach(entry => {
      if (!entry || typeof entry.note !== 'string' || !entry.note) return;
      let m;
      tagRe.lastIndex = 0;
      while ((m = tagRe.exec(entry.note)) !== null) {
        const rawTag = m[1].trim();
        const key = rawTag.toLowerCase();
        const numStr = m[2];
        const hasPct = Boolean(m[3]);
        const hasPlus = numStr.startsWith('+');
        const cur = tagMap.get(key) || {
          key,
          tagName: rawTag,
          count: 0,
          hasPct: false,
          hasPlus: false,
          priority: priorityRe.test(rawTag)
        };
        cur.count += 1;
        if (hasPct) cur.hasPct = true;
        if (hasPlus) cur.hasPlus = true;
        tagMap.set(key, cur);
      }
    });

    const schemas = Array.from(tagMap.values())
      .filter(s => s.priority || s.count >= 2)
      .sort((a, b) => (Number(b.priority) - Number(a.priority)) || (b.count - a.count))
      .slice(0, 16);

    gameData.noteTagSchemas[cat] = schemas;
  }

  function getNoteTagNumber(note, schema) {
    if (typeof note !== 'string' || !note || !schema) return '';
    const esc = schema.tagName.replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&');
    const re = new RegExp(\`<\${esc}:\\\\s*([+-]?\\\\d+(?:\\\\.\\\\d+)?)\\\\s*%?>\`, 'i');
    const m = note.match(re);
    return m ? m[1].replace(/^\\+/, '') : '';
  }

  function setNoteTagNumber(note, schema, rawVal) {
    const text = typeof note === 'string' ? note : '';
    const esc = schema.tagName.replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&');
    const re = new RegExp(\`<\${esc}:\\\\s*[+-]?\\\\d+(?:\\\\.\\\\d+)?\\\\s*%?>\`, 'ig');
    const trimmed = String(rawVal == null ? '' : rawVal).trim();
    if (trimmed === '') {
      return text.replace(re, '').replace(/\\n{3,}/g, '\\n\\n').trim();
    }
    const num = Number(trimmed);
    if (!Number.isFinite(num)) return text;
    const sign = (schema.hasPlus && num > 0) ? '+' : '';
    const pct = schema.hasPct ? '%' : '';
    const formatted = \`<\${schema.tagName}: \${sign}\${num}\${pct}>\`;
    if (re.test(text)) {
      return text.replace(re, formatted);
    }
    return text ? \`\${text.trimEnd()}\\n\${formatted}\` : formatted;
  }

  function refreshDbDecodedHint(item) {
    const hint = document.getElementById('db-decoded-hint');
    if (!hint || !item) return;
    const summary = decodeEntitySummary(item, currentDb.category);
    hint.textContent = summary.badgeText ? \`Decoded: \${summary.badgeText}\` : '';
    hint.style.display = summary.badgeText ? '' : 'none';
  }

  function buildEquipTraitsMeta(t) {
    const pNames = ['MHP', 'MMP', 'ATK', 'DEF', 'MAT', 'MDF', 'AGI', 'LUK'];
    const spNames = { 0: 'Aggro Rate', 1: 'Guard Effect', 2: 'Recovery Rate', 3: 'Pharmacology', 4: 'MP Cost Rate', 5: 'TP Charge Rate', 6: 'Physical DMG Rate', 7: 'Magical DMG Rate', 8: 'Floor DMG Rate', 9: 'EXP Rate' };
    const exNames = ['Hit Rate', 'Evasion', 'Crit Rate', 'Crit Evasion', 'Magic Evasion', 'Magic Reflect', 'Counter Attack', 'HP Regen', 'MP Regen', 'TP Regen'];
    const partyNames = ['Half Encounter', 'No Encounter', 'No Surprise', 'Preemptive Up', 'Gold x2', 'Drop x2'];
    if (!t || typeof t !== 'object') return { label: 'Unknown Trait', unit: '', isPct: false, editable: false };
    switch (t.code) {
      case 11: return { label: \`Element Rate: \${getElementLabel(t.dataId)}\`, unit: '%', isPct: true, editable: true };
      case 13: return { label: \`State Resist: \${getStateLabel(t.dataId)}\`, unit: '%', isPct: true, editable: true };
      case 14: return { label: \`State Immunity: \${getStateLabel(t.dataId)}\`, unit: '', isPct: false, editable: false };
      case 21: return { label: \`Param Rate: \${pNames[t.dataId] || '#' + t.dataId}\`, unit: '%', isPct: true, editable: true };
      case 22: return { label: \`\${exNames[t.dataId] || 'Ex-Param #' + t.dataId}\`, unit: '%', isPct: true, editable: true };
      case 23: return { label: \`\${spNames[t.dataId] || 'Sp-Param #' + t.dataId}\`, unit: '%', isPct: true, editable: true };
      case 31: return { label: \`Attack Element: \${getElementLabel(t.dataId)}\`, unit: '', isPct: false, editable: false };
      case 32: return { label: \`Attack State: \${getStateLabel(t.dataId)}\`, unit: '%', isPct: true, editable: true };
      case 34: return { label: 'Attack Times+', unit: 'hits', isPct: false, editable: true };
      case 43: {
        const sk = (gameData.skills && gameData.skills[t.dataId]) ? \`\${gameData.skills[t.dataId]} (#\${t.dataId})\` : \`Skill #\${t.dataId}\`;
        return { label: \`Add Skill: \${sk}\`, unit: '', isPct: false, editable: false };
      }
      case 53: return { label: \`Lock Equip: \${getEquipTypeLabel(t.dataId)}\`, unit: '', isPct: false, editable: false };
      case 54: return { label: \`Seal Equip: \${getEquipTypeLabel(t.dataId)}\`, unit: '', isPct: false, editable: false };
      case 55: return { label: t.dataId === 1 ? 'Slot Type: Dual Wield' : \`Slot Type #\${t.dataId}\`, unit: '', isPct: false, editable: false };
      case 61: return { label: 'Action Times+', unit: '%', isPct: true, editable: true };
      case 62: {
        const flags = ['Auto Battle', 'Guard', 'Substitute', 'Preserve TP'];
        return { label: \`Special Flag: \${flags[t.dataId] || '#' + t.dataId}\`, unit: '', isPct: false, editable: false };
      }
      case 64: return { label: \`Party Ability: \${partyNames[t.dataId] || '#' + t.dataId}\`, unit: '', isPct: false, editable: false };
      default: return { label: \`Trait Code \${t.code} (ID #\${t.dataId})\`, unit: '', isPct: false, editable: true };
    }
  }

  function renderEquipTraitsHtml(item, cat) {
    const critPct = Math.round(getTraitValue(item, 22, 2, 0) * 100);
    const hitPct = Math.round(getTraitValue(item, 22, 0, 0) * 100);
    const evaPct = Math.round(getTraitValue(item, 22, 1, 0) * 100);
    const hrgPct = Math.round(getTraitValue(item, 22, 7, 0) * 100);
    const mrgPct = Math.round(getTraitValue(item, 22, 8, 0) * 100);
    const recPct = Math.round(getTraitValue(item, 23, 2, 1) * 100);

    const quickKeys = new Set(['22:2', '22:0', '22:1', '22:7', '22:8', '23:2']);
    const traits = Array.isArray(item.traits) ? item.traits : [];
    const activeRows = traits.map((t, idx) => {
      if (!t || quickKeys.has(\`\${t.code}:\${t.dataId}\`)) return '';
      const meta = buildEquipTraitsMeta(t);
      const dispVal = meta.isPct ? Math.round((Number(t.value) || 0) * 100) : (Number(t.value) || 0);
      return \`
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; background:var(--bg-header); border:1px solid var(--border-color); border-radius:var(--radius-sm); padding:6px 10px;">
          <span style="font-size:0.8rem; color:var(--text-primary); font-weight:500;">\${escapeHtml(meta.label)}</span>
          <div style="display:flex; align-items:center; gap:6px;">
            \${meta.editable ? \`
              <input type="number" class="stat-input db-trait-row-input" data-trait-idx="\${idx}" data-is-pct="\${meta.isPct ? '1' : '0'}" value="\${escapeHtml(dispVal)}" style="width:78px; padding:4px 6px; font-size:0.82rem;">
              <span style="font-size:0.75rem; color:var(--text-secondary); min-width:22px;">\${escapeHtml(meta.unit)}</span>
            \` : ''}
            <button type="button" class="btn btn-secondary btn-sm db-trait-remove" data-trait-idx="\${idx}" style="padding:2px 8px; font-size:0.75rem;">×</button>
          </div>
        </div>
      \`;
    }).filter(Boolean).join('');

    const schemas = (gameData.noteTagSchemas && gameData.noteTagSchemas[cat]) || [];
    const noteTagFields = schemas.map((s, idx) => {
      const val = getNoteTagNumber(item.note || '', s);
      const unitHint = s.hasPct ? ' (%)' : '';
      return \`
        <div class="db-field-box">
          <span class="db-field-label">\${escapeHtml(s.tagName)}\${unitHint}</span>
          <input type="number" step="any" class="stat-input db-notetag-input" data-tag-idx="\${idx}" value="\${escapeHtml(val)}" placeholder="None">
        </div>
      \`;
    }).join('');

    return \`
      <div style="font-size:0.78rem; font-weight:600; color:var(--text-secondary); text-transform:uppercase; letter-spacing:0.04em; margin-top:6px;">Combat &amp; Regen Traits</div>
      <div class="db-field-grid">
        <div class="db-field-box">
          <span class="db-field-label">Crit Rate (%)</span>
          <input type="number" class="stat-input db-quick-trait" data-code="22" data-dataid="2" data-default="0" value="\${critPct}">
        </div>
        <div class="db-field-box">
          <span class="db-field-label">Hit Rate (%)</span>
          <input type="number" class="stat-input db-quick-trait" data-code="22" data-dataid="0" data-default="0" value="\${hitPct}">
        </div>
        <div class="db-field-box">
          <span class="db-field-label">Evasion (%)</span>
          <input type="number" class="stat-input db-quick-trait" data-code="22" data-dataid="1" data-default="0" value="\${evaPct}">
        </div>
        <div class="db-field-box">
          <span class="db-field-label">HP Regen / Turn (%)</span>
          <input type="number" class="stat-input db-quick-trait" data-code="22" data-dataid="7" data-default="0" value="\${hrgPct}">
        </div>
        <div class="db-field-box">
          <span class="db-field-label">MP Regen / Turn (%)</span>
          <input type="number" class="stat-input db-quick-trait" data-code="22" data-dataid="8" data-default="0" value="\${mrgPct}">
        </div>
        <div class="db-field-box">
          <span class="db-field-label">Recovery Rate (%)</span>
          <input type="number" class="stat-input db-quick-trait" data-code="23" data-dataid="2" data-default="1" value="\${recPct}">
        </div>
      </div>

      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-top:8px; flex-wrap:wrap;">
        <span style="font-size:0.78rem; font-weight:600; color:var(--text-secondary); text-transform:uppercase; letter-spacing:0.04em;">Additional Traits (\${activeRows ? 'Active' : 'None'})</span>
      </div>
      <div id="db-traits-list" style="display:flex; flex-direction:column; gap:6px;">
        \${activeRows || '<div style="font-size:0.78rem; color:var(--text-secondary); padding:4px 0;">No extra traits on this item.</div>'}
      </div>
      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; background:var(--bg-header); border:1px dashed var(--border-color); border-radius:var(--radius-sm); padding:8px 10px;">
        <select id="db-add-trait-code" class="stat-input" style="font-size:0.8rem; padding:5px 8px; width:auto; min-width:160px;">
          <option value="32">Attack State (%)</option>
          <option value="13">State Resist (%)</option>
          <option value="14">State Immunity</option>
          <option value="11">Element Rate (%)</option>
          <option value="31">Attack Element</option>
          <option value="21">Param Rate (%)</option>
          <option value="34">Attack Times (+Hits)</option>
          <option value="61">Action Times+ (%)</option>
          <option value="23">SP Param Rate (%)</option>
          <option value="43">Add Skill</option>
          <option value="55">Dual Wield</option>
        </select>
        <select id="db-add-trait-target" class="stat-input" style="font-size:0.8rem; padding:5px 8px; width:auto; min-width:150px;"></select>
        <input type="number" id="db-add-trait-val" class="stat-input" value="100" style="width:82px; padding:5px 8px; font-size:0.8rem;">
        <button type="button" id="btn-db-add-trait" class="btn btn-primary btn-sm">+ Add Trait</button>
      </div>

      \${schemas.length > 0 ? \`
        <div style="font-size:0.78rem; font-weight:600; color:var(--text-secondary); text-transform:uppercase; letter-spacing:0.04em; margin-top:8px;">Detected Plugin Note Tags</div>
        <div class="db-field-grid">\${noteTagFields}</div>
      \` : ''}
    \`;
  }

  function bindEquipTraitsEvents(item) {
    const cat = currentDb.category;
    if (cat !== 'weapons' && cat !== 'armors') return;

    document.querySelectorAll('.db-quick-trait').forEach(inp => {
      inp.onchange = () => {
        const code = parseInt(inp.getAttribute('data-code'));
        const dataId = parseInt(inp.getAttribute('data-dataid'));
        const defVal = parseFloat(inp.getAttribute('data-default')) || 0;
        const pct = parseFloat(inp.value);
        const val = Number.isFinite(pct) ? pct / 100 : defVal;
        setTraitValue(item, code, dataId, val, true, defVal);
        markModified(item);
        refreshDbDecodedHint(item);
        renderDbMasterList(true);
      };
    });

    document.querySelectorAll('.db-trait-row-input').forEach(inp => {
      inp.onchange = () => {
        const idx = parseInt(inp.getAttribute('data-trait-idx'));
        const isPct = inp.getAttribute('data-is-pct') === '1';
        if (!Array.isArray(item.traits) || !item.traits[idx]) return;
        const raw = parseFloat(inp.value) || 0;
        item.traits[idx].value = isPct ? (raw / 100) : raw;
        markModified(item);
        refreshDbDecodedHint(item);
        renderDbMasterList(true);
      };
    });

    document.querySelectorAll('.db-trait-remove').forEach(btn => {
      btn.onclick = () => {
        const idx = parseInt(btn.getAttribute('data-trait-idx'));
        if (!Array.isArray(item.traits) || idx < 0 || idx >= item.traits.length) return;
        item.traits.splice(idx, 1);
        markModified(item);
        renderDbDetail(item);
        renderDbMasterList(true);
      };
    });

    const selCode = document.getElementById('db-add-trait-code');
    const selTarget = document.getElementById('db-add-trait-target');
    const inpVal = document.getElementById('db-add-trait-val');
    const btnAdd = document.getElementById('btn-db-add-trait');

    const populateAddTraitTarget = () => {
      if (!selCode || !selTarget || !inpVal) return;
      const code = parseInt(selCode.value);
      const fillMap = (mapObj, fallbackPrefix, maxFallback = 20) => {
        const keys = Object.keys(mapObj || {}).map(Number).filter(n => n > 0).sort((a, b) => a - b);
        if (keys.length > 0) {
          return keys.map(id => \`<option value="\${id}">#\${id} \${escapeHtml(mapObj[id])}</option>\`).join('');
        }
        let html = '';
        for (let i = 1; i <= maxFallback; i++) html += \`<option value="\${i}">\${fallbackPrefix} #\${i}</option>\`;
        return html;
      };

      selTarget.style.display = '';
      inpVal.style.display = '';

      if (code === 32 || code === 13 || code === 14) {
        selTarget.innerHTML = fillMap(gameData.states, 'State');
        if (code === 14) { inpVal.style.display = 'none'; inpVal.value = '1'; }
        else { inpVal.value = code === 13 ? '50' : '100'; }
      } else if (code === 11 || code === 31) {
        selTarget.innerHTML = fillMap(gameData.elements, 'Element', 10);
        if (code === 31) { inpVal.style.display = 'none'; inpVal.value = '1'; }
        else { inpVal.value = '50'; }
      } else if (code === 21) {
        const pNames = ['MHP', 'MMP', 'ATK', 'DEF', 'MAT', 'MDF', 'AGI', 'LUK'];
        selTarget.innerHTML = pNames.map((n, i) => \`<option value="\${i}">\${n}</option>\`).join('');
        inpVal.value = '120';
      } else if (code === 23) {
        const spOpts = [[4, 'MP Cost Rate'], [6, 'Physical DMG Rate'], [7, 'Magical DMG Rate'], [9, 'EXP Rate'], [0, 'Aggro Rate'], [1, 'Guard Effect'], [3, 'Pharmacology'], [5, 'TP Charge Rate']];
        selTarget.innerHTML = spOpts.map(([id, nm]) => \`<option value="\${id}">\${nm}</option>\`).join('');
        inpVal.value = '100';
      } else if (code === 43) {
        selTarget.innerHTML = fillMap(gameData.skills, 'Skill');
        inpVal.style.display = 'none';
        inpVal.value = '1';
      } else if (code === 34) {
        selTarget.style.display = 'none';
        selTarget.innerHTML = '<option value="0">0</option>';
        inpVal.value = '1';
      } else if (code === 61) {
        selTarget.style.display = 'none';
        selTarget.innerHTML = '<option value="0">0</option>';
        inpVal.value = '100';
      } else if (code === 55) {
        selTarget.style.display = 'none';
        selTarget.innerHTML = '<option value="1">Dual Wield</option>';
        inpVal.style.display = 'none';
        inpVal.value = '1';
      }
    };

    if (selCode) {
      populateAddTraitTarget();
      selCode.onchange = populateAddTraitTarget;
    }

    if (btnAdd && selCode && selTarget && inpVal) {
      btnAdd.onclick = () => {
        const code = parseInt(selCode.value);
        const dataId = parseInt(selTarget.value) || 0;
        const pctCodes = new Set([11, 13, 21, 22, 23, 32, 61]);
        const rawNum = parseFloat(inpVal.value) || 0;
        const value = pctCodes.has(code) ? (rawNum / 100) : rawNum;
        if (!Array.isArray(item.traits)) item.traits = [];
        if (code === 14 || code === 31 || code === 43 || code === 55) {
          const exists = item.traits.some(t => t && t.code === code && t.dataId === dataId);
          if (exists) {
            showToast('Trait already exists on this item.', 'info');
            return;
          }
          item.traits.push({ code, dataId, value: 1 });
        } else {
          item.traits.push({ code, dataId, value });
        }
        markModified(item);
        renderDbDetail(item);
        renderDbMasterList(true);
      };
    }

    const schemas = (gameData.noteTagSchemas && gameData.noteTagSchemas[cat]) || [];
    document.querySelectorAll('.db-notetag-input').forEach(inp => {
      inp.onchange = () => {
        const idx = parseInt(inp.getAttribute('data-tag-idx'));
        const schema = schemas[idx];
        if (!schema) return;
        item.note = setNoteTagNumber(item.note || '', schema, inp.value);
        const noteArea = document.getElementById('detail-note');
        if (noteArea) noteArea.value = item.note;
        markModified(item);
        refreshDbDecodedHint(item);
        renderDbMasterList(true);
      };
    });
  }

  // Render Detail Editor (Right Pane)
  function renderDbDetail(item) {
    const container = document.getElementById('db-detail-container');
    if (!item) return;

    const cat = currentDb.category;
    const summary = decodeEntitySummary(item, cat);
    let specificHtml = '';

    if (cat === 'weapons' || cat === 'armors') {
      const paramLabels = [
        'MHP (Max HP)', 'MMP (Max MP)', 'ATK (Attack)', 'DEF (Defense)',
        'MAT (Magic Attack)', 'MDF (Magic Defense)', 'AGI (Agility)', 'LUK (Luck)'
      ];
      const p = item.params || [0,0,0,0,0,0,0,0];
      let paramInputs = '';
      paramLabels.forEach((label, i) => {
        paramInputs += \`
          <div class="db-field-box">
            <span class="db-field-label">\${label}</span>
            <input type="number" class="stat-input db-stat-input" data-idx="\${i}" value="\${escapeHtml(p[i]||0)}">
          </div>
        \`;
      });

      specificHtml = \`
        <div class="preset-bar">
          <span style="font-weight:600; color:var(--text-secondary); font-size:0.76rem; text-transform:uppercase; letter-spacing:0.03em;">Quick Presets:</span>
          <button class="btn btn-gold btn-sm" id="btn-db-god-weapon" type="button">\${cat==='weapons'?'Max Weapon (ATK/MAT 9999)':'Max Armor (DEF 9999 / MHP 99999)'}</button>
          <button class="btn btn-secondary btn-sm" id="btn-db-free-price" type="button">Price 0 G</button>
          <button class="btn btn-secondary btn-sm" id="btn-db-zero-weight" type="button">Zero Weight [0W]</button>
        </div>

        <div style="font-size:0.78rem; font-weight:600; color:var(--text-secondary); text-transform:uppercase; letter-spacing:0.04em; margin-top:4px;">Equipment Parameters</div>
        <div class="db-field-grid">\${paramInputs}</div>
        \${renderEquipTraitsHtml(item, cat)}
      \`;
    } else if (cat === 'items') {
      const dmg = item.damage || {};
      const hpPct = getEffectValue(item, 11, 'pct');
      const hpFlat = getEffectValue(item, 11, 'flat');
      const mpPct = getEffectValue(item, 12, 'pct');
      const mpFlat = getEffectValue(item, 12, 'flat');
      const tpEff = getEffectValue(item, 13, 'flat');

      specificHtml = \`
        <div class="preset-bar">
          <span style="font-weight:600; color:var(--text-secondary); font-size:0.76rem; text-transform:uppercase; letter-spacing:0.03em;">Quick Presets:</span>
          <button class="btn btn-primary btn-sm" id="btn-db-make-infinite" type="button">Non-Consumable (Infinite)</button>
          <button class="btn btn-secondary btn-sm" id="btn-db-free-price" type="button">Price 0 G</button>
          <button class="btn btn-gold btn-sm" id="btn-db-full-heal-item" type="button">Full HP/MP Recovery (100%)</button>
          <button class="btn btn-secondary btn-sm" id="btn-db-max-tp-item" type="button">+100 TP/AP Gain</button>
          <button class="btn btn-secondary btn-sm" id="btn-db-zero-weight" type="button">Zero Weight [0W]</button>
        </div>

        <div class="db-field-grid">
          <div class="db-field-box">
            <span class="db-field-label">Consumable</span>
            <div style="display:flex; align-items:center; gap:10px; margin-top:4px;">
              <label class="toggle-switch">
                <input type="checkbox" id="item-consumable" \${item.consumable?'checked':''}>
                <span class="slider"></span>
              </label>
              <span style="font-size:0.8rem; color:\${item.consumable ? 'var(--text-secondary)' : 'var(--accent-sage-bright); font-weight:600'};">
                \${item.consumable ? 'Yes (Depletes on use)' : 'No (Infinite use)'}
              </span>
            </div>
          </div>

          <div class="db-field-box">
            <span class="db-field-label">Target Scope</span>
            <select id="item-scope" class="stat-input" style="font-size:0.84rem; padding:6px;">
              <option value="1" \${item.scope===1?'selected':''}>One Enemy</option>
              <option value="2" \${item.scope===2?'selected':''}>All Enemies</option>
              <option value="7" \${item.scope===7?'selected':''}>One Ally</option>
              <option value="8" \${item.scope===8?'selected':''}>All Allies (Party)</option>
              <option value="9" \${item.scope===9?'selected':''}>One Dead Ally (Revive)</option>
              <option value="11" \${item.scope===11?'selected':''}>The User</option>
              <option value="0" \${item.scope===0?'selected':''}>None</option>
            </select>
          </div>

          <div class="db-field-box">
            <span class="db-field-label">Repeats</span>
            <input type="number" class="stat-input" id="item-repeats" value="\${escapeHtml(item.repeats || 1)}" min="1" max="99">
          </div>

          <div class="db-field-box">
            <span class="db-field-label">TP Gain on Use</span>
            <input type="number" class="stat-input" id="item-tp-gain" value="\${escapeHtml(item.tpGain || 0)}">
          </div>
        </div>

        <div style="font-size:0.78rem; font-weight:600; color:var(--text-secondary); text-transform:uppercase; letter-spacing:0.04em; margin-top:4px;">Recovery &amp; Formula Effects</div>
        <div class="db-field-grid">
          <div class="db-field-box">
            <span class="db-field-label">HP Recovery (%) + Flat</span>
            <div style="display:flex; gap:6px; align-items:center;">
              <input type="number" class="stat-input" id="item-eff-hp-pct" value="\${escapeHtml(hpPct)}" placeholder="%" title="HP Recovery Percentage" style="width:50%;">
              <span style="color:var(--text-secondary); font-size:0.78rem;">% +</span>
              <input type="number" class="stat-input" id="item-eff-hp-flat" value="\${escapeHtml(hpFlat)}" placeholder="Flat" title="Flat HP Recovery" style="width:50%;">
            </div>
          </div>

          <div class="db-field-box">
            <span class="db-field-label">MP Recovery (%) + Flat</span>
            <div style="display:flex; gap:6px; align-items:center;">
              <input type="number" class="stat-input" id="item-eff-mp-pct" value="\${escapeHtml(mpPct)}" placeholder="%" title="MP Recovery Percentage" style="width:50%;">
              <span style="color:var(--text-secondary); font-size:0.78rem;">% +</span>
              <input type="number" class="stat-input" id="item-eff-mp-flat" value="\${escapeHtml(mpFlat)}" placeholder="Flat" title="Flat MP Recovery" style="width:50%;">
            </div>
          </div>

          <div class="db-field-box">
            <span class="db-field-label">Effect TP Gain</span>
            <input type="number" class="stat-input" id="item-eff-tp" value="\${escapeHtml(tpEff)}">
          </div>

          <div class="db-field-box">
            <span class="db-field-label">Damage / Recovery Formula</span>
            <input type="text" class="stat-input" id="item-formula" value="\${escapeHtml(dmg.formula || '0')}" placeholder="e.g. 200 + b.mhp * 0.2">
          </div>
        </div>
      \`;
    } else if (cat === 'skills') {
      const dmg = item.damage || {};
      specificHtml = \`
        <div class="preset-bar">
          <span style="font-weight:600; color:var(--text-secondary); font-size:0.76rem; text-transform:uppercase; letter-spacing:0.03em;">Quick Presets:</span>
          <button class="btn btn-primary btn-sm" id="btn-db-free-mp" type="button">0 MP / 0 TP Cost</button>
          <button class="btn btn-gold btn-sm" id="btn-db-instakill" type="button">99,999 Damage Formula</button>
        </div>

        <div class="db-field-grid">
          <div class="db-field-box">
            <span class="db-field-label">MP Cost</span>
            <input type="number" class="stat-input" id="skill-mp-cost" value="\${escapeHtml(item.mpCost || 0)}">
          </div>
          <div class="db-field-box">
            <span class="db-field-label">TP Cost</span>
            <input type="number" class="stat-input" id="skill-tp-cost" value="\${escapeHtml(item.tpCost || 0)}">
          </div>
          <div class="db-field-box">
            <span class="db-field-label">Allow Critical Hits</span>
            <label class="toggle-switch" style="margin-top:4px;">
              <input type="checkbox" id="skill-critical" \${dmg.critical?'checked':''}>
              <span class="slider"></span>
            </label>
          </div>
          <div class="db-field-box">
            <span class="db-field-label">Hit Type</span>
            <select id="skill-hit-type" class="stat-input" style="font-size:0.84rem; padding:6px;">
              <option value="0" \${item.hitType===0?'selected':''}>Certain Hit (100%)</option>
              <option value="1" \${item.hitType===1?'selected':''}>Physical Attack</option>
              <option value="2" \${item.hitType===2?'selected':''}>Magical Attack</option>
            </select>
          </div>
          <div class="db-field-box">
            <span class="db-field-label">Repeats</span>
            <input type="number" class="stat-input" id="skill-repeats" value="\${escapeHtml(item.repeats || 1)}" min="1" max="99">
          </div>
          <div class="db-field-box">
            <span class="db-field-label">TP Gain</span>
            <input type="number" class="stat-input" id="skill-tp-gain" value="\${escapeHtml(item.tpGain || 0)}">
          </div>
          <div class="db-field-box" style="grid-column: 1 / -1;">
            <span class="db-field-label">Damage Formula</span>
            <input type="text" class="stat-input" id="skill-formula" value="\${escapeHtml(dmg.formula || '')}" placeholder="e.g. a.atk * 4 - b.def * 2">
          </div>
        </div>
      \`;
    } else if (cat === 'enemies') {
      const paramLabels = [
        'MHP (Max HP)', 'MMP (Max MP)', 'ATK (Attack)', 'DEF (Defense)',
        'MAT (Magic Attack)', 'MDF (Magic Defense)', 'AGI (Agility)', 'LUK (Luck)'
      ];
      const p = (Array.isArray(item.params) && !Array.isArray(item.params[0])) ? item.params : [0,0,0,0,0,0,0,0];
      let paramInputs = '';
      paramLabels.forEach((label, i) => {
        paramInputs += \`
          <div class="db-field-box">
            <span class="db-field-label">\${label}</span>
            <input type="number" class="stat-input db-stat-input" data-idx="\${i}" value="\${escapeHtml(p[i]||0)}">
          </div>
        \`;
      });
      specificHtml = \`
        <div class="preset-bar">
          <span style="font-weight:600; color:var(--text-secondary); font-size:0.76rem; text-transform:uppercase;">Quick Presets:</span>
          <button class="btn btn-gold btn-sm" id="btn-enemy-100-drop" type="button">100% Drop Rate</button>
          <button class="btn btn-primary btn-sm" id="btn-enemy-1hp" type="button">Set HP to 1 (Easy Boss)</button>
        </div>
        <div class="db-field-grid">
          <div class="db-field-box">
            <span class="db-field-label">EXP Reward</span>
            <input type="number" class="stat-input" id="enemy-exp" value="\${escapeHtml(item.exp || 0)}">
          </div>
          <div class="db-field-box">
            <span class="db-field-label">Gold Reward</span>
            <input type="number" class="stat-input" id="enemy-gold" value="\${escapeHtml(item.gold || 0)}">
          </div>
        </div>
        <div class="db-field-grid">\${paramInputs}</div>
      \`;
    } else if (cat === 'classes') {
      const expP = Array.isArray(item.expParams) ? item.expParams : [30, 20, 30, 30];
      specificHtml = \`
        <div class="preset-bar">
          <span style="font-weight:600; color:var(--text-secondary); font-size:0.76rem; text-transform:uppercase;">Quick Presets:</span>
          <button class="btn btn-gold btn-sm" id="btn-class-fast-exp" type="button">Fast Leveling Curve</button>
          <button class="btn btn-primary btn-sm" id="btn-class-lv1-skills" type="button">Unlock All Class Skills at Lv 1</button>
          <button class="btn btn-secondary btn-sm" id="btn-class-2x-curve" type="button">Boost Lv1–99 Stat Growth (2x)</button>
        </div>
        <div class="db-field-grid">
          <div class="db-field-box">
            <span class="db-field-label">EXP Basis (Lower = Faster Leveling)</span>
            <input type="number" class="stat-input" id="class-exp-basis" value="\${escapeHtml(expP[0] || 30)}">
          </div>
        </div>
      \`;
    } else if (cat === 'actors') {
      specificHtml = \`
        <div class="preset-bar">
          <span style="font-weight:600; color:var(--text-secondary); font-size:0.76rem; text-transform:uppercase;">Quick Presets:</span>
          <button class="btn btn-gold btn-sm" id="btn-actor-cap-999" type="button">Max Level Cap 999</button>
          <button class="btn btn-primary btn-sm" id="btn-actor-init-99" type="button">Initial Level 99</button>
        </div>
        <div class="db-field-grid">
          <div class="db-field-box">
            <span class="db-field-label">Initial Level</span>
            <input type="number" class="stat-input" id="actor-init-lvl" value="\${escapeHtml(item.initialLevel || 1)}">
          </div>
          <div class="db-field-box">
            <span class="db-field-label">Max Level Cap</span>
            <input type="number" class="stat-input" id="actor-max-lvl" value="\${escapeHtml(item.maxLevel || 99)}">
          </div>
          <div class="db-field-box">
            <span class="db-field-label">Nickname</span>
            <input type="text" class="stat-input" id="actor-nickname" value="\${escapeHtml(item.nickname || '')}">
          </div>
        </div>
      \`;
    }

    container.innerHTML = \`
      <div class="db-item-header">
        <div class="db-item-title-group">
          <div class="db-icon-box">\${getCategoryIcon(cat)}</div>
          <input type="text" class="db-name-input" id="detail-name" value="\${escapeHtml(item.name || '')}" placeholder="Entry Name">
          <span class="meta-pill" style="color:var(--accent-sand);">ID #\${escapeHtml(item.id)}</span>
        </div>
        <div style="display:flex; align-items:center; gap:8px;">
          \${item.price !== undefined ? \`
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="font-size:0.78rem; color:var(--text-secondary); font-weight:600; text-transform:uppercase;">Price</span>
              <input type="number" class="stat-input" id="detail-price" value="\${escapeHtml(item.price)}" style="width:110px; padding:5px 8px;">
            </div>
          \` : ''}
        </div>
      </div>

      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap:12px;">
        <div class="db-field-box">
          <span class="db-field-label">Description</span>
          <textarea class="db-textarea" id="detail-desc">\${escapeHtml(item.description || '')}</textarea>
        </div>
        <div class="db-field-box">
          <span class="db-field-label">Note Tags (e.g. &lt;Weight: 0&gt;)</span>
          <textarea class="db-textarea" id="detail-note" style="font-family:var(--font-mono);" placeholder="RPG Maker Note tags...">\${escapeHtml(item.note || '')}</textarea>
        </div>
      </div>

      <div id="db-decoded-hint" style="background:var(--bg-header); border:1px solid \${summary.isDummy ? 'var(--accent-amber)' : 'var(--accent-sage)'}; border-radius:var(--radius-sm); padding:9px 12px; font-size:0.78rem; color:\${summary.isDummy ? 'var(--accent-amber)' : 'var(--accent-sage-bright)'}; font-weight:600; font-family:var(--font-mono); \${summary.badgeText ? '' : 'display:none;'}">\${summary.badgeText ? 'Decoded: ' + escapeHtml(summary.badgeText) : ''}</div>

      \${specificHtml}

      <div style="display:flex; justify-content:space-between; align-items:center; margin-top:auto; padding-top:16px; border-top:1px solid var(--border-color); flex-wrap:wrap; gap:10px;">
        <button class="btn btn-secondary btn-sm" id="btn-db-revert-item" type="button">Revert Entry (#\${escapeHtml(item.id)})</button>
        <div style="display:flex; gap:8px;">
          <button class="btn btn-secondary btn-sm" id="btn-detail-save-disk" type="button">Save to Disk</button>
          <button class="btn btn-primary btn-sm" id="btn-detail-download" type="button">Download \${escapeHtml(currentDb.fileName)}</button>
        </div>
      </div>
    \`;

    bindDetailEvents(item);
  }

  function getCategoryIcon(cat) {
    if (cat === 'weapons') return 'WPN';
    if (cat === 'armors') return 'ARM';
    if (cat === 'items') return 'ITM';
    if (cat === 'skills') return 'SKL';
    if (cat === 'enemies') return 'ENM';
    if (cat === 'classes') return 'CLS';
    if (cat === 'actors') return 'ACT';
    return 'DB';
  }

  function syncDbEntryMeta(cat, entry) {
    if (!cat || !entry || !entry.id || !isSafeKey(entry.id)) return;
    if (gameData[cat]) {
      if (entry.name) gameData[cat][entry.id] = entry.name;
      else delete gameData[cat][entry.id];
    }
    if (cat === 'items' && gameData.itemTypes) {
      if (entry.name) gameData.itemTypes[entry.id] = isKeyOrEventItem(entry) ? 2 : (entry.itypeId || 1);
      else delete gameData.itemTypes[entry.id];
    }
    if (gameData.meta && gameData.meta[cat]) {
      if (entry.name) gameData.meta[cat][entry.id] = decodeEntitySummary(entry, cat);
      else delete gameData.meta[cat][entry.id];
    }
    if (cat === 'skills') {
      ['items', 'weapons', 'armors'].forEach(c => {
        if (gameData.rawArrays && Array.isArray(gameData.rawArrays[c])) syncGameDataFromArray(c, gameData.rawArrays[c]);
      });
    }
  }

  function markModified(item) {
    currentDb.modifiedIds.add(item.id);
    syncDbEntryMeta(currentDb.category, item);
    if (currentFile && currentFile.parsedRoot) setupVisualEditor();
    document.querySelectorAll('.db-list-row').forEach(row => {
      if (row.querySelector('.db-row-id') && row.querySelector('.db-row-id').textContent === \`#\${item.id}\`) {
        row.classList.add('is-modified');
      }
    });
    updateDbSlotBadges();
  }

  function bindDetailEvents(item) {
    const nameEl = document.getElementById('detail-name');
    if (nameEl) nameEl.onchange = () => {
      item.name = nameEl.value;
      syncDbEntryMeta(currentDb.category, item);
      markModified(item);
      renderDbMasterList(true);
    };
    const descEl = document.getElementById('detail-desc');
    if (descEl) descEl.onchange = () => { item.description = descEl.value; markModified(item); };
    const noteEl = document.getElementById('detail-note');
    if (noteEl) noteEl.onchange = () => {
      item.note = noteEl.value;
      const schemas = (gameData.noteTagSchemas && gameData.noteTagSchemas[currentDb.category]) || [];
      document.querySelectorAll('.db-notetag-input').forEach(inp => {
        const idx = parseInt(inp.getAttribute('data-tag-idx'), 10);
        const schema = schemas[idx];
        if (schema) inp.value = getNoteTagNumber(item.note, schema);
      });
      markModified(item);
      refreshDbDecodedHint(item);
      renderDbMasterList(true);
    };
    const priceEl = document.getElementById('detail-price');
    if (priceEl) priceEl.onchange = () => { item.price = parseInt(priceEl.value) || 0; markModified(item); renderDbMasterList(true); };

    document.querySelectorAll('.db-stat-input').forEach(inp => {
      inp.onchange = () => {
        const idx = parseInt(inp.getAttribute('data-idx'));
        if (!item.params) item.params = [0,0,0,0,0,0,0,0];
        item.params[idx] = parseInt(inp.value) || 0;
        markModified(item);
        refreshDbDecodedHint(item);
        renderDbMasterList(true);
      };
    });

    bindEquipTraitsEvents(item);

    const btnGod = document.getElementById('btn-db-god-weapon');
    if (btnGod) {
      btnGod.onclick = () => {
        if (!item.params) item.params = [0,0,0,0,0,0,0,0];
        if (currentDb.category === 'weapons') {
          item.params[2] = 9999;
          item.params[4] = 9999;
        } else {
          item.params[3] = 9999;
          item.params[0] = 99999;
        }
        markModified(item);
        renderDbMasterList();
        showToast('Parameters set to 9999.', 'success');
      };
    }

    const btnFree = document.getElementById('btn-db-free-price');
    if (btnFree) {
      btnFree.onclick = () => {
        item.price = 0;
        markModified(item);
        renderDbMasterList();
        showToast('Price set to 0 G.', 'success');
      };
    }

    const btnZeroWeight = document.getElementById('btn-db-zero-weight');
    if (btnZeroWeight) {
      btnZeroWeight.onclick = () => {
        zeroItemWeight(item);
        markModified(item);
        renderDbDetail(item);
        showToast('Weight set to 0W.', 'success');
      };
    }

    const chkCons = document.getElementById('item-consumable');
    if (chkCons) chkCons.onchange = () => { item.consumable = chkCons.checked; markModified(item); renderDbMasterList(); };
    const selScope = document.getElementById('item-scope');
    if (selScope) selScope.onchange = () => { item.scope = parseInt(selScope.value); markModified(item); };
    const inpRepeats = document.getElementById('item-repeats');
    if (inpRepeats) inpRepeats.onchange = () => { item.repeats = parseInt(inpRepeats.value) || 1; markModified(item); };
    const inpTpGain = document.getElementById('item-tp-gain');
    if (inpTpGain) inpTpGain.onchange = () => { item.tpGain = parseInt(inpTpGain.value) || 0; markModified(item); };
    const txtFormula = document.getElementById('item-formula');
    if (txtFormula) txtFormula.onchange = () => {
      if (isDangerousFormula(txtFormula.value)) {
        showToast('Blocked unsafe script keyword in damage formula.', 'danger');
        txtFormula.value = (item.damage && item.damage.formula) || '0';
        return;
      }
      if (!item.damage) item.damage = { type: 1, formula: '0' };
      item.damage.formula = txtFormula.value;
      markModified(item);
    };

    const effHpPct = document.getElementById('item-eff-hp-pct');
    const effHpFlat = document.getElementById('item-eff-hp-flat');
    if (effHpPct || effHpFlat) {
      const updateHpEff = () => {
        setEffectValue(item, 11, effHpPct ? effHpPct.value : 0, effHpFlat ? effHpFlat.value : 0);
        markModified(item);
      };
      if (effHpPct) effHpPct.onchange = updateHpEff;
      if (effHpFlat) effHpFlat.onchange = updateHpEff;
    }
    const effMpPct = document.getElementById('item-eff-mp-pct');
    const effMpFlat = document.getElementById('item-eff-mp-flat');
    if (effMpPct || effMpFlat) {
      const updateMpEff = () => {
        setEffectValue(item, 12, effMpPct ? effMpPct.value : 0, effMpFlat ? effMpFlat.value : 0);
        markModified(item);
      };
      if (effMpPct) effMpPct.onchange = updateMpEff;
      if (effMpFlat) effMpFlat.onchange = updateMpEff;
    }
    const effTp = document.getElementById('item-eff-tp');
    if (effTp) {
      effTp.onchange = () => {
        setEffectValue(item, 13, effTp.value, 0);
        markModified(item);
      };
    }

    const btnInf = document.getElementById('btn-db-make-infinite');
    if (btnInf) {
      btnInf.onclick = () => {
        item.consumable = false;
        markModified(item);
        renderDbMasterList();
        showToast('Item set to non-consumable (infinite).', 'success');
      };
    }

    const btnFullHealItem = document.getElementById('btn-db-full-heal-item');
    if (btnFullHealItem) {
      btnFullHealItem.onclick = () => {
        setEffectValue(item, 11, 100, 9999);
        setEffectValue(item, 12, 100, 9999);
        if (!item.scope || item.scope === 0) item.scope = 7;
        markModified(item);
        renderDbDetail(item);
        showToast('Added 100% HP/MP recovery effect.', 'success');
      };
    }

    const btnMaxTpItem = document.getElementById('btn-db-max-tp-item');
    if (btnMaxTpItem) {
      btnMaxTpItem.onclick = () => {
        item.tpGain = 100;
        setEffectValue(item, 13, 100, 0);
        markModified(item);
        renderDbDetail(item);
        showToast('TP/AP gain set to +100.', 'success');
      };
    }

    const mpCost = document.getElementById('skill-mp-cost');
    if (mpCost) mpCost.onchange = () => { item.mpCost = parseInt(mpCost.value) || 0; markModified(item); renderDbMasterList(true); };
    const tpCost = document.getElementById('skill-tp-cost');
    if (tpCost) tpCost.onchange = () => { item.tpCost = parseInt(tpCost.value) || 0; markModified(item); };
    const chkCrit = document.getElementById('skill-critical');
    if (chkCrit) chkCrit.onchange = () => {
      if (!item.damage) item.damage = {};
      item.damage.critical = chkCrit.checked;
      markModified(item);
    };
    const selHit = document.getElementById('skill-hit-type');
    if (selHit) selHit.onchange = () => { item.hitType = parseInt(selHit.value); markModified(item); };
    const skillRepeats = document.getElementById('skill-repeats');
    if (skillRepeats) skillRepeats.onchange = () => { item.repeats = parseInt(skillRepeats.value) || 1; markModified(item); };
    const skillTpGain = document.getElementById('skill-tp-gain');
    if (skillTpGain) skillTpGain.onchange = () => { item.tpGain = parseInt(skillTpGain.value) || 0; markModified(item); };
    const skillFormula = document.getElementById('skill-formula');
    if (skillFormula) skillFormula.onchange = () => {
      if (isDangerousFormula(skillFormula.value)) {
        showToast('Blocked unsafe script keyword in damage formula.', 'danger');
        skillFormula.value = (item.damage && item.damage.formula) || '';
        return;
      }
      if (!item.damage) item.damage = { type: 1 };
      item.damage.formula = skillFormula.value;
      markModified(item);
    };

    const btnFreeMp = document.getElementById('btn-db-free-mp');
    if (btnFreeMp) {
      btnFreeMp.onclick = () => {
        item.mpCost = 0;
        item.tpCost = 0;
        markModified(item);
        renderDbMasterList();
        showToast('Skill cost set to 0 MP / 0 TP.', 'success');
      };
    }

    const btnInsta = document.getElementById('btn-db-instakill');
    if (btnInsta) {
      btnInsta.onclick = () => {
        if (!item.damage) item.damage = { type: 1 };
        item.damage.formula = '99999';
        item.damage.type = 1;
        item.damage.critical = true;
        markModified(item);
        renderDbDetail(item);
        showToast('Damage formula set to 99,999.', 'success');
      };
    }

    const btnRevertItem = document.getElementById('btn-db-revert-item');
    if (btnRevertItem) {
      btnRevertItem.onclick = () => {
        if (!currentDb.origItemsJson) return;
        const origArr = JSON.parse(currentDb.origItemsJson);
        const origItem = origArr.find(x => x && x.id === item.id);
        const idx = currentDb.items.findIndex(x => x && x.id === item.id);
        if (origItem && idx !== -1) {
          const reverted = JSON.parse(JSON.stringify(origItem));
          currentDb.items[idx] = reverted;
          syncDbEntryMeta(currentDb.category, reverted);
          currentDb.modifiedIds.delete(item.id);
          if (currentFile && currentFile.parsedRoot) setupVisualEditor();
          updateDbSlotBadges();
          renderDbMasterList();
          showToast(\`Reverted entry #\${item.id} to original values.\`, 'info');
        }
      };
    }

    const btnDetDl = document.getElementById('btn-detail-download');
    if (btnDetDl) btnDetDl.onclick = downloadDatabaseFile;
    const btnDetSave = document.getElementById('btn-detail-save-disk');
    if (btnDetSave) btnDetSave.onclick = saveDatabaseToDisk;

    const enemyExp = document.getElementById('enemy-exp');
    if (enemyExp) enemyExp.onchange = () => { item.exp = parseInt(enemyExp.value, 10) || 0; markModified(item); renderDbMasterList(true); };
    const enemyGold = document.getElementById('enemy-gold');
    if (enemyGold) enemyGold.onchange = () => { item.gold = parseInt(enemyGold.value, 10) || 0; markModified(item); renderDbMasterList(true); };
    const btnEnemy100Drop = document.getElementById('btn-enemy-100-drop');
    if (btnEnemy100Drop) {
      btnEnemy100Drop.onclick = () => {
        if (Array.isArray(item.dropItems)) item.dropItems.forEach(d => { if (d && d.kind > 0) d.denominator = 1; });
        markModified(item);
        showToast('Enemy drop rate set to 100%.', 'success');
      };
    }
    const btnEnemy1Hp = document.getElementById('btn-enemy-1hp');
    if (btnEnemy1Hp) {
      btnEnemy1Hp.onclick = () => {
        if (Array.isArray(item.params) && !Array.isArray(item.params[0])) item.params[0] = 1;
        markModified(item);
        renderDbDetail(item);
        showToast('Enemy Max HP set to 1.', 'success');
      };
    }

    const classExpBasis = document.getElementById('class-exp-basis');
    if (classExpBasis) {
      classExpBasis.onchange = () => {
        if (!Array.isArray(item.expParams)) item.expParams = [30, 20, 30, 30];
        item.expParams[0] = Math.max(1, parseInt(classExpBasis.value, 10) || 10);
        markModified(item);
      };
    }
    const btnClassFast = document.getElementById('btn-class-fast-exp');
    if (btnClassFast) {
      btnClassFast.onclick = () => {
        item.expParams = [10, 0, 0, 0];
        markModified(item);
        renderDbDetail(item);
        showToast('Fast leveling EXP curve applied.', 'success');
      };
    }
    const btnClassSkills = document.getElementById('btn-class-lv1-skills');
    if (btnClassSkills) {
      btnClassSkills.onclick = () => {
        if (Array.isArray(item.learnings)) item.learnings.forEach(l => { if (l) l.level = 1; });
        markModified(item);
        showToast('All class skills set to unlock at Level 1.', 'success');
      };
    }
    const btnClass2x = document.getElementById('btn-class-2x-curve');
    if (btnClass2x) {
      btnClass2x.onclick = () => {
        if (Array.isArray(item.params) && Array.isArray(item.params[0])) {
          item.params = item.params.map(row => Array.isArray(row) ? row.map(v => Math.min(9999, (Number(v) || 0) * 2)) : row);
        }
        markModified(item);
        showToast('Doubled class stat curve across all levels.', 'success');
      };
    }

    const actorInitLvl = document.getElementById('actor-init-lvl');
    if (actorInitLvl) actorInitLvl.onchange = () => { item.initialLevel = parseInt(actorInitLvl.value, 10) || 1; markModified(item); renderDbMasterList(true); };
    const actorMaxLvl = document.getElementById('actor-max-lvl');
    if (actorMaxLvl) actorMaxLvl.onchange = () => { item.maxLevel = parseInt(actorMaxLvl.value, 10) || 99; markModified(item); renderDbMasterList(true); };
    const actorNick = document.getElementById('actor-nickname');
    if (actorNick) actorNick.onchange = () => { item.nickname = actorNick.value; markModified(item); };
    const btnActorCap999 = document.getElementById('btn-actor-cap-999');
    if (btnActorCap999) {
      btnActorCap999.onclick = () => {
        item.maxLevel = 999;
        markModified(item);
        renderDbMasterList();
        showToast('Max Level cap set to 999.', 'success');
      };
    }
    const btnActorInit99 = document.getElementById('btn-actor-init-99');
    if (btnActorInit99) {
      btnActorInit99.onclick = () => {
        item.initialLevel = 99;
        markModified(item);
        renderDbMasterList();
        showToast('Initial Level set to 99.', 'success');
      };
    }
  }

  async function saveDatabaseToDisk() {
    if (!currentDb.items || currentDb.items.length === 0) {
      showToast('No database loaded to save.', 'warn');
      return;
    }
    const jsonStr = JSON.stringify(currentDb.items, null, 2);
    try {
      if (window.showSaveFilePicker) {
        const handle = await window.showSaveFilePicker({
          suggestedName: currentDb.fileName,
          types: [{ description: 'JSON Database File', accept: { 'application/json': ['.json'] } }]
        });
        const writable = await handle.createWritable();
        await writable.write(jsonStr);
        await writable.close();
        showToast(\`Saved \${currentDb.fileName} to disk.\`, 'success');
        return;
      }
    } catch(e) {
      if (e.name !== 'AbortError') console.warn(e);
    }
    downloadDatabaseFile();
  }

  function downloadDatabaseFile() {
    if (!currentDb.items || currentDb.items.length === 0) {
      showToast('No database file loaded.', 'warn');
      return;
    }
    const jsonStr = JSON.stringify(currentDb.items, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
    triggerBlobDownload(blob, currentDb.fileName, 'Database.json');
    showToast(\`Downloaded \${currentDb.fileName}.\`, 'success');
  }

  const btnDbDl = document.getElementById('btn-db-download');
  if (btnDbDl) btnDbDl.onclick = downloadDatabaseFile;

  const btnDbDlAll = document.getElementById('btn-db-download-all');
  if (btnDbDlAll) {
    btnDbDlAll.onclick = () => {
      const cats = Object.keys(dbStore).filter(c => dbStore[c] && dbStore[c].items && dbStore[c].items.length > 0 && dbStore[c].modifiedIds.size > 0);
      const targetCats = cats.length > 0 ? cats : Object.keys(dbStore).filter(c => dbStore[c] && dbStore[c].items && dbStore[c].items.length > 0);
      if (targetCats.length === 0) {
        showToast('No database files loaded to download.', 'warn');
        return;
      }
      targetCats.forEach((c, idx) => {
        const st = dbStore[c];
        const runDownload = () => {
          const blob = new Blob([JSON.stringify(st.items, null, 2)], { type: 'application/json;charset=utf-8' });
          triggerBlobDownload(blob, st.fileName, c + '.json');
        };
        if (idx === 0) runDownload();
        else setTimeout(runDownload, idx * 250);
      });
      showToast(\`Downloaded \${targetCats.length} database file(s).\`, 'success');
    };
  }

  document.getElementById('btn-open-db-file').onclick = async () => {
    try {
      if (window.showOpenFilePicker) {
        const handles = await window.showOpenFilePicker({
          multiple: true,
          types: [{ description: 'RPG Maker Database JSON', accept: { 'application/json': ['.json'] } }]
        });
        for (let i = 0; i < handles.length; i++) {
          const file = await handles[i].getFile();
          loadDatabaseFile(file, handles[i], i === 0);
        }
        return;
      }
    } catch(e) {
      if (e && e.name === 'AbortError') return;
    }
    if (dbMultiFileInput) dbMultiFileInput.click();
    else fileInput.click();
  };

  // -------------------------------------------------------------
  // SAVE EDITOR LOGIC
  // -------------------------------------------------------------
  async function loadSaveFile(file) {
    const maxBytes = (typeof SaveFormats !== 'undefined' && SaveFormats.MAX_FILE_BYTES) ? SaveFormats.MAX_FILE_BYTES : (50 * 1024 * 1024);
    if (file && file.size > maxBytes) {
      const errMsg = 'File exceeds the 50MB safety limit.';
      showSaveErrorBanner(errMsg);
      showToast(errMsg, 'danger');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const rawBytes = new Uint8Array(reader.result);
      try {
        const libs = getSaveLibs();
        const parsed = SaveFormats.parseSaveData(rawBytes, file.name, libs);
        if (parsed.format === 'json' && parsed.root) {
          const r = parsed.root;
          const isRubyJson = Array.isArray(r) && r.some(x => x && (x.__ruby_class__ || x['@gold'] !== undefined || x['@data'] !== undefined));
          const isDbArray = Array.isArray(r) && !isRubyJson && r.some(x => x && typeof x === 'object' && typeof x.id === 'number');
          const isSystemJson = !Array.isArray(r) && typeof r === 'object' && (Array.isArray(r.variables) || Array.isArray(r.switches)) && !r.party && !r.actors;
          if (isDbArray || isSystemJson) {
            clearSaveErrorBanner();
            applyDatabaseJson(file.name, r, null, true);
            return;
          }
        }
        const origParsed = SaveFormats.parseSaveData(rawBytes, file.name, libs);
        currentFile = {
          name: file.name, size: rawBytes.byteLength, rawBytes: rawBytes,
          format: parsed.format, formatLabel: parsed.formatLabel,
          parsedRoot: parsed.root, originalRoot: origParsed.root,
          engine: parsed.engine, meta: parsed.meta || {}
        };
        clearSaveErrorBanner();

        compareBaseline = null;
        varsRenderLimit = 250;
        switchesRenderLimit = 250;
        rawRenderLimit = 100;
        activeCharacterIndex = 1;
        const btnClearCompare = document.getElementById('btn-clear-compare-vars');
        if (btnClearCompare) btnClearCompare.style.display = 'none';
        const diffBanner = document.getElementById('vars-diff-banner');
        if (diffBanner) diffBanner.style.display = 'none';

        flatEntries = flattenObject(currentFile.parsedRoot).map((item, idx) => ({ ...item, id: idx }));

        labelFilename.textContent = file.name;
        labelFormat.textContent = parsed.formatLabel;
        labelSize.textContent = formatBytes(rawBytes.byteLength);

        switchAppMode('save');
        updateSaveHeaderButtons();
        resetSaveModified();
        setupVisualEditor();
        renderRawTable();
        const studioEl = document.getElementById('studio');
        if (studioEl && typeof studioEl.scrollIntoView === 'function') {
          const reduceMotion = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          studioEl.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        }
        showToast(\`Loaded \${file.name}\`, 'success');
      } catch(err) {
        const errMsg = \`Failed to parse \${file.name}: \${err.message}\`;
        showSaveErrorBanner(errMsg);
        showToast(errMsg, 'danger');
      }
    };
    reader.readAsArrayBuffer(file);
  }

  async function parseSaveData(rawBytes, fileName) {
    return SaveFormats.parseSaveData(rawBytes, fileName, getSaveLibs());
  }

  function getGameAdapters(root, engine) {
    let partyObj = null, actorsObj = null, varsObj = null, swObj = null, sysObj = null, playerObj = null;
    if (engine === 'lsd' && root && typeof root === 'object') {
      return {
        party: root.party || {},
        actors: root.actors || {},
        variables: root.variables || {},
        switches: root.switches || {},
        system: null,
        player: null
      };
    }
    if (Array.isArray(root)) {
      for (const item of root) {
        if (!item || typeof item !== 'object') continue;
        const cls = item.__ruby_class__ || '';
        if (!cls && !Array.isArray(item) && (item.party || item.actors || item.variables || item.switches || item.system || item.player)) {
          if (item.party) partyObj = item.party;
          if (item.actors) actorsObj = item.actors;
          if (item.variables) varsObj = item.variables;
          if (item.switches) swObj = item.switches;
          if (item.system) sysObj = item.system;
          if (item.player) playerObj = item.player;
          continue;
        }
        if (cls.includes('Party') || item['@gold'] !== undefined) partyObj = item;
        else if (cls.includes('Actors') || (item['@data'] && Array.isArray(item['@data']) && item['@data'][1] && item['@data'][1]['@name'])) actorsObj = item;
        else if (cls.includes('Variables') || (cls.includes('System') && item['@variables'])) varsObj = item;
        else if (cls.includes('Switches') || (cls.includes('System') && item['@switches'])) swObj = item;
        else if (cls.includes('System')) sysObj = item;
        else if (cls.includes('Player')) playerObj = item;
      }
      if (!partyObj && root[8] && root[8]['@gold'] !== undefined) partyObj = root[8];
      if (!partyObj && root[4] && root[4]['@gold'] !== undefined) partyObj = root[4];
      if (!actorsObj && root[7] && root[7]['@data']) actorsObj = root[7];
      if (!actorsObj && root[10] && root[10]['@data']) actorsObj = root[10];
      if (!varsObj && root[4] && root[4]['@data']) varsObj = root[4];
      if (!varsObj && root[8] && root[8]['@data']) varsObj = root[8];
      if (!swObj && root[3] && root[3]['@data']) swObj = root[3];
      if (!swObj && root[9] && root[9]['@data']) swObj = root[9];
    } else if (root && typeof root === 'object') {
      partyObj = root.party || root['@party'] || {};
      actorsObj = root.actors || root['@actors'] || {};
      varsObj = root.variables || root['@variables'] || {};
      swObj = root.switches || root['@switches'] || {};
      sysObj = root.system || root['@system'] || null;
      playerObj = root.player || root['@player'] || null;
    }
    return { party: partyObj, actors: actorsObj, variables: varsObj, switches: swObj, system: sysObj, player: playerObj };
  }

  let saveChanges = new Set();
  let currentGodModeHandler = null;
  let saveChangesDrawerOpen = false;

  function renderSaveChangesDrawer() {
    const drawer = document.getElementById('save-changes-drawer');
    if (!drawer) return;
    if (!saveChangesDrawerOpen || saveChanges.size === 0) {
      closeWithTransition(drawer, 125);
      if (saveChanges.size === 0) saveChangesDrawerOpen = false;
      return;
    }
    showWithTransition(drawer, 'flex');
    const items = Array.from(saveChanges).map(c => \`<span class="meta-pill" style="color:var(--accent-sage-bright); border-color:var(--accent-sage);">\${escapeHtml(c)}</span>\`).join('');
    drawer.innerHTML = \`<span style="font-size:0.78rem; font-weight:600; color:var(--text-secondary); text-transform:uppercase; margin-right:4px;">Modified:</span>\${items}<button type="button" class="btn btn-warn btn-sm" id="btn-drawer-revert-all" style="margin-left:auto;">Revert All</button>\`;
    const drawerRevBtn = document.getElementById('btn-drawer-revert-all');
    if (drawerRevBtn) drawerRevBtn.onclick = revertAllSaveChanges;
  }

  function updateSaveChangesBadge() {
    const badge = document.getElementById('label-changes');
    if (badge) {
      const count = saveChanges.size;
      badge.textContent = count === 0 ? '0 CHANGES' : (count === 1 ? '1 change' : count + ' changes');
      badge.classList.toggle('has-changes', count > 0);
      badge.setAttribute('aria-expanded', String(Boolean(saveChangesDrawerOpen && count > 0)));
    }
    const dlBtn = document.getElementById('btn-review-download');
    if (dlBtn) dlBtn.classList.toggle('has-unsaved', saveChanges.size > 0);
    renderSaveChangesDrawer();
  }

  if (labelChanges) {
    const toggleDrawer = () => {
      if (saveChanges.size === 0) {
        saveChangesDrawerOpen = false;
        renderSaveChangesDrawer();
        showToast('No unsaved save modifications yet.', 'info');
        return;
      }
      saveChangesDrawerOpen = !saveChangesDrawerOpen;
      renderSaveChangesDrawer();
    };
    labelChanges.onclick = toggleDrawer;
    labelChanges.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleDrawer();
      }
    };
  }

  function markSaveModified(field) {
    if (field) saveChanges.add(field);
    updateSaveChangesBadge();
  }

  function resetSaveModified() {
    saveChanges.clear();
    saveChangesDrawerOpen = false;
    updateSaveChangesBadge();
  }

  function renderDataFilesStatus() {
    const list = document.getElementById('datafiles-status-list');
    if (!list) return;
    const cats = [
      { key: 'items', label: 'Items.json' },
      { key: 'weapons', label: 'Weapons.json' },
      { key: 'armors', label: 'Armors.json' },
      { key: 'skills', label: 'Skills.json' },
      { key: 'states', label: 'States.json' },
      { key: 'elements', label: 'Elements (System.json)' },
      { key: 'variables', label: 'Variables (System.json)' },
      { key: 'switches', label: 'Switches (System.json)' },
      { key: 'aiTrans', label: 'Translation Map (MTool .json)' }
    ];
    list.innerHTML = cats.map(({ key, label }) => {
      const count = Object.keys(gameData[key] || {}).length;
      const statusHtml = count > 0
        ? \`<span style="color:var(--accent-sage-bright); font-family:var(--font-mono); font-size:0.78rem;">\${count} names</span>\`
        : \`<span style="color:var(--text-secondary); font-size:0.78rem;">Not loaded</span>\`;
      const clearBtn = count > 0
        ? \`<button type="button" class="btn btn-secondary btn-sm btn-clear-ref" data-ref="\${key}" style="padding:3px 8px; font-size:0.78rem;">Clear</button>\`
        : '';
      return \`
        <div style="background:var(--bg-header); border:1px solid var(--border-color); border-radius:var(--radius-sm); padding:10px 12px; display:flex; align-items:center; justify-content:space-between; gap:8px;">
          <div>
            <div style="font-size:0.82rem; font-weight:600; color:var(--text-primary);">\${escapeHtml(label)}</div>
            <div>\${statusHtml}</div>
          </div>
          \${clearBtn}
        </div>
      \`;
    }).join('');
    list.querySelectorAll('.btn-clear-ref').forEach(btn => {
      btn.onclick = () => {
        const key = btn.getAttribute('data-ref');
        if (!key || !gameData[key]) return;
        gameData[key] = {};
        if (key === 'items') gameData.itemTypes = {};
        if (key === 'elements') {
          gameData.equipTypes = {};
          gameData.skillTypes = {};
          gameData.weaponTypes = {};
          gameData.armorTypes = {};
        }
        if (gameData.meta && gameData.meta[key]) gameData.meta[key] = {};
        if (gameData.rawArrays && key in gameData.rawArrays) gameData.rawArrays[key] = null;
        if (key === 'aiTrans' || key === 'states' || key === 'elements' || key === 'skills') {
          refreshLoadedGameDataMeta();
        }
        renderDataFilesStatus();
        updateDbRefStatus();
        if (currentFile && currentFile.parsedRoot) setupVisualEditor();
        showToast(\`Cleared \${key} reference names.\`, 'info');
      };
    });
  }

  function setupVisualEditor() {
    const root = currentFile.parsedRoot;
    if (!root) return;

    if (currentFile.engine === 'wolf') {
      renderWolfRpgTab();
      return;
    }

    renderDataFilesStatus();
    const adapt = getGameAdapters(root, currentFile.engine);

    let goldParty = adapt.party;
    let goldKey = null;
    if (goldParty) {
      if (goldParty['@gold'] !== undefined) goldKey = '@gold';
      else if (goldParty._gold !== undefined) goldKey = '_gold';
      else if (goldParty.gold !== undefined) goldKey = 'gold';
      else {
        goldKey = (currentFile.engine === 'ruby') ? '@gold' : '_gold';
        goldParty[goldKey] = 0;
      }
    }
    let goldVal = (goldParty && goldKey) ? goldParty[goldKey] : 0;
    let origGoldVal = goldVal;
    if (currentFile.originalRoot) {
      const origAdapt = getGameAdapters(currentFile.originalRoot, currentFile.engine);
      if (origAdapt && origAdapt.party && goldKey && origAdapt.party[goldKey] !== undefined) {
        origGoldVal = origAdapt.party[goldKey];
      }
    }
    originalGold = origGoldVal;

    const goldInput = document.getElementById('quick-gold-input');
    goldInput.value = goldVal;
    const revBtn = document.getElementById('gold-revert-btn');
    if (revBtn) revBtn.classList.toggle('show', goldVal !== originalGold);

    function applyGold(newVal, syncInput = true) {
      const cleaned = String(newVal).replace(/[^0-9-]/g, '');
      const num = Math.max(0, parseInt(cleaned, 10) || 0);
      if (goldParty && goldKey) {
        goldParty[goldKey] = num;
      }
      if (syncInput) {
        goldInput.value = num;
      }
      if (revBtn) revBtn.classList.toggle('show', num !== originalGold);
      if (num === originalGold) {
        saveChanges.delete('Gold');
        updateSaveChangesBadge();
      } else {
        markSaveModified('Gold');
      }
    }

    goldInput.oninput = () => applyGold(goldInput.value, false);
    goldInput.onchange = () => applyGold(goldInput.value, true);
    document.getElementById('btn-gold-add-10k').onclick = () => {
      applyGold((parseInt(goldInput.value, 10) || 0) + 10000, true);
      showToast('+10,000 Gold added.', 'success');
    };
    document.getElementById('btn-gold-add-100k').onclick = () => {
      applyGold((parseInt(goldInput.value, 10) || 0) + 100000, true);
      showToast('+100,000 Gold added.', 'success');
    };
    document.getElementById('btn-gold-max').onclick = () => {
      const prevGold = (goldParty && goldKey) ? Number(goldParty[goldKey]) || 0 : (parseInt(goldInput.value, 10) || 0);
      const hadGoldMod = saveChanges.has('Gold');
      applyGold(9999999, true);
      showToast('Gold set to 9,999,999.', 'success', () => {
        applyGold(prevGold, true);
        if (!hadGoldMod && prevGold === originalGold) {
          saveChanges.delete('Gold');
          updateSaveChangesBadge();
        }
      });
    };
    if (revBtn) {
      revBtn.onclick = () => {
        applyGold(originalGold, true);
        showToast('Gold reverted to ' + originalGold, 'info');
      };
    }

    function triggerSuperGodMode() {
      applyGold(9999999, true);

      const actorsObj = adapt.actors;
      const actorsData = getJsonExArray(actorsObj ? (actorsObj._data || actorsObj['@data'] || actorsObj) : []);
      actorsData.forEach(actor => {
        if (!actor) return;
        if (actor._level !== undefined) actor._level = 99;
        if (actor['@level'] !== undefined) actor['@level'] = 99;
        if (getActorExp(actor) < 999999) setActorExp(actor, 9999999);
        if (actor._hp !== undefined) actor._hp = 9999;
        if (actor['@hp'] !== undefined) actor['@hp'] = 9999;
        if (actor._mp !== undefined) actor._mp = 9999;
        if (actor['@mp'] !== undefined) actor['@mp'] = 9999;
        if (actor['@sp'] !== undefined) actor['@sp'] = 9999;
        const paramPlus = actor._paramPlus || actor['@param_plus'];
        if (paramPlus) {
          const p = getJsonExArray(paramPlus);
          for (let i = 0; i < 8; i++) p[i] = 9999;
        }
        ['@maxhp_plus', '@maxsp_plus', '@str_plus', '@dex_plus', '@agi_plus', '@int_plus'].forEach(k => {
          if (actor[k] !== undefined) actor[k] = 9999;
        });
      });

      if (adapt.party) {
        const items = ensurePartyBag(adapt.party, 'items');
        const weapons = ensurePartyBag(adapt.party, 'weapons');
        const armors = ensurePartyBag(adapt.party, 'armors');
        if (!Array.isArray(items)) {
          Object.keys(items).forEach(k => {
            const meta = gameData.meta && gameData.meta.items ? gameData.meta.items[k] : null;
            if (gameData.itemTypes && gameData.itemTypes[k] === 2) return;
            if (meta && meta.isDummy) return;
            if (typeof items[k] === 'number' && items[k] > 0) items[k] = (meta && meta.maxItem) ? meta.maxItem : 99;
          });
        }
        if (!Array.isArray(weapons)) {
          Object.keys(weapons).forEach(k => { if (typeof weapons[k] === 'number' && weapons[k] > 0) weapons[k] = 99; });
        }
        if (!Array.isArray(armors)) {
          Object.keys(armors).forEach(k => { if (typeof armors[k] === 'number' && armors[k] > 0) armors[k] = 99; });
        }
      }

      setupVisualEditor();
      markSaveModified('MAX ALL');
      showToast('Maxed party & items (9.9M G, 9999 stats, 99x).', 'success');
    }

    const btnSecretGod = document.getElementById('btn-secret-godmode');
    const confirmGodMode = () => {
      openConfirmDialog({
        title: 'Max All Party & Inventory?',
        message: 'Sets Gold to 9,999,999, all party members to Lv 99 with 9999 stats, and owned regular items, weapons, and armors to 99x.',
        confirmLabel: 'Apply Max Preset',
        danger: false,
        onConfirm: triggerSuperGodMode
      });
    };
    if (btnSecretGod) {
      btnSecretGod.onclick = confirmGodMode;
    }
    currentGodModeHandler = confirmGodMode;

    document.getElementById('inventory-search').oninput = () => renderInventoryTab(adapt.party);
    document.getElementById('inventory-owned-only').onchange = () => renderInventoryTab(adapt.party);
    document.getElementById('weapons-search').oninput = () => renderWeaponsTab(adapt.party);
    const wOwned = document.getElementById('weapons-owned-only');
    if (wOwned) wOwned.onchange = () => renderWeaponsTab(adapt.party);
    document.getElementById('armors-search').oninput = () => renderArmorsTab(adapt.party);
    const aOwned = document.getElementById('armors-owned-only');
    if (aOwned) aOwned.onchange = () => renderArmorsTab(adapt.party);
    document.getElementById('variables-search').oninput = () => renderVariablesTab(adapt.variables);
    document.getElementById('vars-nonzero-only').onchange = () => renderVariablesTab(adapt.variables);
    const swSearch = document.getElementById('switches-search');
    if (swSearch) swSearch.oninput = () => renderSwitchesTab(adapt.switches);
    const swFilter = document.getElementById('switches-filter');
    if (swFilter) swFilter.onchange = () => renderSwitchesTab(adapt.switches);

    const btnCompare = document.getElementById('btn-compare-save-vars');
    const compareInput = document.getElementById('compare-save-input');
    const btnClearCompare = document.getElementById('btn-clear-compare-vars');
    if (btnCompare && compareInput) {
      btnCompare.onclick = () => compareInput.click();
      compareInput.onchange = (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        if (f.size > 50 * 1024 * 1024) {
          showToast('Comparison file exceeds the 50MB safety limit.', 'danger');
          compareInput.value = '';
          return;
        }
        const r = new FileReader();
        r.onload = async () => {
          try {
            const p = await parseSaveData(new Uint8Array(r.result), f.name);
            const ad = getGameAdapters(p.root, p.engine);
            compareBaseline = {
              fileName: f.name,
              vars: getJsonExArray(ad.variables ? (ad.variables['@data'] || ad.variables._data || ad.variables) : []),
              switches: getJsonExArray(ad.switches ? (ad.switches['@data'] || ad.switches._data || ad.switches) : [])
            };
            if (btnClearCompare) btnClearCompare.style.display = 'inline-block';
            renderVariablesTab(adapt.variables);
            renderSwitchesTab(adapt.switches);
            showToast('Compared against ' + f.name, 'success');
          } catch (err) {
            showToast('Could not parse comparison save: ' + err.message, 'danger');
          }
        };
        r.readAsArrayBuffer(f);
        compareInput.value = '';
      };
    }
    if (btnClearCompare) {
      btnClearCompare.onclick = () => {
        compareBaseline = null;
        btnClearCompare.style.display = 'none';
        renderVariablesTab(adapt.variables);
        renderSwitchesTab(adapt.switches);
        showToast('Cleared save comparison filter.', 'info');
      };
    }

    renderSystemQolBar(adapt.system, adapt.player);
    renderCharactersTab(adapt.actors);
    renderInventoryTab(adapt.party);
    renderWeaponsTab(adapt.party);
    renderArmorsTab(adapt.party);
    renderVariablesTab(adapt.variables);
    renderSwitchesTab(adapt.switches);
  }

  function renderWolfRpgTab() {
    const charDropdown = document.getElementById('char-dropdown');
    const safeWolfName = escapeHtml(currentFile.name || 'SaveData.sav');
    charDropdown.innerHTML = '<option>WOLF RPG Editor: ' + safeWolfName + '</option>';
    document.getElementById('badge-char-count').textContent = 'WOLF';
    document.getElementById('badge-item-count').textContent = '0';
    document.getElementById('badge-weapon-count').textContent = '0';
    document.getElementById('badge-armor-count').textContent = '0';
    document.getElementById('badge-var-count').textContent = '0';
    document.getElementById('badge-switch-count').textContent = '0';
    const goldInput = document.getElementById('quick-gold-input');
    if (goldInput) goldInput.value = 0;
    ['qol-system-bar', 'char-skills-panel', 'inventory-cards-container', 'weapons-cards-container', 'armors-cards-container', 'variables-cards-container', 'switches-cards-container'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = '';
    });

    const container = document.getElementById('char-stats-container');
    container.innerHTML = \`
      <div style="grid-column: 1 / -1; background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-lg); padding: 24px; display: flex; flex-direction: column; gap: 16px;">
        <div>
          <h3 style="color:var(--accent-sand); margin:0 0 4px 0;">WOLF RPG Editor Save Detected</h3>
          <div style="color:var(--text-secondary); font-size:0.84rem;">File: <b>\${safeWolfName}</b> (\${formatBytes(currentFile.size)}) | Engine: WOLF RPG Editor Pro 3.50+</div>
        </div>

        <div style="background:var(--accent-amber-bg); border-left: 3px solid var(--accent-amber); padding: 14px 18px; border-radius: var(--radius-sm); font-size: 0.86rem; line-height: 1.5; color: var(--text-primary);">
          <b>Important Notice:</b><br>
          WOLF RPG Editor Pro uses proprietary 128-byte block encryption with strict binary checksums. Direct file modification without the game's internal key will corrupt the save file.
        </div>

        <div style="background:var(--bg-header); border: 1px solid var(--border-color); padding: 18px; border-radius: var(--radius-md);">
          <h4 style="color:var(--accent-sand); margin:0 0 10px 0;">Recommended Memory Editing Procedure:</h4>
          <ol style="margin:0; padding-left:20px; color:var(--text-primary); font-size:0.86rem; display:flex; flex-direction:column; gap:6px;">
            <li>Launch <b>GamePro.exe</b> normally.</li>
            <li>Attach <b>Cheat Engine</b> to the <code>GamePro.exe</code> process.</li>
            <li>Set Value Type to <b>4 Bytes</b>, enter your current Gold or HP value, and click <i>First Scan</i>.</li>
            <li>Change the value in-game (spend gold or take damage), enter the updated number, and click <i>Next Scan</i>.</li>
            <li>Modify the matched address to <b>999,999</b> and save inside the game normally.</li>
          </ol>
        </div>
      </div>
    \`;
  }

  function renderCharactersTab(actorsObj) {
    const charDropdown = document.getElementById('char-dropdown');
    charDropdown.innerHTML = '';
    const container = document.getElementById('char-stats-container');
    container.innerHTML = '';
    const skillsPanel = document.getElementById('char-skills-panel');
    if (skillsPanel) skillsPanel.innerHTML = '';
    const btnFullHeal = document.getElementById('btn-char-full-heal');
    const btnCureStates = document.getElementById('btn-char-cure-states');
    const btnMaxStats = document.getElementById('btn-char-max-stats');

    const setEmptyCharState = () => {
      document.getElementById('badge-char-count').textContent = '0';
      const emptyOpt = document.createElement('option');
      emptyOpt.value = '';
      emptyOpt.textContent = 'No party members';
      charDropdown.appendChild(emptyOpt);
      charDropdown.disabled = true;
      [btnCureStates, btnFullHeal, btnMaxStats].forEach(b => {
        if (b) { b.disabled = true; b.onclick = null; }
      });
      container.innerHTML = '<div class="empty-state">No party members in this save.</div>';
      if (skillsPanel) skillsPanel.style.display = 'none';
    };

    if (!actorsObj) {
      setEmptyCharState();
      return;
    }

    const actorsData = getJsonExArray(actorsObj._data || actorsObj['@data'] || actorsObj);
    const validActors = [];
    actorsData.forEach((act, idx) => {
      if (act && (act._name || act['@name'] || act._actorId || act['@actor_id'] || act._level || act['@level'])) {
        validActors.push({ actor: act, index: idx });
      }
    });

    if (validActors.length === 0) {
      setEmptyCharState();
      return;
    }

    document.getElementById('badge-char-count').textContent = validActors.length;
    charDropdown.disabled = false;
    [btnCureStates, btnFullHeal, btnMaxStats].forEach(b => {
      if (b) b.disabled = false;
    });
    if (skillsPanel) skillsPanel.style.display = '';

    validActors.forEach(item => {
      const opt = document.createElement('option');
      opt.value = item.index;
      const name = item.actor._name || item.actor['@name'] || \`Actor #\${item.index}\`;
      const lvl = item.actor._level || item.actor['@level'] || 1;
      opt.textContent = \`#\${item.index} — \${name} (Lv. \${lvl})\`;
      charDropdown.appendChild(opt);
    });

    const hasCurrentIdx = validActors.some(v => v.index === activeCharacterIndex);
    if (!hasCurrentIdx) activeCharacterIndex = validActors[0].index;
    charDropdown.value = activeCharacterIndex;
    charDropdown.onchange = () => {
      activeCharacterIndex = parseInt(charDropdown.value);
      renderCharacterStats(actorsData[activeCharacterIndex]);
    };
    renderCharacterStats(actorsData[activeCharacterIndex]);

    if (btnFullHeal) {
      btnFullHeal.onclick = () => {
        const actor = actorsData[activeCharacterIndex];
        if (!actor) return;
        if (actor._hp !== undefined) actor._hp = 9999;
        if (actor['@hp'] !== undefined) actor['@hp'] = 9999;
        if (actor._mp !== undefined) actor._mp = 9999;
        if (actor['@mp'] !== undefined) actor['@mp'] = 9999;
        if (actor['@sp'] !== undefined) actor['@sp'] = 9999;
        renderCharacterStats(actor);
        markSaveModified('Full Heal');
        showToast('Full HP/MP restore applied.', 'success');
      };
    }

    if (btnCureStates) {
      btnCureStates.onclick = () => {
        const actor = actorsData[activeCharacterIndex];
        if (!actor) return;
        let cleared = 0;
        if (Array.isArray(actor._states)) { cleared = actor._states.length; actor._states = []; }
        else if (actor._states && Array.isArray(actor._states['@a'])) { cleared = actor._states['@a'].length; actor._states['@a'] = []; }
        if (Array.isArray(actor['@states'])) { cleared = actor['@states'].length; actor['@states'] = []; }
        else if (actor['@states'] && Array.isArray(actor['@states']['@a'])) { cleared = actor['@states']['@a'].length; actor['@states']['@a'] = []; }
        renderCharacterStats(actor);
        markSaveModified('Cure States');
        showToast(\`Cleared \${cleared} active status effect(s).\`, 'success');
      };
    }

    if (btnMaxStats) {
      btnMaxStats.onclick = () => {
        const actor = actorsData[activeCharacterIndex];
        if (!actor) return;
        const paramPlus = actor._paramPlus || actor['@param_plus'];
        const pArr = paramPlus ? getJsonExArray(paramPlus) : null;
        const prev = {
          level: actor._level,
          rubyLevel: actor['@level'],
          exp: getActorExp(actor),
          hp: actor._hp,
          rubyHp: actor['@hp'],
          mp: actor._mp,
          rubyMp: actor['@mp'],
          sp: actor['@sp'],
          paramPlus: pArr ? pArr.slice() : null,
          plusProps: {}
        };
        ['@maxhp_plus', '@maxsp_plus', '@str_plus', '@dex_plus', '@agi_plus', '@int_plus'].forEach(k => {
          if (actor[k] !== undefined) prev.plusProps[k] = actor[k];
        });
        const hadMaxMod = saveChanges.has('Max Stats');

        if (actor._level !== undefined) actor._level = 99;
        if (actor['@level'] !== undefined) actor['@level'] = 99;
        if (getActorExp(actor) < 999999) setActorExp(actor, 9999999);
        if (actor._hp !== undefined) actor._hp = 9999;
        if (actor['@hp'] !== undefined) actor['@hp'] = 9999;
        if (actor._mp !== undefined) actor._mp = 9999;
        if (actor['@mp'] !== undefined) actor['@mp'] = 9999;
        if (actor['@sp'] !== undefined) actor['@sp'] = 9999;
        if (pArr) {
          for (let i = 0; i < 8; i++) pArr[i] = 9999;
        }
        Object.keys(prev.plusProps).forEach(k => {
          actor[k] = 9999;
        });
        renderCharacterStats(actor);
        markSaveModified('Max Stats');
        showToast('All character stats and bonuses set to 9999.', 'success', () => {
          if (prev.level !== undefined) actor._level = prev.level;
          if (prev.rubyLevel !== undefined) actor['@level'] = prev.rubyLevel;
          setActorExp(actor, prev.exp);
          if (prev.hp !== undefined) actor._hp = prev.hp;
          if (prev.rubyHp !== undefined) actor['@hp'] = prev.rubyHp;
          if (prev.mp !== undefined) actor._mp = prev.mp;
          if (prev.rubyMp !== undefined) actor['@mp'] = prev.rubyMp;
          if (prev.sp !== undefined) actor['@sp'] = prev.sp;
          if (pArr && prev.paramPlus) {
            for (let i = 0; i < prev.paramPlus.length; i++) pArr[i] = prev.paramPlus[i];
          }
          Object.keys(prev.plusProps).forEach(k => { actor[k] = prev.plusProps[k]; });
          if (!hadMaxMod) {
            saveChanges.delete('Max Stats');
            updateSaveChangesBadge();
          }
          renderCharacterStats(actor);
        });
      };
    }
  }

  function getActorExp(actor) {
    if (!actor) return 0;
    const raw = actor['@exp'] !== undefined ? actor['@exp'] : actor._exp;
    if (typeof raw === 'number') return raw;
    if (raw && typeof raw === 'object') {
      const classId = actor._classId || actor['@class_id'] || 1;
      if (Array.isArray(raw['@a']) && raw['@a'][classId] !== undefined) return Number(raw['@a'][classId]) || 0;
      if (raw[classId] !== undefined) return Number(raw[classId]) || 0;
      const keys = Object.keys(raw).filter(k => !k.startsWith('@') && raw[k] !== null && raw[k] !== undefined);
      if (keys.length > 0) return Number(raw[keys[0]]) || 0;
    }
    return 0;
  }

  function setActorExp(actor, val) {
    if (!actor) return;
    const num = Math.max(0, parseInt(val, 10) || 0);
    const rawClassId = actor._classId || actor['@class_id'] || 1;
    const classId = isSafeKey(rawClassId) ? rawClassId : 1;
    if (actor['@exp'] !== undefined) {
      if (typeof actor['@exp'] === 'number') {
        actor['@exp'] = num;
      } else if (actor['@exp'] && typeof actor['@exp'] === 'object') {
        actor['@exp'][classId] = num;
        Object.keys(actor['@exp']).filter(k => !k.startsWith('@') && isSafeKey(k)).forEach(k => { actor['@exp'][k] = num; });
      }
      return;
    }
    if (typeof actor._exp === 'number') {
      actor._exp = num;
    } else {
      if (!actor._exp || typeof actor._exp !== 'object') actor._exp = {};
      if (Array.isArray(actor._exp['@a'])) {
        actor._exp['@a'][classId] = num;
      } else {
        actor._exp[classId] = num;
        Object.keys(actor._exp).filter(k => !k.startsWith('@') && isSafeKey(k)).forEach(k => { actor._exp[k] = num; });
      }
    }
  }

  function renderSystemQolBar(sysObj, playerObj) {
    const qolBar = document.getElementById('qol-system-bar');
    if (!qolBar) return;
    qolBar.innerHTML = '';
    if (!sysObj && !playerObj) return;

    if (playerObj) {
      const spdKey = playerObj['@move_speed'] !== undefined ? '@move_speed' : '_moveSpeed';
      const curSpd = playerObj[spdKey] !== undefined ? playerObj[spdKey] : 4;
      const spdCard = document.createElement('div');
      spdCard.className = 'stat-card';
      spdCard.innerHTML = \`
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="stat-title">MOVE SPEED</span>
          <span class="stat-desc">4=Normal, 5=Fast, 6=Max</span>
        </div>
        <input type="number" id="qol-move-speed" class="stat-input" min="1" max="6" value="\${escapeHtml(curSpd)}">
      \`;
      spdCard.querySelector('input').onchange = (e) => {
        const v = Math.min(6, Math.max(1, parseInt(e.target.value, 10) || 4));
        playerObj[spdKey] = v;
        e.target.value = v;
        markSaveModified('Move Speed');
      };
      qolBar.appendChild(spdCard);

      const thrKey = playerObj['@through'] !== undefined ? '@through' : '_through';
      const isThr = Boolean(playerObj[thrKey]);
      const thrCard = document.createElement('div');
      thrCard.className = 'stat-card';
      thrCard.innerHTML = \`
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="stat-title">NO-CLIP (WALK THRU)</span>
          <label class="toggle-switch"><input type="checkbox" id="qol-noclip" \${isThr?'checked':''}><span class="slider"></span></label>
        </div>
        <span class="stat-desc">Bypass walls / stuck tiles</span>
      \`;
      thrCard.querySelector('input').onchange = (e) => {
        playerObj[thrKey] = e.target.checked;
        markSaveModified('No-Clip');
      };
      qolBar.appendChild(thrCard);
    }

    if (sysObj) {
      const isRuby = sysObj['@save_disabled'] !== undefined || currentFile.engine === 'ruby';
      const saveAllowed = isRuby ? !sysObj['@save_disabled'] : (sysObj._saveEnabled !== false);
      const saveCard = document.createElement('div');
      saveCard.className = 'stat-card';
      saveCard.innerHTML = \`
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="stat-title">ALLOW SAVE</span>
          <label class="toggle-switch"><input type="checkbox" id="qol-allow-save" \${saveAllowed?'checked':''}><span class="slider"></span></label>
        </div>
        <span class="stat-desc">Unlock saving anywhere</span>
      \`;
      saveCard.querySelector('input').onchange = (e) => {
        if (isRuby) sysObj['@save_disabled'] = !e.target.checked;
        else sysObj._saveEnabled = e.target.checked;
        markSaveModified('Allow Save');
      };
      qolBar.appendChild(saveCard);

      const encAllowed = isRuby ? !sysObj['@encounter_disabled'] : (sysObj._encounterEnabled !== false);
      const encCard = document.createElement('div');
      encCard.className = 'stat-card';
      encCard.innerHTML = \`
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="stat-title">ENCOUNTERS</span>
          <label class="toggle-switch"><input type="checkbox" id="qol-encounters" \${encAllowed?'checked':''}><span class="slider"></span></label>
        </div>
        <span class="stat-desc">Random monster battles</span>
      \`;
      encCard.querySelector('input').onchange = (e) => {
        if (isRuby) sysObj['@encounter_disabled'] = !e.target.checked;
        else sysObj._encounterEnabled = e.target.checked;
        markSaveModified('Encounters');
      };
      qolBar.appendChild(encCard);
    }

    if (playerObj) {
      const mapKey = playerObj['@map_id'] !== undefined ? '@map_id' : (playerObj._mapId !== undefined ? '_mapId' : (currentFile.engine === 'ruby' ? '@map_id' : '_mapId'));
      const xKey = playerObj['@x'] !== undefined ? '@x' : (playerObj._x !== undefined ? '_x' : (currentFile.engine === 'ruby' ? '@x' : '_x'));
      const yKey = playerObj['@y'] !== undefined ? '@y' : (playerObj._y !== undefined ? '_y' : (currentFile.engine === 'ruby' ? '@y' : '_y'));
      const curMap = playerObj[mapKey] !== undefined ? playerObj[mapKey] : 0;
      const curX = playerObj[xKey] !== undefined ? playerObj[xKey] : 0;
      const curY = playerObj[yKey] !== undefined ? playerObj[yKey] : 0;

      const locCard = document.createElement('div');
      locCard.className = 'stat-card';
      locCard.innerHTML = \`
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="stat-title">LOCATION (MAP / X / Y)</span>
          <span class="stat-desc">Teleport coordinates</span>
        </div>
        <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:6px;">
          <input type="number" id="qol-map-id" class="stat-input" min="0" value="\${escapeHtml(curMap)}" title="Map ID" aria-label="Map ID" style="width:100%; min-width:0; box-sizing:border-box; padding:4px 6px; font-size:0.84rem;">
          <input type="number" id="qol-player-x" class="stat-input" min="0" value="\${escapeHtml(curX)}" title="Player X" aria-label="Player X" style="width:100%; min-width:0; box-sizing:border-box; padding:4px 6px; font-size:0.84rem;">
          <input type="number" id="qol-player-y" class="stat-input" min="0" value="\${escapeHtml(curY)}" title="Player Y" aria-label="Player Y" style="width:100%; min-width:0; box-sizing:border-box; padding:4px 6px; font-size:0.84rem;">
        </div>
      \`;
      const mapIn = locCard.querySelector('#qol-map-id');
      const xIn = locCard.querySelector('#qol-player-x');
      const yIn = locCard.querySelector('#qol-player-y');
      if (mapIn) {
        mapIn.onchange = (e) => {
          const v = Math.max(0, parseInt(e.target.value, 10) || 0);
          playerObj[mapKey] = v;
          e.target.value = v;
          markSaveModified('Player Location');
        };
      }
      if (xIn) {
        xIn.onchange = (e) => {
          const v = Math.max(0, parseInt(e.target.value, 10) || 0);
          playerObj[xKey] = v;
          if (xKey === '_x' && playerObj._realX !== undefined) playerObj._realX = v;
          e.target.value = v;
          markSaveModified('Player Location');
        };
      }
      if (yIn) {
        yIn.onchange = (e) => {
          const v = Math.max(0, parseInt(e.target.value, 10) || 0);
          playerObj[yKey] = v;
          if (yKey === '_y' && playerObj._realY !== undefined) playerObj._realY = v;
          e.target.value = v;
          markSaveModified('Player Location');
        };
      }
      qolBar.appendChild(locCard);
    }
  }

  function renderCharacterStats(actor) {
    const container = document.getElementById('char-stats-container');
    container.innerHTML = '';
    if (!actor) return;

    function makeCard(title, label, val, onCommit, isString = false) {
      const card = document.createElement('div');
      card.className = 'stat-card';
      card.innerHTML = \`
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="stat-title">\${escapeHtml(title)}</span>
          <span class="stat-desc">\${escapeHtml(label)}</span>
        </div>
        <input type="text" class="stat-input" value="\${escapeHtml(val)}">
      \`;
      const input = card.querySelector('input');
      input.onchange = () => {
        if (isString) {
          onCommit(String(input.value));
        } else {
          const num = Math.trunc(Number(input.value) || 0);
          input.value = num;
          onCommit(num);
        }
        markSaveModified('Stat ' + title);
      };
      container.appendChild(card);
      return input;
    }

    function updateDropdownOption() {
      const dd = document.getElementById('char-dropdown');
      if (!dd || !dd.children) return;
      const opt = Array.from(dd.children).find(o => Number(o.value) === activeCharacterIndex);
      if (opt) {
        const nm = actor._name || actor['@name'] || \`Actor #\${activeCharacterIndex}\`;
        const lv = actor._level || actor['@level'] || 1;
        opt.textContent = \`#\${activeCharacterIndex} — \${nm} (Lv. \${lv})\`;
      }
    }

    const lvlKey = actor['@level'] !== undefined ? '@level' : '_level';
    let expInput = null;
    makeCard('LEVEL', 'Character Level', actor[lvlKey] ?? 1, (v) => {
      const prevLvl = Number(actor[lvlKey]) || 1;
      const nextLvl = Math.max(1, parseInt(v, 10) || 1);
      actor[lvlKey] = nextLvl;
      if (nextLvl < prevLvl || nextLvl === 1) {
        setActorExp(actor, 0);
        if (expInput) expInput.value = 0;
      }
      updateDropdownOption();
    });

    expInput = makeCard('EXP', 'Total Experience', getActorExp(actor), (v) => setActorExp(actor, v));

    const hpKey = actor['@hp'] !== undefined ? '@hp' : '_hp';
    makeCard('HP', 'Current HP', actor[hpKey] ?? 100, (v) => actor[hpKey] = Math.max(0, v));

    const mpKey = actor['@mp'] !== undefined ? '@mp' : (actor['@sp'] !== undefined ? '@sp' : '_mp');
    makeCard('MP / SP', 'Current MP / SP', actor[mpKey] ?? 50, (v) => actor[mpKey] = Math.max(0, v));

    const nameKey = actor['@name'] !== undefined ? '@name' : '_name';
    if (actor[nameKey] !== undefined) {
      makeCard('NAME', 'Character Name', String(actor[nameKey] || ''), (v) => {
        actor[nameKey] = String(v);
        updateDropdownOption();
      }, true);
    }

    const paramPlus = actor._paramPlus || actor['@param_plus'];
    if (paramPlus) {
      const pPlus = getJsonExArray(paramPlus);
      const names = ['MHP', 'MMP', 'ATK', 'DEF', 'MAT', 'MDF', 'AGI', 'LUK'];
      names.forEach((name, i) => makeCard(name, \`\${name} Bonus\`, pPlus[i] || 0, (v) => pPlus[i] = v));
    } else if (actor['@str_plus'] !== undefined || actor['@maxhp_plus'] !== undefined) {
      const xpStats = [
        ['MHP', '@maxhp_plus'], ['MSP', '@maxsp_plus'], ['STR', '@str_plus'],
        ['DEX', '@dex_plus'], ['AGI', '@agi_plus'], ['INT', '@int_plus']
      ];
      xpStats.forEach(([label, key]) => {
        if (actor[key] !== undefined) makeCard(label, \`\${label} Bonus\`, actor[key] || 0, (v) => actor[key] = v);
      });
    }

    renderCharacterSkills(actor);
  }

  function renderCharacterSkills(actor) {
    const panel = document.getElementById('char-skills-panel');
    if (!panel || !actor) return;
    const rawSkills = actor['@skills'] !== undefined ? actor['@skills'] : actor._skills;
    let skillsArr = [];
    let skillsAttached = false;
    if (Array.isArray(rawSkills)) {
      skillsArr = rawSkills;
      skillsAttached = true;
    } else if (rawSkills && Array.isArray(rawSkills['@a'])) {
      skillsArr = rawSkills['@a'];
      skillsAttached = true;
    }

    const badgesHtml = skillsArr.map((sid, idx) => {
      const sName = (gameData.skills && gameData.skills[sid]) ? \`#\${sid} \${gameData.skills[sid]}\` : \`Skill #\${sid}\`;
      return \`<span class="meta-pill" style="display:inline-flex; align-items:center; gap:6px; padding:4px 8px;">\${escapeHtml(sName)} <button type="button" class="btn-del-skill" data-idx="\${idx}" style="background:none; border:none; color:var(--text-secondary); cursor:pointer; font-weight:700;">&times;</button></span>\`;
    }).join('');

    panel.innerHTML = \`
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:10px;">
        <span style="font-size:0.82rem; font-weight:600; color:var(--accent-sand); text-transform:uppercase;">Learned Skills (\${skillsArr.length})</span>
        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
          <select id="char-skill-picker" style="display:none; height:30px; line-height:1.2; min-width:190px; max-width:240px; padding:4px 8px; background:var(--bg-input); border:1px solid var(--border-color); border-radius:var(--radius-sm); color:var(--text-primary); font-size:0.82rem;"></select>
          <input type="number" id="char-add-skill-id" class="stat-input" placeholder="Skill ID" style="flex:0 0 auto; width:95px; padding:4px 8px;" min="1">
          <button type="button" class="btn btn-primary btn-sm" id="btn-char-add-skill">+ Learn Skill</button>
        </div>
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:6px;">\${badgesHtml || '<span style="font-size:0.8rem; color:var(--text-secondary);">No skills learned yet.</span>'}</div>
    \`;

    const skillPicker = document.getElementById('char-skill-picker');
    populateEntityPicker(skillPicker, gameData.skills, null, gameData.meta ? gameData.meta.skills : null);

    const btnAddSkill = document.getElementById('btn-char-add-skill');
    const inpAddSkill = document.getElementById('char-add-skill-id');
    if (btnAddSkill && inpAddSkill) {
      btnAddSkill.onclick = () => {
        const rawSkill = (skillPicker && skillPicker.value) ? skillPicker.value : inpAddSkill.value;
        const sid = parseInt(rawSkill, 10);
        if (!sid || sid <= 0) {
          showToast('Select a skill or enter a valid Skill ID first.', 'warn');
          return;
        }
        if (!skillsArr.includes(sid)) {
          if (!skillsAttached) {
            const isRubyActor = currentFile.engine === 'ruby' || actor.__ruby_class__ || actor['@name'] !== undefined;
            if (isRubyActor) actor['@skills'] = skillsArr;
            else actor._skills = skillsArr;
            skillsAttached = true;
          }
          skillsArr.push(sid);
          if (skillPicker) skillPicker.value = '';
          inpAddSkill.value = '';
          markSaveModified('Learn Skill #' + sid);
          renderCharacterSkills(actor);
          showToast('Learned Skill #' + sid, 'success');
        } else {
          if (skillPicker) skillPicker.value = '';
          inpAddSkill.value = '';
          showToast('Skill #' + sid + ' is already learned.', 'info');
        }
      };
    }
    panel.querySelectorAll('.btn-del-skill').forEach(btn => {
      btn.onclick = () => {
        const idx = parseInt(btn.getAttribute('data-idx'), 10);
        if (!isNaN(idx)) {
          skillsArr.splice(idx, 1);
          markSaveModified('Remove Skill');
          renderCharacterSkills(actor);
        }
      };
    });
  }

  function isDummyDbName(name) {
    if (!name) return true;
    const t = String(name).trim();
    return t === '' || /^[-=_*#■◆▼▲]+/.test(t);
  }

  function cleanRpgText(str) {
    return String(str || '')
      .replace(/<br\\s*\\/?>/gi, ' / ')
      .replace(/\\\\(?:c|n|v|i)\\[\\d+\\]|\\\\[{}]/gi, '')
      .replace(/\\s+/g, ' ')
      .trim();
  }

  function normalizeFullWidth(str) {
    return String(str || '')
      .replace(/[０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
      .replace(/＋/g, '+')
      .replace(/－/g, '-')
      .replace(/ー(?=[0-9])/g, '-')
      .replace(/％/g, '%')
      .replace(/＝/g, '=')
      .replace(/：/g, ':')
      .replace(/[、。]/g, ' ');
  }

  function parseMaxItemTag(note) {
    const m = String(note || '').match(/<max\\s*item\\s*:\\s*(\\d+)>/i);
    return m ? Math.max(1, parseInt(m[1], 10)) : null;
  }

  function isEventDummyItem(entry) {
    if (!entry) return false;
    const name = String(entry.name || '');
    const desc = String(entry.description || '');
    const note = String(entry.note || '');
    return entry.itypeId === 3 || entry.itypeId === 4 ||
      /<SGカテゴリ|<SG説明/i.test(note) ||
      /イベント用|ダミー|未使用|^[\\s？?]+$/.test(name) ||
      /イベント用|ダミー|未使用/.test(desc);
  }

  function isKeyOrEventItem(entry) {
    if (!entry) return false;
    const name = String(entry.name || '').trim();
    const desc = String(entry.description || '');
    return entry.itypeId === 2 || /イベントアイテム|貴重品|システム/.test(desc) || /^★/.test(name);
  }

  const JP_GLOSS_MAP = [
    ['イベント用ダミー', 'Event Dummy'],
    ['イベントアイテム', 'Event Item '],
    ['イベント用', 'Event Use'],
    ['ダミー', 'Dummy'],
    ['未使用', 'Unused'],
    ['貴重品', 'Key Item '],
    ['換金', 'Cash Item '],
    ['改造', 'Upgrade Mat '],
    ['採掘', 'Mining '],
    ['説明書', 'Manual '],
    ['使用者', 'Self '],
    ['良いリスナー', 'Good Listeners '],
    ['悪いリスナー', 'Bad Listeners '],
    ['リスナー増加率', 'Listener Rate '],
    ['リスナー', 'Listeners '],
    ['淫乱な気持ち', 'Lewdness '],
    ['淫乱', 'Lewd '],
    ['毎日', 'Daily '],
    ['確率で', ' Chance '],
    ['確率', ' Chance '],
    ['増加率', ' Rate '],
    ['意欲度', 'Motivation '],
    ['やる気', 'Motivation '],
    ['メンタル', 'Mental '],
    ['ストレス', 'Stress '],
    ['好感度', 'Affection '],
    ['堕落度', 'Corruption '],
    ['お金', 'Money '],
    ['所持金', 'Gold '],
    ['円', ' Yen'],
    ['最高級回復薬', 'Max Potion'],
    ['高級回復薬', 'Hi-Potion'],
    ['回復薬', 'Potion'],
    ['最高級霊薬', 'Max Ether'],
    ['高級霊薬', 'Hi-Ether'],
    ['霊薬', 'Ether'],
    ['蘇生薬', 'Revive Potion'],
    ['毒消し', 'Antidote'],
    ['媚薬', 'Aphrodisiac'],
    ['浄化草', 'Purify Herb'],
    ['忘却葉', 'Reset Herb'],
    ['釣り竿', 'Fishing Rod'],
    ['強化石', 'Upgrade Stone'],
    ['鉱石', 'Ore'],
    ['攻撃を', 'Attack '],
    ['防御する', ' Block'],
    ['最大HP', 'Max HP '],
    ['最大MP', 'Max MP '],
    ['攻撃力', 'ATK '],
    ['防御力', 'DEF '],
    ['魔法力', 'MAT '],
    ['魔法防御', 'MDF '],
    ['敏捷性', 'AGI '],
    ['経験値', 'EXP '],
    ['消費MP', 'MP Cost '],
    ['被ダメージ', 'DMG Taken '],
    ['特大ダメージ', 'Massive DMG'],
    ['大ダメージ', 'Heavy DMG'],
    ['中ダメージ', 'Med DMG'],
    ['小ダメージ', 'Light DMG'],
    ['物理系', 'Physical '],
    ['魔術系', 'Magic '],
    ['回避率', 'EVA '],
    ['必殺率', 'CRIT '],
    ['上昇させる', ' Up'],
    ['上昇', ' Up'],
    ['低下させる', ' Down'],
    ['低下', ' Down'],
    ['治療する', ' Cure'],
    ['治療', ' Cure'],
    ['回復させる', ' Heal'],
    ['全回復', 'Full Heal'],
    ['回復する', ' Heal'],
    ['回復', ' Heal'],
    ['蘇生', 'Revive '],
    ['戦闘不能', 'KO '],
    ['封印', 'Seal '],
    ['火球', 'Fireball '],
    ['攻撃', 'ATK '],
    ['防御', 'DEF '],
    ['運', 'Luck '],
    ['普段着', 'Casual Wear'],
    ['衣装', 'Costume'],
    ['カメラ', 'Camera'],
    ['マイク', 'Mic'],
    ['照明', 'Light'],
    ['広告', 'Ad'],
    ['大鎌', 'Scythe '],
    ['大杖', 'Staff '],
    ['軽鎧', 'Light Armor'],
    ['重鎧', 'Heavy Armor'],
    ['兜', 'Helm'],
    ['帽子', 'Hat'],
    ['お守り', 'Charm'],
    ['ラーメン', 'Ramen'],
    ['ソフトクリーム', 'Soft Serve'],
    ['ハンバーガー', 'Burger'],
    ['ポテト', 'Fries'],
    ['ブタの貯金箱', 'Piggy Bank'],
    ['貯金箱', 'Piggy Bank'],
    ['花瓶', 'Vase'],
    ['写真額', 'Photo Frame'],
    ['フィギュア', 'Figure'],
    ['貞操帯', 'Chastity Belt'],
    ['同人誌', 'Doujinshi'],
    ['薬', 'Medicine'],
    ['鍵', 'Key'],
    ['剣', 'Sword'],
    ['盾', 'Shield'],
    ['鎧', 'Armor'],
    ['指輪', 'Ring'],
    ['書', 'Book'],
    ['胸回数', 'Breast Count'],
    ['口淫回数', 'Oral Count'],
    ['秘肛回数', 'Anal Count'],
    ['膣交回数', 'Vaginal Count'],
    ['自慰回数', 'Masturbation Count'],
    ['絶頂回数', 'Climax Count'],
    ['経験人数', 'Partners'],
    ['クリア階層', 'Cleared Floor'],
    ['サブクエスト', 'Subquest '],
    ['進行変数', 'Progress'],
    ['レベル', 'Level'],
    ['乱数', 'RNG'],
    ['登場', ' Appeared'],
    ['討伐済み', ' Defeated'],
    ['クリア済', ' Cleared'],
    ['経験済み', ' Experienced'],
    ['移動禁止', 'No Move'],
    ['転移結晶', 'Teleport Crystal'],
    ['アルバイト', 'Part-time Job'],
    ['魔法少女', 'Magical Girl'],
    ['勝利した', ' Victory'],
    ['ラウンド', ' Round '],
    ['歓楽街', 'Entertainment District'],
    ['室内', 'Indoors'],
    ['昼夜', 'Day/Night'],
    ['回想', 'Recollection'],
    ['パソコン', 'PC'],
    ['物理攻撃', 'Phys ATK '],
    ['魔法攻撃', 'Mag ATK '],
    ['物理防御', 'Phys DEF '],
    ['魔法防御', 'Mag DEF '],
    ['命中率', 'HIT '],
    ['会心', 'CRIT '],
    ['行動回数', 'Actions '],
    ['先制', 'Preemptive '],
    ['逃走', 'Escape '],
    ['無効', 'Immune '],
    ['耐性', 'Resist '],
    ['弱点', 'Weak '],
    ['吸収', 'Drain '],
    ['反射', 'Reflect '],
    ['再生', 'Regen '],
    ['消費', 'Cost '],
    ['威力', 'Power '],
    ['継続', 'Duration '],
    ['ターン', 'Turn '],
    ['状態異常', 'Ailment '],
    ['石化', 'Petrify '],
    ['呪い', 'Curse '],
    ['火傷', 'Burn '],
    ['凍傷', 'Freeze '],
    ['感電', 'Shock '],
    ['出血', 'Bleed '],
    ['恐怖', 'Fear '],
    ['魅了', 'Charm '],
    ['暴走', 'Berserk '],
    ['スタン', 'Stun '],
    ['万能薬', 'Panacea'],
    ['解毒薬', 'Antidote'],
    ['聖水', 'Holy Water'],
    ['たいまつ', 'Torch'],
    ['テント', 'Tent'],
    ['魔石', 'Magic Stone'],
    ['宝珠', 'Orb'],
    ['結晶', 'Crystal'],
    ['素材', 'Material'],
    ['料理', 'Food'],
    ['食材', 'Ingredient'],
    ['大剣', 'Greatsword'],
    ['短剣', 'Dagger'],
    ['刀', 'Katana'],
    ['槍', 'Spear'],
    ['斧', 'Axe'],
    ['弓', 'Bow'],
    ['銃', 'Gun'],
    ['鞭', 'Whip'],
    ['拳', 'Fist'],
    ['爪', 'Claw'],
    ['首飾り', 'Necklace'],
    ['腕輪', 'Bracelet'],
    ['耳飾り', 'Earring'],
    ['外套', 'Cloak'],
    ['マント', 'Cape'],
    ['ローブ', 'Robe'],
    ['ブーツ', 'Boots'],
    ['靴', 'Shoes'],
    ['手袋', 'Gloves'],
    ['小手', 'Gauntlet'],
    ['下着', 'Underwear'],
    ['体力', 'Stamina '],
    ['気力', 'Energy '],
    ['理性', 'Sanity '],
    ['発情', 'Estrous '],
    ['感度', 'Sensitivity '],
    ['露出', 'Exposure '],
    ['奉仕', 'Service '],
    ['被虐', 'Masochism '],
    ['嗜虐', 'Sadism '],
    ['処女', 'Virgin '],
    ['信仰', 'Faith '],
    ['知名度', 'Fame '],
    ['人気', 'Popularity '],
    ['評判', 'Reputation '],
    ['クエスト', 'Quest '],
    ['依頼', 'Request '],
    ['討伐', 'Subjugation '],
    ['探索', 'Explore '],
    ['採取', 'Gather '],
    ['調合', 'Alchemy '],
    ['鍛冶', 'Smithing '],
    ['合成', 'Synthesis '],
    ['称号', 'Title '],
    ['実績', 'Achievement '],
    ['図鑑', 'Encyclopedia '],
    ['難易度', 'Difficulty '],
    ['周回', 'New Game+ '],
    ['引き継ぎ', 'Carryover '],
    ['宿屋', 'Inn'],
    ['酒場', 'Tavern'],
    ['教会', 'Church'],
    ['ギルド', 'Guild'],
    ['迷宮', 'Labyrinth'],
    ['ダンジョン', 'Dungeon'],
    ['洞窟', 'Cave'],
    ['遺跡', 'Ruins'],
    ['森', 'Forest'],
    ['城', 'Castle'],
    ['塔', 'Tower'],
    ['地下', 'Underground'],
    ['ボス', 'Boss'],
    ['宝箱', 'Chest'],
    ['罠', 'Trap'],
    ['通行証', 'Pass'],
    ['許可証', 'Permit'],
    ['地図', 'Map'],
    ['全体', 'All '],
    ['単体', 'Single '],
    ['味方', 'Ally '],
    ['敵', 'Enemy '],
    ['物理', 'Physical '],
    ['魔法', 'Magic '],
    ['必中', 'Certain Hit '],
    ['炎', 'Fire '],
    ['氷', 'Ice '],
    ['雷', 'Thunder '],
    ['毒', 'Poison '],
    ['麻痺', 'Paralysis '],
    ['睡眠', 'Sleep '],
    ['混乱', 'Confusion '],
    ['暗闇', 'Blind '],
    ['沈黙', 'Silence ']
  ];

  function decodeJpSnippet(str) {
    const raw = String(str || '').trim();
    if (!raw) return '';
    if (gameData.aiTrans) {
      const direct = gameData.aiTrans[raw] || gameData.aiTrans[cleanRpgText(raw)];
      if (direct) return direct;
    }
    let out = normalizeFullWidth(cleanRpgText(raw));
    for (let i = 0; i < JP_GLOSS_MAP.length; i++) {
      const pair = JP_GLOSS_MAP[i];
      if (out.includes(pair[0])) out = out.split(pair[0]).join(pair[1]);
    }
    out = out.replace(/(\\d+)回/g, '$1x').replace(/(\\d+)点/g, '$1').replace(/[「」『』\\[\\]・！？]/g, ' ').replace(/\\s+/g, ' ').trim();
    return out;
  }

  function decodeEntitySummary(entry, cat) {
    if (!entry || typeof entry !== 'object') {
      return { badgeParts: [], badgeText: '', cleanDesc: '', enNameHint: '', searchBlob: '', maxItem: null, isDummy: false };
    }
    const name = String(entry.name || '');
    const rawDesc = String(entry.description || '');
    const rawNote = String(entry.note || '');
    const cleanDesc = cleanRpgText(rawDesc);
    const maxItem = parseMaxItemTag(rawNote);
    const isHiddenGlossary = cat === 'items' && (entry.itypeId === 3 || entry.itypeId === 4 || /<SGカテゴリ/i.test(rawNote));
    const isDummy = isEventDummyItem(entry);
    const badgeParts = [];

    if (isHiddenGlossary) badgeParts.push('⚠ Hidden/Glossary (Skip)');
    else if (isDummy) badgeParts.push('⚠ Event Dummy');
    if (cat === 'items' && isKeyOrEventItem(entry)) badgeParts.push('Key/Event Item');
    if (maxItem) badgeParts.push('Max:' + maxItem);

    const spMatch = rawNote.match(/<STS\\s+Get\\s+Sp\\s*:\\s*(\\d+)>/i);
    if (spMatch) badgeParts.push('SP +' + spMatch[1]);
    if (/<STS\\s+Reset\\s+Tree/i.test(rawNote)) badgeParts.push('Reset Skill Tree');
    const grantSkMatch = rawNote.match(/<skill_id\\s*:\\s*(\\d+)>/i);
    if (grantSkMatch) badgeParts.push('Grant Skill #' + grantSkMatch[1]);
    const passiveMatch = rawNote.match(/<Passive\\s+State\\s*:\\s*(\\d+)>/i);
    if (passiveMatch) badgeParts.push('Passive State #' + passiveMatch[1]);
    const cdMatch = rawNote.match(/<Cooldown\\s*:\\s*(\\d+)>/i);
    if (cdMatch) badgeParts.push('CD:' + cdMatch[1] + 'T');
    if (/<(?:Cannot\\s+Sell|禁止売却)>/i.test(rawNote)) badgeParts.push('No Sell');

    if ((cat === 'items' || cat === 'skills') && entry.scope > 0) {
      const scopeMap = { 1: '1 Enemy', 2: 'All Enemies', 3: 'Rnd Enemies', 4: 'Rnd Enemies', 5: 'Rnd Enemies', 6: 'Rnd Enemies', 7: '1 Ally', 8: 'All Allies', 9: 'Revive', 10: 'Revive', 11: 'Self' };
      if (scopeMap[entry.scope]) badgeParts.push(scopeMap[entry.scope]);
    }

    if (Array.isArray(entry.params) && !Array.isArray(entry.params[0])) {
      const pNames = ['MHP', 'MMP', 'ATK', 'DEF', 'MAT', 'MDF', 'AGI', 'LUK'];
      const pTags = [];
      for (let i = 0; i < 8; i++) {
        const val = Number(entry.params[i]) || 0;
        if (val !== 0) pTags.push(pNames[i] + (val > 0 ? '+' + val : val));
      }
      if (pTags.length > 0) badgeParts.push(pTags.slice(0, 3).join(' '));
    }

    if (Array.isArray(entry.traits)) {
      const pNames = ['MHP', 'MMP', 'ATK', 'DEF', 'MAT', 'MDF', 'AGI', 'LUK'];
      const exNames = ['HIT', 'EVA', 'CRIT', 'CRIT-EVA', 'M-EVA', 'M-REFL', 'CNT', 'HP-REGEN', 'MP-REGEN', 'TP-REGEN'];
      const spNames = { 0: 'Aggro ', 1: 'Guard ', 2: 'Recovery ', 3: 'Pharmacology ', 4: 'MP Cost ', 5: 'TP Charge ', 6: 'Phys DMG ', 7: 'Mag DMG ', 8: 'Floor DMG ', 9: 'EXP x' };
      const partyNames = ['Half Encounter', 'No Encounter', 'No Surprise', 'Preemptive Up', 'Gold x2', 'Drop x2'];
      const specialFlags = ['Auto Battle', 'Guard', 'Substitute', 'Preserve TP'];
      entry.traits.forEach(t => {
        if (!t || typeof t !== 'object') return;
        if (t.code === 11 && t.value !== 1 && t.dataId) badgeParts.push(getElementLabel(t.dataId) + ' x' + Math.round(t.value * 100) + '%');
        else if (t.code === 13 && t.value !== 1 && t.dataId) badgeParts.push('Resist ' + getStateLabel(t.dataId) + ' ' + Math.round(t.value * 100) + '%');
        else if (t.code === 14 && t.dataId) badgeParts.push('Immune ' + getStateLabel(t.dataId));
        else if (t.code === 21 && t.value !== 1 && pNames[t.dataId]) badgeParts.push(pNames[t.dataId] + ' x' + Math.round(t.value * 100) + '%');
        else if (t.code === 22 && t.value !== 0 && exNames[t.dataId]) {
          const pct = Math.round(t.value * 100);
          badgeParts.push(exNames[t.dataId] + ' ' + (pct > 0 ? '+' + pct : pct) + '%');
        } else if (t.code === 23 && t.value !== 1 && spNames[t.dataId]) {
          badgeParts.push(spNames[t.dataId] + Math.round(t.value * 100) + '%');
        } else if (t.code === 31 && t.dataId) badgeParts.push('Atk Elem: ' + getElementLabel(t.dataId));
        else if (t.code === 32 && t.dataId) badgeParts.push('Atk ' + getStateLabel(t.dataId) + (t.value ? ' ' + Math.round(t.value * 100) + '%' : ''));
        else if (t.code === 34 && t.value > 0) badgeParts.push('Hits +' + t.value);
        else if (t.code === 43 && t.dataId) {
          const skName = (gameData.skills && gameData.skills[t.dataId]) ? \`\${gameData.skills[t.dataId]} (#\${t.dataId})\` : \`Skill #\${t.dataId}\`;
          badgeParts.push('Grant ' + skName);
        }
        else if (t.code === 53 && t.dataId !== undefined && t.dataId !== null) badgeParts.push('Lock ' + getEquipTypeLabel(t.dataId));
        else if (t.code === 54 && t.dataId !== undefined && t.dataId !== null) badgeParts.push('Seal ' + getEquipTypeLabel(t.dataId));
        else if (t.code === 55 && t.dataId === 1) badgeParts.push('Dual Wield');
        else if (t.code === 61 && t.value > 0) badgeParts.push('Extra Turn +' + Math.round(t.value * 100) + '%');
        else if (t.code === 62 && specialFlags[t.dataId]) badgeParts.push(specialFlags[t.dataId]);
        else if (t.code === 64 && partyNames[t.dataId]) badgeParts.push(partyNames[t.dataId]);
      });
    }

    if (Array.isArray(entry.effects)) {
      entry.effects.forEach(e => {
        if (!e || typeof e !== 'object') return;
        if (e.code === 11) {
          const pct = Math.round((e.value1 || 0) * 100);
          const flat = e.value2 || 0;
          if (pct || flat) badgeParts.push(\`HP +\${pct ? pct + '%' : ''}\${pct && flat ? '+' : ''}\${flat || ''}\`);
        } else if (e.code === 12) {
          const pct = Math.round((e.value1 || 0) * 100);
          const flat = e.value2 || 0;
          if (pct || flat) badgeParts.push(\`MP +\${pct ? pct + '%' : ''}\${pct && flat ? '+' : ''}\${flat || ''}\`);
        } else if (e.code === 13 && e.value1) {
          badgeParts.push('TP +' + e.value1);
        } else if (e.code === 21 && e.dataId) {
          badgeParts.push('Add ' + getStateLabel(e.dataId));
        } else if (e.code === 22 && e.dataId) {
          badgeParts.push('Cure ' + getStateLabel(e.dataId));
        } else if (e.code === 42 && e.value1) {
          const pNames = ['MHP', 'MMP', 'ATK', 'DEF', 'MAT', 'MDF', 'AGI', 'LUK'];
          badgeParts.push('Grow ' + (pNames[e.dataId] || 'Stat') + ' +' + e.value1);
        } else if (e.code === 43 && e.dataId) {
          badgeParts.push('Learn Skill #' + e.dataId);
        } else if (e.code === 44 && e.dataId) {
          badgeParts.push('Event #' + e.dataId);
        }
      });
    }

    if (cat === 'skills') {
      if (entry.mpCost) badgeParts.push('MP:' + entry.mpCost);
      if (entry.tpCost) badgeParts.push('TP:' + entry.tpCost);
      if (entry.damage && entry.damage.type > 0 && entry.damage.formula && entry.damage.formula !== '0') {
        badgeParts.push('DMG: ' + String(entry.damage.formula).slice(0, 24));
      }
    }

    const aiName = (gameData.aiTrans && (gameData.aiTrans[name] || gameData.aiTrans[cleanRpgText(name)])) || '';
    const aiDesc = (gameData.aiTrans && (gameData.aiTrans[rawDesc] || gameData.aiTrans[cleanDesc])) || '';
    if (aiName && !badgeParts.includes(aiName)) badgeParts.push(aiName);
    if (aiDesc && !badgeParts.includes(aiDesc)) badgeParts.push(aiDesc);

    const hasJpName = /[\\u3040-\\u30ff\\u3400-\\u9fff]/.test(name);
    const enNameHint = hasJpName ? decodeJpSnippet(name) : '';
    const hasAsciiWord = (s) => /[A-Za-z]/.test(s);
    if (!aiName && enNameHint && hasAsciiWord(enNameHint) && !isDummy) {
      const asciiOnly = enNameHint.replace(/[^\\x20-\\x7E]/g, ' ').replace(/\\s+/g, ' ').trim();
      if (asciiOnly && !badgeParts.includes(asciiOnly)) badgeParts.push(asciiOnly);
    }

    if (!aiDesc && rawDesc && !isDummy) {
      const segments = rawDesc.split(/<br\\s*\\/?>|\\r?\\n/i).map(s => s.trim()).filter(Boolean);
      const effectSeg = segments.length > 1 ? segments[segments.length - 1] : segments[0];
      if (effectSeg) {
        const glossed = decodeJpSnippet(effectSeg);
        let asciiEffect = glossed.replace(/[^\\x20-\\x7E]/g, ' ').replace(/\\s+/g, ' ').trim();
        if (badgeParts.some(b => b === 'Self' || b === '1 Ally' || b === 'All Allies')) {
          asciiEffect = asciiEffect.replace(/^Self\\s+/i, '').trim();
        }
        if (asciiEffect && /[A-Za-z]/.test(asciiEffect) && !badgeParts.includes(asciiEffect)) {
          badgeParts.push(asciiEffect);
        }
      }
    }

    const badgeText = badgeParts.join(' · ');
    const searchBlob = [entry.id, name, cleanDesc, enNameHint, badgeText, aiName, aiDesc].join(' ').toLowerCase();

    return { badgeParts, badgeText, cleanDesc, enNameHint, searchBlob, maxItem, isDummy };
  }

  function syncGameDataFromArray(cat, jsonArr) {
    if (!gameData[cat] || !Array.isArray(jsonArr)) return;
    gameData[cat] = {};
    if (cat === 'items') gameData.itemTypes = {};
    if (gameData.meta && gameData.meta[cat]) gameData.meta[cat] = {};
    if (gameData.rawArrays && cat in gameData.rawArrays) gameData.rawArrays[cat] = jsonArr;
    const target = gameData[cat];
    const metaTarget = gameData.meta && gameData.meta[cat] ? gameData.meta[cat] : null;
    jsonArr.forEach(x => {
      if (x && x.id && x.name && isSafeKey(x.id)) {
        target[x.id] = x.name;
        if (cat === 'items') gameData.itemTypes[x.id] = isKeyOrEventItem(x) ? 2 : (x.itypeId || 1);
        if (metaTarget) metaTarget[x.id] = decodeEntitySummary(x, cat);
      }
    });
  }

  async function runOfflineJpTranslationHelper() {
    const jpRe = /[\\u3040-\\u30ff\\u3400-\\u9fff]/;
    const candidates = new Set();

    ['items', 'weapons', 'armors', 'skills'].forEach(cat => {
      const store = dbStore[cat];
      const srcItems = (store && Array.isArray(store.items)) ? store.items : (gameData.rawArrays && gameData.rawArrays[cat]);
      if (Array.isArray(srcItems)) {
        srcItems.forEach(x => {
          if (!x || !x.id) return;
          if (x.name && jpRe.test(x.name)) candidates.add(String(x.name).trim());
          const cd = cleanRpgText(x.description || '');
          if (cd && jpRe.test(cd)) candidates.add(cd);
        });
      } else if (gameData[cat]) {
        Object.values(gameData[cat]).forEach(nm => { if (nm && jpRe.test(nm)) candidates.add(String(nm).trim()); });
      }
    });
    ['variables', 'switches'].forEach(cat => {
      Object.values(gameData[cat] || {}).forEach(nm => { if (nm && jpRe.test(nm)) candidates.add(String(nm).trim()); });
    });

    const refreshDecodedViews = () => {
      refreshLoadedGameDataMeta();
      if (currentFile && currentFile.parsedRoot) setupVisualEditor();
      if (currentAppMode === 'database') renderDbMasterList();
    };

    refreshDecodedViews();
    showToast(\`Decoded \${candidates.size} Japanese entries (offline glossary).\`, 'success');

    if (typeof window !== 'undefined' && window.Translator && typeof window.Translator.availability === 'function' && candidates.size > 0) {
      try {
        const avail = await Promise.race([
          window.Translator.availability({ sourceLanguage: 'ja', targetLanguage: 'en' }),
          new Promise(r => setTimeout(() => r('timeout'), 400))
        ]);
        if (avail === 'available' && typeof window.Translator.create === 'function') {
          const tr = await Promise.race([
            window.Translator.create({ sourceLanguage: 'ja', targetLanguage: 'en' }),
            new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 2000))
          ]);
          const list = Array.from(candidates).slice(0, 80);
          for (const text of list) {
            if (!gameData.aiTrans[text]) {
              gameData.aiTrans[text] = await tr.translate(text);
            }
          }
          refreshDecodedViews();
          showToast(\`Decoded \${candidates.size} Japanese text entries (Glossary + On-Device Browser AI).\`, 'success');
        }
      } catch (e) {}
    }
  }

  function renderBagCardMetaHtml(meta) {
    if (!meta || (!meta.badgeText && !meta.cleanDesc)) return '';
    const color = meta.isDummy ? 'var(--accent-amber)' : 'var(--accent-sage-bright)';
    const badge = meta.badgeText
      ? \`<div style="font-size:0.78rem; color:\${color}; font-family:var(--font-mono); font-weight:600; line-height:1.35;">\${escapeHtml(meta.badgeText)}</div>\`
      : '';
    const descPreview = meta.cleanDesc
      ? \`<div style="font-size:0.78rem; color:var(--text-secondary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="\${escapeHtml(meta.cleanDesc)}">\${escapeHtml(meta.cleanDesc)}</div>\`
      : '';
    return badge + descPreview;
  }

  function populateEntityPicker(selectEl, dictObj, typeMap = null, metaMap = null) {
    if (!selectEl) return;
    const ids = Object.keys(dictObj || {}).filter(id => !isDummyDbName(dictObj[id]));
    if (ids.length === 0) {
      selectEl.style.display = 'none';
      return;
    }
    selectEl.style.display = 'inline-block';
    selectEl.innerHTML = '<option value="">Select from DB...</option>' + ids.map(id => {
      const tag = (typeMap && typeMap[id] === 2) ? ' [Key]' : '';
      const meta = metaMap && metaMap[id] ? metaMap[id] : null;
      const hint = (meta && meta.badgeText) ? ' — ' + meta.badgeText.slice(0, 42) : '';
      return \`<option value="\${escapeHtml(id)}">#\${escapeHtml(id)} \${escapeHtml(dictObj[id])}\${tag}\${escapeHtml(hint)}</option>\`;
    }).join('');
  }

  function appendBagStringCard(container, bagObj, id, rawText, modLabelPrefix) {
    const label = String(rawText || '').trim() || \`Entry #\${id}\`;
    const card = document.createElement('div');
    card.className = 'item-card';
    card.innerHTML = \`
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span style="font-weight:600; font-size:0.86rem; color:var(--text-primary);" title="\${escapeHtml(label)}">\${escapeHtml(label)}</span>
        <span style="font-size:0.78rem; color:var(--text-secondary); font-family:var(--font-mono);">#\${escapeHtml(id)}</span>
      </div>
      <div style="display:flex; align-items:center; gap:4px;">
        <input type="text" class="stat-input" value="\${escapeHtml(rawText)}" aria-label="\${escapeHtml(label)}" style="padding:4px 8px;">
      </div>
    \`;
    const input = card.querySelector('input');
    input.onchange = () => {
      bagObj[id] = input.value;
      markSaveModified(modLabelPrefix + id);
    };
    container.appendChild(card);
  }

  function appendBagEntityCard(container, bagObj, id, count, name, meta, modLabelPrefix) {
    const maxCap = (meta && meta.maxItem) ? meta.maxItem : 99;
    const numCount = Number(count);
    const safeCount = Number.isFinite(numCount) ? numCount : 0;
    const card = document.createElement('div');
    card.className = 'item-card';
    card.innerHTML = \`
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span style="font-weight:600; font-size:0.86rem; color:var(--text-primary);" title="\${escapeHtml(name)}">\${escapeHtml(name)}</span>
        <span style="font-size:0.78rem; color:var(--text-secondary); font-family:var(--font-mono);">#\${escapeHtml(id)}</span>
      </div>
      \${renderBagCardMetaHtml(meta)}
      <div style="display:flex; align-items:center; gap:4px;">
        <button class="btn btn-secondary btn-sm btn-sub" type="button">-</button>
        <input type="number" class="stat-input" value="\${escapeHtml(safeCount)}" style="text-align:center; padding:4px;">
        <button class="btn btn-secondary btn-sm btn-add" type="button">+</button>
        <button class="btn btn-secondary btn-sm btn-99" type="button">\${maxCap}</button>
      </div>
    \`;
    const input = card.querySelector('input');
    const commit = (v) => {
      const clamped = Math.max(0, v);
      bagObj[id] = clamped;
      input.value = clamped;
      markSaveModified(modLabelPrefix + id);
    };
    input.onchange = () => commit(parseInt(input.value, 10) || 0);
    card.querySelector('.btn-sub').onclick = () => commit(Math.max(0, (parseInt(input.value, 10) || 0) - 1));
    card.querySelector('.btn-add').onclick = () => commit((parseInt(input.value, 10) || 0) + 1);
    card.querySelector('.btn-99').onclick = () => commit(maxCap);
    container.appendChild(card);
  }

  function renderBagTab(partyObj, cfg) {
    const container = document.getElementById(cfg.containerId);
    container.innerHTML = '';
    if (!partyObj) {
      document.getElementById(cfg.badgeId).textContent = '0';
      return;
    }
    const bagObj = getPartyBag(partyObj, cfg.bagKey);
    const ids = Object.keys(bagObj).filter(k => !k.startsWith('@'));
    document.getElementById(cfg.badgeId).textContent = ids.length;

    const dict = gameData[cfg.bagKey] || {};
    const metaMap = gameData.meta ? gameData.meta[cfg.bagKey] : null;
    const picker = document.getElementById(cfg.pickerId);
    populateEntityPicker(picker, dict, cfg.isItem ? gameData.itemTypes : null, metaMap);

    const isNumericBagVal = (v) => typeof v === 'number' || (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)));

    const btnSet99 = document.getElementById(cfg.btnSet99Id);
    if (btnSet99) {
      btnSet99.onclick = () => {
        const targetBag = ids.length > 0 ? ensurePartyBag(partyObj, cfg.bagKey) : bagObj;
        let count = 0;
        ids.forEach(id => {
          const curVal = targetBag[id];
          if (!isNumericBagVal(curVal)) return;
          const meta = metaMap ? metaMap[id] : null;
          if (cfg.isItem && gameData.itemTypes && gameData.itemTypes[id] === 2) return;
          if (cfg.isItem && meta && meta.isDummy) return;
          if (Number(curVal) > 0) {
            targetBag[id] = (meta && meta.maxItem) ? meta.maxItem : 99;
            count++;
          }
        });
        renderBagTab(partyObj, cfg);
        markSaveModified(cfg.labelPlural + ' 99');
        showToast('Set ' + count + ' owned ' + cfg.labelLower + ' to ' + (cfg.isItem ? 'max safe amount.' : '99.'), 'success');
      };
    }

    const btnUnlock = document.getElementById(cfg.btnUnlockId);
    if (btnUnlock) {
      btnUnlock.onclick = () => {
        const targetBag = ensurePartyBag(partyObj, cfg.bagKey);
        if (Array.isArray(targetBag)) {
          showToast('Cannot unlock numeric IDs on an array-based ' + cfg.labelLower + ' list.', 'warn');
          return;
        }
        const dbIds = Object.keys(dict);
        if (dbIds.length === 0) {
          showToast('Drop ' + cfg.fileLabel + ' first to unlock all database ' + cfg.labelLower + '.', 'warn');
          return;
        }
        let added = 0;
        let skippedKey = 0;
        let skippedDummy = 0;
        dbIds.forEach(id => {
          const meta = metaMap ? metaMap[id] : null;
          if (isDummyDbName(dict[id]) || (cfg.isItem && meta && meta.isDummy)) {
            skippedDummy++;
            return;
          }
          if (cfg.isItem && gameData.itemTypes && gameData.itemTypes[id] === 2) {
            skippedKey++;
            return;
          }
          targetBag[id] = (meta && meta.maxItem) ? meta.maxItem : 99;
          added++;
        });
        renderBagTab(partyObj, cfg);
        markSaveModified('Unlock ' + cfg.labelPlural);
        const msg = cfg.isItem
          ? \`Unlocked \${added} regular items (skipped \${skippedKey} Key Items, \${skippedDummy} Dummies).\`
          : \`Unlocked \${added} \${cfg.labelLower} (x99).\`;
        showToast(msg, 'success');
      };
    }

    document.getElementById(cfg.btnAddId).onclick = () => {
      const targetBag = ensurePartyBag(partyObj, cfg.bagKey);
      if (Array.isArray(targetBag)) {
        showToast('Numeric ID add is not supported on array-based ' + cfg.labelLower + ' lists (edit entries directly below).', 'warn');
        return;
      }
      const idInput = document.getElementById(cfg.addInputId);
      const qtyInput = cfg.addQtyId ? document.getElementById(cfg.addQtyId) : null;
      const picked = picker && picker.value ? picker.value : null;
      const rawId = picked || (idInput ? idInput.value : '');
      const id = parseInt(rawId, 10);
      if (!id || id <= 0) {
        showToast('Select an entry or enter a valid ID first.', 'warn');
        return;
      }
      const val = qtyInput ? Math.max(1, parseInt(qtyInput.value, 10) || 99) : ((targetBag[id] || 0) + 1);
      targetBag[id] = val;
      if (picker) picker.value = '';
      if (idInput) idInput.value = '';
      renderBagTab(partyObj, cfg);
      markSaveModified('Add ' + cfg.labelSingular + ' #' + id);
      showToast('Added ' + cfg.labelSingular + ' #' + id + (qtyInput ? ' (x' + val + ').' : '.'), 'success');
    };

    const q = (document.getElementById(cfg.searchId).value || '').trim().toLowerCase();
    const ownedEl = document.getElementById(cfg.ownedOnlyId);
    const ownedOnly = ownedEl ? ownedEl.checked : false;

    let renderedBagCount = 0;
    ids.forEach(id => {
      const count = bagObj[id];
      if (!isNumericBagVal(count)) {
        if (typeof count === 'string') {
          const displayName = count.trim() || \`\${cfg.labelSingular} #\${id}\`;
          if (q && !id.includes(q) && !displayName.toLowerCase().includes(q)) return;
          renderedBagCount++;
          appendBagStringCard(container, bagObj, id, count, cfg.labelSingular + ' #');
        }
        return;
      }
      const numCount = Number(count);
      if (ownedOnly && numCount <= 0) return;
      const name = dict[id] || \`\${cfg.labelSingular} #\${id}\`;
      const meta = metaMap ? metaMap[id] : null;
      if (q && !id.includes(q) && !name.toLowerCase().includes(q) && !(meta && meta.searchBlob.includes(q))) return;
      renderedBagCount++;
      appendBagEntityCard(container, bagObj, id, numCount, name, meta, cfg.labelSingular + ' #');
    });
    if (renderedBagCount === 0) {
      const emptyEl = document.createElement('div');
      emptyEl.className = 'empty-state';
      emptyEl.textContent = ids.length === 0
        ? \`No \${cfg.labelLower} in this save.\`
        : \`No matching \${cfg.labelLower}. Try clearing filters or unchecking 'Owned only'.\`;
      container.appendChild(emptyEl);
    }
  }

  function renderInventoryTab(partyObj) {
    renderBagTab(partyObj, {
      bagKey: 'items', containerId: 'inventory-cards-container', badgeId: 'badge-item-count',
      pickerId: 'inventory-picker-select', searchId: 'inventory-search', ownedOnlyId: 'inventory-owned-only',
      btnSet99Id: 'btn-items-set-all-99', btnUnlockId: 'btn-items-unlock-safe', btnAddId: 'btn-add-item-dialog',
      addInputId: 'inventory-add-id', addQtyId: 'inventory-add-qty',
      labelSingular: 'Item', labelPlural: 'Items', labelLower: 'items', fileLabel: 'Items.json', isItem: true
    });
  }

  function renderWeaponsTab(partyObj) {
    renderBagTab(partyObj, {
      bagKey: 'weapons', containerId: 'weapons-cards-container', badgeId: 'badge-weapon-count',
      pickerId: 'weapons-picker-select', searchId: 'weapons-search', ownedOnlyId: 'weapons-owned-only',
      btnSet99Id: 'btn-weapons-set-all-99', btnUnlockId: 'btn-weapons-unlock-all', btnAddId: 'btn-add-weapon-dialog',
      addInputId: 'weapons-add-id', addQtyId: null,
      labelSingular: 'Weapon', labelPlural: 'Weapons', labelLower: 'weapons', fileLabel: 'Weapons.json', isItem: false
    });
  }

  function renderArmorsTab(partyObj) {
    renderBagTab(partyObj, {
      bagKey: 'armors', containerId: 'armors-cards-container', badgeId: 'badge-armor-count',
      pickerId: 'armors-picker-select', searchId: 'armors-search', ownedOnlyId: 'armors-owned-only',
      btnSet99Id: 'btn-armors-set-all-99', btnUnlockId: 'btn-armors-unlock-all', btnAddId: 'btn-add-armor-dialog',
      addInputId: 'armors-add-id', addQtyId: null,
      labelSingular: 'Armor', labelPlural: 'Armors', labelLower: 'armors', fileLabel: 'Armors.json', isItem: false
    });
  }

  let varsRenderLimit = 250;
  let switchesRenderLimit = 250;

  function renderVariablesTab(varsObj) {
    const container = document.getElementById('variables-cards-container');
    container.innerHTML = '';
    if (!varsObj) {
      document.getElementById('badge-var-count').textContent = '0';
      return;
    }
    const varsArr = getJsonExArray(varsObj['@data'] || varsObj._data || varsObj);
    const nonZeroOnly = document.getElementById('vars-nonzero-only').checked;
    const q = document.getElementById('variables-search').value.trim().toLowerCase().replace(/^#/, '');
    const diffBanner = document.getElementById('vars-diff-banner');

    let count = 0;
    let rendered = 0;
    const maxNamedVar = Object.keys(gameData.variables || {}).reduce((m, k) => Math.max(m, Number(k) || 0), 0);
    const maxLen = Math.max(varsArr.length, compareBaseline ? compareBaseline.vars.length : 0, maxNamedVar ? maxNamedVar + 1 : 0);
    for (let id = 1; id < maxLen; id++) {
      const val = varsArr[id];
      const baseVal = compareBaseline ? compareBaseline.vars[id] : undefined;
      if (compareBaseline) {
        if ((val ?? 0) === (baseVal ?? 0)) continue;
      } else {
        if (nonZeroOnly && (val === undefined || val === null || val === 0 || val === '0')) continue;
        if (!nonZeroOnly && (val === undefined || val === null) && !(gameData.variables && gameData.variables[id])) continue;
      }
      const vName = (gameData && gameData.variables && gameData.variables[id]) || \`Variable #\${id}\`;
      const enHint = /[\\u3040-\\u30ff\\u3400-\\u9fff]/.test(vName) ? decodeJpSnippet(vName) : '';
      const hasAsciiHint = enHint && /[A-Za-z]/.test(enHint);
      if (q && !String(id).includes(q) && !String(val ?? '').toLowerCase().includes(q) && !vName.toLowerCase().includes(q) && !(hasAsciiHint && enHint.toLowerCase().includes(q))) continue;
      count++;
      if (rendered >= varsRenderLimit) continue;
      rendered++;

      const diffSub = compareBaseline ? \` <span style="color:var(--accent-sand); font-size:0.78rem;">(Was: \${escapeHtml(String(baseVal ?? 0))})</span>\` : '';
      const hintSub = hasAsciiHint ? \`<div style="font-size:0.78rem; color:var(--accent-sage-bright);">\${escapeHtml(enHint)}</div>\` : '';
      const card = document.createElement('div');
      card.className = 'item-card';
      card.innerHTML = \`
        <div style="display:flex; justify-content:space-between;"><span style="color:var(--text-primary); font-weight:600;" title="\${escapeHtml(vName)}">\${escapeHtml(vName)}\${diffSub}</span><span style="font-size:0.78rem; color:var(--text-secondary); font-family:var(--font-mono);">#\${escapeHtml(id)}</span></div>
        \${hintSub}
        <input type="text" class="stat-input" value="\${escapeHtml(val ?? 0)}" style="padding:5px 8px;">
      \`;
      card.querySelector('input').onchange = (e) => {
        let n = e.target.value;
        if (/^-?\\d+$/.test(n)) n = parseInt(n, 10);
        else if (/^-?\\d+\\.\\d+$/.test(n)) n = parseFloat(n);
        varsArr[id] = n;
        markSaveModified('Var #' + id);
      };
      container.appendChild(card);
    }
    if (count > rendered) {
      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'btn btn-secondary btn-sm';
      moreBtn.style.gridColumn = '1 / -1';
      moreBtn.textContent = \`Show More Variables (\${rendered} / \${count})\`;
      moreBtn.onclick = () => {
        varsRenderLimit += 500;
        renderVariablesTab(varsObj);
      };
      container.appendChild(moreBtn);
    }
    if (diffBanner) {
      if (compareBaseline) {
        diffBanner.style.display = 'block';
        diffBanner.textContent = \`Comparing against \${compareBaseline.fileName}: Showing \${count} changed variable(s).\`;
      } else {
        diffBanner.style.display = 'none';
      }
    }
    document.getElementById('badge-var-count').textContent = count;
    if (count === 0) {
      const emptyEl = document.createElement('div');
      emptyEl.className = 'empty-state';
      emptyEl.textContent = varsArr.length <= 1
        ? 'No variables in this save.'
        : "No matching variables. Try clearing your search or unchecking 'Non-zero only'.";
      container.appendChild(emptyEl);
    }
  }

  function renderSwitchesTab(swObj) {
    const container = document.getElementById('switches-cards-container');
    container.innerHTML = '';
    if (!swObj) {
      document.getElementById('badge-switch-count').textContent = '0';
      return;
    }
    const swArr = getJsonExArray(swObj['@data'] || swObj._data || swObj);
    const qEl = document.getElementById('switches-search');
    const q = qEl ? qEl.value.trim().toLowerCase().replace(/^#/, '') : '';
    const fEl = document.getElementById('switches-filter');
    const filter = fEl ? fEl.value : 'all';

    let trueCount = 0;
    let matchCount = 0;
    let rendered = 0;
    const maxNamedSw = Object.keys(gameData.switches || {}).reduce((m, k) => Math.max(m, Number(k) || 0), 0);
    const maxLen = Math.max(swArr.length, compareBaseline ? compareBaseline.switches.length : 0, maxNamedSw ? maxNamedSw + 1 : 0);
    for (let id = 1; id < maxLen; id++) {
      const val = Boolean(swArr[id]);
      if (val) trueCount++;
      if (filter === 'on' && !val) continue;
      if (filter === 'off' && val) continue;
      if (filter === 'diff' && (!compareBaseline || Boolean(compareBaseline.switches[id]) === val)) continue;
      const name = (gameData && gameData.switches && gameData.switches[id]) || \`Switch #\${id}\`;
      const enHint = /[\\u3040-\\u30ff\\u3400-\\u9fff]/.test(name) ? decodeJpSnippet(name) : '';
      const hasAsciiHint = enHint && /[A-Za-z]/.test(enHint);
      if (q && !String(id).includes(q) && !name.toLowerCase().includes(q) && !(hasAsciiHint && enHint.toLowerCase().includes(q))) continue;
      matchCount++;
      if (rendered >= switchesRenderLimit) continue;
      rendered++;

      const hintSub = hasAsciiHint ? \`<div style="font-size:0.78rem; color:var(--accent-sage-bright);">\${escapeHtml(enHint)}</div>\` : '';
      const card = document.createElement('div');
      card.style.cssText = 'background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:10px 14px; display:flex; justify-content:space-between; align-items:center; gap:8px;';
      card.innerHTML = \`
        <div style="min-width:0;"><span style="font-size:0.78rem; color:var(--text-secondary); font-family:var(--font-mono); margin-right:6px;">#\${escapeHtml(id)}</span><span style="color:var(--text-primary); font-weight:500; font-size:0.84rem;" title="\${escapeHtml(name)}">\${escapeHtml(name)}</span>\${hintSub}</div>
        <label class="toggle-switch"><input type="checkbox" \${val?'checked':''}><span class="slider"></span></label>
      \`;
      card.querySelector('input').onchange = (e) => {
        swArr[id] = e.target.checked;
        markSaveModified('Switch #' + id);
      };
      container.appendChild(card);
    }
    if (matchCount > rendered) {
      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'btn btn-secondary btn-sm';
      moreBtn.style.gridColumn = '1 / -1';
      moreBtn.textContent = \`Show More Switches (\${rendered} / \${matchCount})\`;
      moreBtn.onclick = () => {
        switchesRenderLimit += 500;
        renderSwitchesTab(swObj);
      };
      container.appendChild(moreBtn);
    }
    document.getElementById('badge-switch-count').textContent = trueCount;
    if (matchCount === 0) {
      const emptyEl = document.createElement('div');
      emptyEl.className = 'empty-state';
      emptyEl.textContent = swArr.length <= 1
        ? 'No switches in this save.'
        : 'No matching switches for the current filter.';
      container.appendChild(emptyEl);
    }
  }

  function setByTokens(obj, tokens, val) {
    let cur = obj;
    for (let i = 0; i < tokens.length - 1; i++) {
      if (!cur) return;
      const k = tokens[i];
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') return;
      cur = cur[k];
    }
    if (cur && tokens.length > 0) {
      const lastKey = tokens[tokens.length - 1];
      if (lastKey === '__proto__' || lastKey === 'constructor' || lastKey === 'prototype') return;
      cur[lastKey] = val;
    }
  }

  function getByTokens(obj, tokens) {
    let cur = obj;
    for (let i = 0; i < tokens.length; i++) {
      if (cur === null || cur === undefined) return undefined;
      if (!isSafeKey(tokens[i])) return undefined;
      cur = cur[tokens[i]];
    }
    return cur;
  }

  let rawRenderLimit = 100;

  function renderRawTable() {
    const tbody = document.getElementById('raw-tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    const searchEl = document.getElementById('raw-search-input');
    const q = searchEl && searchEl.value ? searchEl.value.trim().toLowerCase() : '';

    let matched = 0;
    let shown = 0;
    flatEntries.forEach(entry => {
      if (currentFile.parsedRoot) {
        const liveVal = getByTokens(currentFile.parsedRoot, entry.pathTokens);
        if (liveVal !== undefined) entry.currentVal = liveVal;
      }
      if (q && !entry.path.toLowerCase().includes(q) && !String(entry.currentVal ?? '').toLowerCase().includes(q)) return;
      matched++;
      if (shown >= rawRenderLimit) return;
      shown++;

      const tr = document.createElement('tr');
      tr.style.borderBottom = '1px solid var(--border-subtle)';
      tr.innerHTML = \`
        <td style="padding:8px 14px; font-family:var(--font-mono); color:var(--accent-sand);">\${escapeHtml(entry.path)}</td>
        <td style="padding:8px 14px;"><span class="meta-pill">\${escapeHtml(entry.type)}</span></td>
        <td style="padding:8px 14px; color:var(--text-secondary); font-family:var(--font-mono);">\${escapeHtml(String(entry.origVal))}</td>
        <td style="padding:8px 14px;"><input type="text" class="stat-input raw-val-input" value="\${escapeHtml(entry.currentVal)}" style="padding:4px 8px;"></td>
        <td style="padding:8px 14px;"><button class="btn btn-secondary btn-sm raw-rev-btn" type="button">Reset</button></td>
      \`;
      const inp = tr.querySelector('.raw-val-input');
      const rev = tr.querySelector('.raw-rev-btn');
      inp.onchange = () => {
        let v = inp.value;
        if (entry.type === 'number') v = Number(v) || 0;
        else if (entry.type === 'boolean') v = (v === 'true' || v === '1');
        entry.currentVal = v;
        setByTokens(currentFile.parsedRoot, entry.pathTokens, v);
        setupVisualEditor();
        if (v === entry.origVal) {
          saveChanges.delete('Raw: ' + entry.path);
          updateSaveChangesBadge();
        } else {
          markSaveModified('Raw: ' + entry.path);
        }
      };
      rev.onclick = () => {
        entry.currentVal = entry.origVal;
        inp.value = entry.origVal ?? '';
        setByTokens(currentFile.parsedRoot, entry.pathTokens, entry.origVal);
        saveChanges.delete('Raw: ' + entry.path);
        updateSaveChangesBadge();
        setupVisualEditor();
      };
      tbody.appendChild(tr);
    });

    const showingLbl = document.getElementById('raw-showing-label');
    if (showingLbl) showingLbl.textContent = \`\${shown} / \${matched} entries\`;

    if (matched > shown) {
      const trMore = document.createElement('tr');
      trMore.innerHTML = \`<td colspan="5" style="padding:10px; text-align:center;"><button type="button" class="btn btn-secondary btn-sm" id="btn-raw-more">Show More (\${shown} / \${matched})</button></td>\`;
      const btnMore = trMore.querySelector('#btn-raw-more');
      if (btnMore) {
        btnMore.onclick = () => {
          rawRenderLimit += 200;
          renderRawTable();
        };
      }
      tbody.appendChild(trMore);
    }
  }
  const rawSearchInput = document.getElementById('raw-search-input');
  if (rawSearchInput) rawSearchInput.oninput = () => { rawRenderLimit = 100; renderRawTable(); };

  const MAX_FLAT_ENTRIES = 50000;
  function flattenObject(obj, prefix = '', tokens = [], visited = new WeakSet(), depth = 0, counter = { count: 0 }) {
    let result = [];
    if (!obj || typeof obj !== 'object' || depth > 64 || counter.count >= MAX_FLAT_ENTRIES) return result;
    if (visited.has(obj)) return result;
    visited.add(obj);
    for (const [key, val] of Object.entries(obj)) {
      if (counter.count >= MAX_FLAT_ENTRIES) break;
      if (!isSafeKey(key) || String(key).startsWith('__ruby_')) continue;
      const curTokens = [...tokens, key];
      const curPath = prefix ? (Array.isArray(obj) ? \`\${prefix}[\${key}]\` : \`\${prefix}.\${key}\`) : key;
      if (val !== null && typeof val === 'object' && !(val instanceof Uint8Array)) {
        result = result.concat(flattenObject(val, curPath, curTokens, visited, depth + 1, counter));
      } else {
        counter.count++;
        result.push({ path: curPath, pathTokens: curTokens, type: typeof val, origVal: val, currentVal: val, isModified: false });
      }
    }
    return result;
  }

  // Optional Game Data Files Loader (Tab 7)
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
                showToast(\`Skipped \${file.name}: Unsupported reference data file.\`, 'warn');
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
            showToast(\`Skipped \${file.name}: Unsupported reference data file.\`, 'warn');
            return;
          }
          setupVisualEditor();
          renderDataFilesStatus();
          updateDbRefStatus();
          showToast(\`Loaded names from \${file.name}\`, 'success');
        } catch(e) {
          showToast(\`Invalid JSON in \${file.name}\`, 'danger');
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
    if (v instanceof Uint8Array) return \`Uint8Array(\${v.length})\`;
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
      const parts = [\`\${diffs.length} change\${diffs.length === 1 ? '' : 's'}\`];
      if (validation.errors.length > 0) parts.push(\`\${validation.errors.length} error\${validation.errors.length === 1 ? '' : 's'}\`);
      if (validation.warnings.length > 0) parts.push(\`\${validation.warnings.length} warning\${validation.warnings.length === 1 ? '' : 's'}\`);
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
            validation.errors.map(e => \`<div>• \${escapeHtml(e)}</div>\`).join('') + '</div>';
        }
        if (validation.warnings.length > 0) {
          html += '<div class="diff-validation-box diff-validation-warnings"><strong>Warnings:</strong>' +
            validation.warnings.map(w => \`<div>• \${escapeHtml(w)}</div>\`).join('') + '</div>';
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
          tr.innerHTML = \`<td class="diff-path">\${escapeHtml(d.path)}</td>\` +
            \`<td><span class="diff-badge \${badgeCls}">\${escapeHtml(d.type)}</span></td>\` +
            \`<td class="diff-val diff-val-before" title="\${escapeHtml(formatDiffVal(d.before))}">\${escapeHtml(formatDiffVal(d.before))}</td>\` +
            \`<td class="diff-val diff-val-after" title="\${escapeHtml(formatDiffVal(d.after))}">\${escapeHtml(formatDiffVal(d.after))}</td>\`;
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
      message: \`Discard \${saveChanges.size} unsaved change(s) and reload the original file from memory?\`,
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
        const base = currentFile.name ? currentFile.name.replace(/\\.[^/.]+$/, '') : 'save';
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
      ? \`You have \${saveChanges.size} unsaved save change(s). Close and clear this file from browser memory?\`
      : \`Close \${currentFile.name || 'this save file'} and return to the dropzone?\`;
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
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.getAttribute('data-tab') === tabId));
    document.querySelectorAll('.section-panel').forEach(p => p.classList.toggle('active', p.id === tabId));
    if (tabId === 'tab-raw') renderRawTable();
  };
  document.querySelectorAll('.tab-btn').forEach(b => b.onclick = () => switchTab(b.getAttribute('data-tab')));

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
  if (
    typeof navigator !== 'undefined' &&
    navigator.serviceWorker &&
    typeof window !== 'undefined' &&
    window.location &&
    (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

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
