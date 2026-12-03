const assert = require('assert');
const { spawn } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const net = require('net');
const os = require('os');
const path = require('path');
const vm = require('vm');
const server = require(path.resolve(__dirname, '../../server.js'));
const { RUNTIME_FILES, collectFilesRecursive, packageRuntime } = require(path.resolve(__dirname, '../../scripts/package-runtime.js'));

function fetch(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      const data = [];
      res.on('data', chunk => data.push(chunk));
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: Buffer.concat(data).toString('utf8')
        });
      });
    }).on('error', reject);
  });
}

function getAvailablePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.unref();
    probe.on('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close((err) => (err ? reject(err) : resolve(port)));
    });
  });
}

function parseCoreAssetsFromSw(swSource) {
  const match = swSource.match(/const\s+CORE_ASSETS\s*=\s*(\[[\s\S]*?\]);/);
  assert.ok(match, 'sw.js must define CORE_ASSETS array');
  const parsed = vm.runInNewContext(match[1], Object.create(null));
  assert.ok(Array.isArray(parsed) && parsed.length > 0, 'CORE_ASSETS must be a non-empty array');
  return parsed;
}

function coreAssetToHttpPath(assetPath) {
  if (assetPath === './' || assetPath === '/') return '/';
  return '/' + assetPath.replace(/^\.\//, '');
}

async function waitForServerReady(baseUrl, child) {
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`Isolated runtime server exited early with code ${child.exitCode}`);
    }
    try {
      const res = await fetch(`${baseUrl}/`);
      if (res.statusCode === 200) return;
    } catch (_) {
      // retry until ready
    }
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error('Timed out waiting for isolated runtime server to listen');
}

const RUNTIME_WEB_PATHS = [
  { path: '/', contentType: 'text/html' },
  { path: '/index.html', contentType: 'text/html' },
  { path: '/privacy.html', contentType: 'text/html' },
  { path: '/terms.html', contentType: 'text/html' },
  { path: '/manifest.webmanifest', contentType: 'application/manifest+json' },
  { path: '/sw.js', contentType: 'text/javascript' },
  { path: '/favicon.svg', contentType: 'image/svg+xml' },
  { path: '/assets/system.css', contentType: 'text/css' },
  { path: '/assets/layout/layout.css', contentType: 'text/css' },
  { path: '/assets/system.js', contentType: 'text/javascript' }
];

const EXCLUDED_NON_RUNTIME_PATHS = [
  '/pako.min.js',
  '/ruby_marshal.js',
  '/src/save_formats.js',
  '/share.jpg',
  '/robots.txt',
  '/sitemap.xml',
  '/googleb849330cd4b9cc23.html',
  '/app.ico',
  '/open.exe',
  '/sample/test_save.rpgsave',
  '/README.md',
  '/LICENSE'
];

