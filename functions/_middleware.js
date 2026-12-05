const WIN_RESERVED_DEVICE_RE = /(^|\/)(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i;

export async function onRequest(context) {
  const method = context.request.method;
  if (method !== 'GET' && method !== 'HEAD') {
    return new Response('405 Method Not Allowed', {
      status: 405,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY'
      }
    });
  }

  const url = new URL(context.request.url);
  let path = url.pathname;
  try {
    path = decodeURIComponent(path);
    if (path.includes('%') || path.includes('\0')) {
      return new Response('400 Bad Request', { status: 400 });
    }
  } catch (e) {
    return new Response('400 Bad Request', { status: 400 });
  }
  const rawNormalized = path.replace(/\\/g, '/');
  path = rawNormalized.toLowerCase().replace(/[.\s]+$/, '');

  // Pattern ที่บอทสแกนช่องโหว่มักเรียกหา และไฟล์ภายในโปรเจกต์ที่ไม่ควรเปิดให้ดาวน์โหลด
  const blockedPatterns = [
    '.env',
    '.git',
    '.svn',
    '.hg',
    '.bzr',
    '.ds_store',
    '.php',
    '.bak',
    '.old',
    '.yml',
    '.yaml',
    '.lnk',
    '.bat',
    '.exe',
    'server.js',
    'builder_promax.js',
    'package.json',
    'package-lock.json',
    'wrangler',
    'run_pyramid',
    '/tests/',
    '/functions/',
    '/node_modules/',
    'phpinfo',
    'credentials',
    'gcp-sa',
    'auth.json',
    'wp-admin',
    'wp-login',
    'phpmyadmin'
  ];

  // ตรวจจับ hidden files/folders (เช่น /.svn, /.hg) หรือ path traversal ยกเว้น /.well-known
  const isHiddenFile = (path.includes('/.') && !path.startsWith('/.well-known')) || path.includes('..') || /[.\s](\/|$)/.test(rawNormalized);

  // ตรวจจับถ้า path มีคำต้องสงสัย ให้บล็อกทันที (403 Forbidden)
  const isBlockedDir = /(^|\/)(tests|functions|node_modules)(\/|$)/.test(path);
  const isSuspicious = isHiddenFile || isBlockedDir || WIN_RESERVED_DEVICE_RE.test(rawNormalized) || blockedPatterns.some((pattern) => path.includes(pattern));

  if (isSuspicious) {
    return new Response('403 Forbidden - Access Denied by WAF Middleware', {
      status: 403,
      statusText: 'Forbidden',
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Robots-Tag': 'noindex, nofollow',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'X-Permitted-Cross-Domain-Policies': 'none',
        'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none';"
      }
    });
  }

  const response = await context.next();
  const headers = new Headers(response.headers);
  const isHtmlDoc = path === '/' || path === '/index.html' || path.endsWith('.html');
  const isServiceWorker = path === '/sw.js';
  headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  headers.set('X-Permitted-Cross-Domain-Policies', 'none');
  if (isServiceWorker) {
    headers.set('Cache-Control', 'no-cache');
  }
  headers.set(
    'Content-Security-Policy',
    isHtmlDoc
      ? "default-src 'self'; script-src 'self' 'sha256-Nf/ToRlTE5WHAcUup/HoO1NKmlo9aYGuTrhXerS4M3Y=' 'sha256-lfTRy/CZ9XFhtmS8BIQm7D35JjeAGkx5EW6DMVqnh+c=' 'sha256-xQZAj9rVbrV+EE+JMPh07uSg8FVGGAYIKzb0h2NmJ94=' 'sha256-orISKlMLtOqEzBdadibyt9AH8etQS0vbug8y0xzCpWg=' 'sha256-gAc2EP8UESMn6qx4Mh7DCqshArIxYYQGG98Ytwe9KE8=' 'sha256-A9rbMDaIrB7yGBZGreMcU0ynm5LUIyg784nbSy5sbRk=' 'sha256-0LsHA6R2ZYOehvTq05byU1AEOy8SWFiiGvu0hE0hg5g=' 'sha256-ffphnYBX5mSJXVow1Yps5SDdv6g+VobW2rf6SiYSo6w=' 'sha256-vDYlr/PjAa+RKn3okVcf9OpvDlkZyq+Z0Yu+TmEtJ9s=' 'sha256-Q83CIrF50hOi5STkB6yFxe3aGrdABu0Ft6ysZkMpVks=' 'sha256-/VeFxIrRi8HAlJgdLwKuejnmuf2aAYsv0EQHYfh42qI=' 'sha256-7Cxq3GBwlZp1Ko52pNzHLDjVf4kuTX+YJhjYt196Dus=' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; connect-src 'self' https://cloudflareinsights.com; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none';"
      : (isServiceWorker
          ? "default-src 'self'; connect-src 'self';"
          : "default-src 'none'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'none'; base-uri 'none';")
  );

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}
