const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { spawn } = require('child_process');

const parsedPort = Number(process.env.PORT);
const PORT = Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort <= 65535 ? parsedPort : 3000;
const HOST = '127.0.0.1';
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

const BLOCKED_FILES = new Set([
  '/server.js',
  '/builder_promax.js',
  '/package.json',
  '/package-lock.json',
  '/run-server.bat',
  '/functions/_middleware.js'
]);

const ALLOWED_PUBLIC_FILES = new Set([
  '/index.html',
  '/privacy.html',
  '/terms.html',
  '/favicon.svg',
  '/manifest.webmanifest',
  '/sw.js'
]);

const ALLOWED_ASSET_FILES = new Set([
  '/assets/system.css',
  '/assets/layout/layout.css',
  '/assets/system.js'
]);

function isAllowedPublicPath(lowerPath) {
  return ALLOWED_PUBLIC_FILES.has(lowerPath) || ALLOWED_ASSET_FILES.has(lowerPath);
}

const COMPRESSIBLE_EXTS = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg', '.webmanifest', '.xml', '.txt']);

const WIN_RESERVED_DEVICE_RE = /(^|\/)(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i;

const ROOT_DIR = path.resolve(__dirname);

const server = http.createServer((req, res) => {
  const baseSecHeaders = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'X-Permitted-Cross-Domain-Policies': 'none',
    'Content-Security-Policy': "default-src 'none'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'none'; base-uri 'none';"
  };

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { ...baseSecHeaders, 'Content-Type': 'text/plain' });
    res.end('405 Method Not Allowed');
    return;
  }

  // Host header & Sec-Fetch-Site validation (blocks DNS rebinding & cross-site localhost probing)
  const hostHeader = String(req.headers.host || '').toLowerCase();
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(hostHeader)) {
    res.writeHead(403, { ...baseSecHeaders, 'Content-Type': 'text/plain' });
    res.end('403 Forbidden - Invalid Host');
    return;
  }
  const secFetchSite = String(req.headers['sec-fetch-site'] || '').toLowerCase();
  if (secFetchSite === 'cross-site') {
    res.writeHead(403, { ...baseSecHeaders, 'Content-Type': 'text/plain' });
    res.end('403 Forbidden - Cross-Site Request Blocked');
    return;
  }

  let pathname;
  try {
    if (!req.url || req.url.length > 2048 || !req.url.startsWith('/') || req.url.startsWith('//')) {
      throw new Error('Invalid request target');
    }
    const parsed = new URL(req.url, 'http://localhost');
    pathname = decodeURIComponent(parsed.pathname).replace(/\\/g, '/');
    if (pathname.includes('%') || pathname.includes('\0')) {
      throw new Error('Blocked double encoding or null byte');
    }
  } catch (e) {
    res.writeHead(400, { ...baseSecHeaders, 'Content-Type': 'text/plain' });
    res.end('400 Bad Request');
    return;
  }

  if (pathname === '/') pathname = '/index.html';

  const normalizedUrlPath = path.posix.normalize(pathname);
  const lowerPath = normalizedUrlPath.toLowerCase().replace(/[.\s]+$/, '');
  if (
    pathname.includes('/.') ||
    pathname.includes('..') ||
    /[.\s](\/|$)/.test(pathname) ||
    WIN_RESERVED_DEVICE_RE.test(normalizedUrlPath) ||
    lowerPath.includes('/.') ||
    BLOCKED_FILES.has(lowerPath) ||
    !isAllowedPublicPath(lowerPath)
  ) {
    res.writeHead(403, { ...baseSecHeaders, 'Content-Type': 'text/plain' });
    res.end('403 Forbidden');
    return;
  }

  const secHeaders = (lowerPath === '/index.html' || lowerPath === '/privacy.html' || lowerPath === '/terms.html')
    ? {
        ...baseSecHeaders,
        'Content-Security-Policy': "default-src 'self'; script-src 'self' 'sha256-Nf/ToRlTE5WHAcUup/HoO1NKmlo9aYGuTrhXerS4M3Y=' 'sha256-lfTRy/CZ9XFhtmS8BIQm7D35JjeAGkx5EW6DMVqnh+c=' 'sha256-8cNVQShsyRXz2w0W4op4kITfHmElCuBHkIaR/iR9y3c=' 'sha256-Naa6gW1Th8tqyPQty1q3dLXP6qcpTLkUzxKUHgz05GM=' 'sha256-Ryk+fOD7AfQBRfUDGTaO1LsF6wKHKLaacUTux0e2OXc=' 'sha256-LK8HW0EPIsf5O9rE9P7d8+LLsTLG2gS0de3cpe8lEQY=' 'sha256-f4U4BEXx3XvZxsH5YgL+sRCP34Fe78Az4jC+q+gOaXs=' 'sha256-33MBO9Wu15dUmILDwSUwcPleQiaDVBHEAF8td4OrL3g=' https://static.cloudflareinsights.com; worker-src 'self' blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; connect-src 'self' https://cloudflareinsights.com; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none';"
      }
    : (lowerPath === '/sw.js'
        ? {
            ...baseSecHeaders,
            'Content-Security-Policy': "default-src 'self'; connect-src 'self';",
            'Cache-Control': 'no-cache'
          }
        : baseSecHeaders);

  const safeRelPath = normalizedUrlPath.replace(/^(\.\.[\/\\])+/, '');
  const filePath = path.resolve(ROOT_DIR, '.' + safeRelPath);

  // Path traversal guard: must stay inside ROOT_DIR
  if (!filePath.startsWith(ROOT_DIR + path.sep) && filePath !== path.join(ROOT_DIR, 'index.html')) {
    res.writeHead(403, { ...secHeaders, 'Content-Type': 'text/plain' });
    res.end('403 Forbidden');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT' || err.code === 'EISDIR') {
        res.writeHead(404, { ...secHeaders, 'Content-Type': 'text/plain' });
        res.end('404 Not Found');
      } else {
        res.writeHead(500, { ...secHeaders, 'Content-Type': 'text/plain' });
        res.end('500 Internal Server Error');
      }
    } else {
      const acceptEncoding = String(req.headers['accept-encoding'] || '');
      const canGzip = req.method === 'GET' && content.length > 1024 && COMPRESSIBLE_EXTS.has(ext) && /\bgzip\b/i.test(acceptEncoding);
      if (canGzip) {
        const gzipped = zlib.gzipSync(content);
        res.writeHead(200, {
          ...secHeaders,
          'Content-Type': contentType,
          'Content-Encoding': 'gzip',
          'Vary': 'Accept-Encoding'
        });
        res.end(gzipped);
      } else {
        res.writeHead(200, { ...secHeaders, 'Content-Type': contentType });
        res.end(req.method === 'HEAD' ? undefined : content);
      }
    }
  });
});

if (require.main === module) {
  server.on('error', (err) => {
    if (err && err.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use. Stop the other process or run with another port, e.g. PORT=${PORT + 1} npm start`);
      process.exit(1);
    }
    console.error('Server error:', err.message || err);
    process.exit(1);
  });

  server.listen(PORT, HOST, () => {
    const url = `http://localhost:${PORT}/`;
    console.log(`SaveEdit Offline Server running at ${url} (bound to ${HOST})`);
    if (process.argv.includes('--open')) {
      const cmd = process.platform === 'win32' ? 'cmd' : (process.platform === 'darwin' ? 'open' : 'xdg-open');
      const args = process.platform === 'win32' ? ['/c', 'start', '', url] : [url];
      spawn(cmd, args, { detached: true, stdio: 'ignore' }).unref();
    }
  });
}

module.exports = server;