module.exports = async function runE2ESmokeTests(it) {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    await it('E2E HTTP: Serves index.html with 200 OK and valid CSP meta', async () => {
      const res = await fetch(`${baseUrl}/`);
      assert.strictEqual(res.statusCode, 200);
      assert.ok(res.headers['content-type'].includes('text/html'));
      assert.strictEqual(res.headers['x-content-type-options'], 'nosniff');
      assert.strictEqual(res.headers['cross-origin-opener-policy'], 'same-origin');
      assert.strictEqual(res.headers['x-permitted-cross-domain-policies'], 'none');
      const httpCsp = res.headers['content-security-policy'] || '';
      assert.ok(httpCsp.includes("script-src 'self' 'sha256-"), 'HTTP CSP header must use strict SHA-256 script hashes');
      assert.ok(!/script-src[^;]*'unsafe-inline'/.test(httpCsp), 'HTTP CSP script-src must not allow unsafe-inline');
      assert.ok(res.body.includes('http-equiv="Content-Security-Policy"'), 'Must deliver CSP');
      assert.ok(res.body.includes('Universal RPG Maker Save Editor'), 'Must contain title');
      assert.ok(!/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(res.body), 'index.html must not contain unescaped ASCII control characters');

      const cspMatch = res.body.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/i);
      assert.ok(cspMatch, 'CSP meta tag must exist');
      const scripts = [...res.body.matchAll(/<script>([\s\S]*?)<\/script>/g)];
      assert.ok(scripts.length >= 4, 'Expected embedded scripts in index.html');
      for (const m of scripts) {
        const hash = `'sha256-${crypto.createHash('sha256').update(m[1], 'utf8').digest('base64')}'`;
        assert.ok(cspMatch[1].includes(hash), `CSP meta must whitelist script hash ${hash}`);
      }
    });

    await it('E2E HTTP: Serves all runtime web paths with 200 OK and valid MIME types', async () => {
      for (const entry of RUNTIME_WEB_PATHS) {
        const res = await fetch(`${baseUrl}${entry.path}`);
        assert.strictEqual(res.statusCode, 200, `Expected 200 for runtime path ${entry.path}`);
        assert.ok(
          (res.headers['content-type'] || '').includes(entry.contentType),
          `Expected Content-Type ${entry.contentType} for ${entry.path}, got ${res.headers['content-type']}`
        );
      }
    });

    await it('E2E HTTP: Aligns sw.js CORE_ASSETS with runtime-only paths (no inlined/excluded scripts)', async () => {
      const swPath = path.resolve(__dirname, '../../sw.js');
      const swSource = fs.readFileSync(swPath, 'utf8');
      const coreAssets = parseCoreAssetsFromSw(swSource);

      for (const forbidden of ['pako.min.js', 'ruby_marshal.js', 'save_formats.js']) {
        assert.ok(
          !coreAssets.some((asset) => asset.includes(forbidden)),
          `sw.js CORE_ASSETS must not reference ${forbidden}`
        );
      }

      for (const asset of coreAssets) {
        const httpPath = coreAssetToHttpPath(asset);
        const res = await fetch(`${baseUrl}${httpPath}`);
        assert.strictEqual(res.statusCode, 200, `sw.js CORE_ASSETS entry ${asset} (${httpPath}) must return 200`);
      }
    });

    await it('E2E HTTP Security: Rejects traversal, internal, SEO, dead, and inlined files with 403', async () => {
      const res = await fetch(`${baseUrl}/../../../../Windows/win.ini`);
      assert.ok(res.statusCode === 403 || res.statusCode === 404, 'Must not allow traversal outside root');

      const resBlocked = await fetch(`${baseUrl}/server.js`);
      assert.strictEqual(resBlocked.statusCode, 403, 'Must block internal server.js');

      const resTrailingDot = await fetch(`${baseUrl}/server.js.`);
      assert.strictEqual(resTrailingDot.statusCode, 403, 'Must block Windows trailing-dot bypass');

      const resInternalDir = await fetch(`${baseUrl}/functions/_middleware.js`);
      assert.strictEqual(resInternalDir.statusCode, 403, 'Must block non-allowlisted internal files');

      const resWinDevice = await fetch(`${baseUrl}/sample/con`);
      assert.strictEqual(resWinDevice.statusCode, 403, 'Must block Windows reserved device names');

      const resDoubleEnc = await fetch(`${baseUrl}/%252e%252e/server.js`);
      assert.strictEqual(resDoubleEnc.statusCode, 400, 'Must reject double URL encoding with 400');

      for (const excludedPath of EXCLUDED_NON_RUNTIME_PATHS) {
        const resExcluded = await fetch(`${baseUrl}${excludedPath}`);
        assert.strictEqual(resExcluded.statusCode, 403, `Must block non-runtime path ${excludedPath} with 403`);
      }

      const resSvg = await fetch(`${baseUrl}/favicon.svg`);
      assert.strictEqual(resSvg.statusCode, 200);
      assert.ok(resSvg.headers['content-security-policy'].includes("default-src 'none'"), 'Non-HTML assets must lock script execution');
    });

    await it('E2E Runtime-Only Delivery: Boots isolated 11-file package and serves all runtime & SW paths', async () => {
      const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'saveedit-runtime-e2e-'));
      let child = null;

      try {
        const staged = packageRuntime({ outDir: tempDir });
        assert.deepStrictEqual(
          staged.files,
          [...RUNTIME_FILES].sort(),
          'Isolated runtime directory must contain strictly the 11 runtime files'
        );
        assert.deepStrictEqual(
          collectFilesRecursive(tempDir),
          [...RUNTIME_FILES].sort(),
          'Recursive file check must match strictly the 11 runtime files'
        );

        const isolatedPort = await getAvailablePort();
        const isolatedBaseUrl = `http://127.0.0.1:${isolatedPort}`;
        let stderrLog = '';

        child = spawn(process.execPath, ['server.js'], {
          cwd: tempDir,
          env: { ...process.env, PORT: String(isolatedPort) },
          stdio: ['ignore', 'pipe', 'pipe']
        });
        child.stderr.on('data', (chunk) => {
          stderrLog += chunk.toString('utf8');
        });

        await waitForServerReady(isolatedBaseUrl, child);

        for (const entry of RUNTIME_WEB_PATHS) {
          const res = await fetch(`${isolatedBaseUrl}${entry.path}`);
          assert.strictEqual(res.statusCode, 200, `Isolated runtime server must return 200 for ${entry.path}`);
        }

        const swRes = await fetch(`${isolatedBaseUrl}/sw.js`);
        assert.strictEqual(swRes.statusCode, 200);
        const coreAssets = parseCoreAssetsFromSw(swRes.body);
        for (const asset of coreAssets) {
          const httpPath = coreAssetToHttpPath(asset);
          const res = await fetch(`${isolatedBaseUrl}${httpPath}`);
          assert.strictEqual(res.statusCode, 200, `Isolated server must return 200 for SW asset ${asset}`);
        }

        for (const excludedPath of ['/pako.min.js', '/ruby_marshal.js', '/server.js', '/package.json']) {
          const res = await fetch(`${isolatedBaseUrl}${excludedPath}`);
          assert.strictEqual(res.statusCode, 403, `Isolated server must return 403 for ${excludedPath}`);
        }

        assert.strictEqual(stderrLog.trim(), '', `Isolated runtime server produced stderr: ${stderrLog}`);
      } finally {
        if (child && child.exitCode === null) {
          child.kill();
          await new Promise((resolve) => child.once('exit', resolve));
        }
        fs.rmSync(tempDir, { recursive: true, force: true });
      }
    });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
};
