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
      ? "default-src 'self'; script-src 'self' 'sha256-Nf/ToRlTE5WHAcUup/HoO1NKmlo9aYGuTrhXerS4M3Y=' 'sha256-lfTRy/CZ9XFhtmS8BIQm7D35JjeAGkx5EW6DMVqnh+c=' 'sha256-8cNVQShsyRXz2w0W4op4kITfHmElCuBHkIaR/iR9y3c=' 'sha256-Naa6gW1Th8tqyPQty1q3dLXP6qcpTLkUzxKUHgz05GM=' 'sha256-Ryk+fOD7AfQBRfUDGTaO1LsF6wKHKLaacUTux0e2OXc=' 'sha256-LK8HW0EPIsf5O9rE9P7d8+LLsTLG2gS0de3cpe8lEQY=' 'sha256-nIkw1eQciPC3SJh02yXY3LX7eI0ftKwA1m1f9RLh1Zk=' 'sha256-doIEv+wTDUltYHx9cA5eWrLyV6/uReP21Kur3dcbZ48=' https://static.cloudflareinsights.com; worker-src 'self' blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; connect-src 'self' https://cloudflareinsights.com; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none';"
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
