'use strict';

const fs = require('fs');
const path = require('path');

const RUNTIME_FILES = Object.freeze([
  'server.js',
  'run-server.bat',
  'index.html',
  'favicon.svg',
  'manifest.webmanifest',
  'sw.js',
  'privacy.html',
  'terms.html',
  'assets/system.css',
  'assets/layout/layout.css',
  'assets/system.js'
]);

function collectFilesRecursive(dir, baseDir = dir) {
  const results = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFilesRecursive(fullPath, baseDir));
    } else if (entry.isFile()) {
      const rel = path.relative(baseDir, fullPath).split(path.sep).join('/');
      results.push(rel);
    } else {
      throw new Error(`Unexpected non-file/non-directory entry in staged runtime output: ${fullPath}`);
    }
  }
  return results.sort();
}

function packageRuntime(options = {}) {
  const rootDir = path.resolve(options.rootDir || path.join(__dirname, '..'));
  const outDir = path.resolve(options.outDir || path.join(rootDir, 'dist', 'runtime'));

  if (outDir === rootDir || outDir === path.parse(outDir).root) {
    throw new Error(`Refusing unsafe runtime output directory: ${outDir}`);
  }

  for (const relPath of RUNTIME_FILES) {
    const srcPath = path.join(rootDir, ...relPath.split('/'));
    if (!fs.existsSync(srcPath) || !fs.statSync(srcPath).isFile()) {
      throw new Error(`Missing required runtime file: ${relPath}`);
    }
  }

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  for (const relPath of RUNTIME_FILES) {
    const srcPath = path.join(rootDir, ...relPath.split('/'));
    const destPath = path.join(outDir, ...relPath.split('/'));
    fs.mkdirSync(path.dirname(destPath), { recursive: true });
    fs.copyFileSync(srcPath, destPath);
  }

  const stagedFiles = collectFilesRecursive(outDir);
  const expectedFiles = [...RUNTIME_FILES].sort();

  if (
    stagedFiles.length !== expectedFiles.length ||
    stagedFiles.some((file, idx) => file !== expectedFiles[idx])
  ) {
    throw new Error(
      `Runtime staging verification failed.\nExpected: ${expectedFiles.join(', ')}\nActual:   ${stagedFiles.join(', ')}`
    );
  }

  return {
    rootDir,
    outDir,
    files: stagedFiles
  };
}

function parseArgs(argv) {
  let outDir;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--out') {
      if (!argv[i + 1]) {
        throw new Error('Missing value for --out');
      }
      outDir = argv[++i];
    } else if (arg.startsWith('--out=')) {
      outDir = arg.slice('--out='.length);
      if (!outDir) {
        throw new Error('Missing value for --out=');
      }
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return { outDir };
}

if (require.main === module) {
  try {
    const { outDir } = parseArgs(process.argv.slice(2));
    const result = packageRuntime({ outDir });
    console.log(`Staged ${result.files.length} runtime-only files into ${result.outDir}:`);
    for (const file of result.files) {
      console.log(`  - ${file}`);
    }
  } catch (err) {
    console.error(`Error packaging runtime files: ${err.message || err}`);
    process.exit(1);
  }
}

module.exports = {
  RUNTIME_FILES,
  collectFilesRecursive,
  packageRuntime
};
