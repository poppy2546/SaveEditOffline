'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT_DIR = path.resolve(__dirname, '../..');

const REGEX_PRECEDING_KEYWORDS = new Set([
  'return', 'throw', 'case', 'delete', 'void', 'typeof',
  'in', 'instanceof', 'new', 'else', 'do', 'await', 'yield', 'of'
]);

const CONTINUATION_PUNCT = new Set([
  '.', '?.', '+', '-', '*', '/', '%', '**',
  '&&', '||', '??', '?', ':', ',', '(', '[',
  '=', '==', '===', '!=', '!==', '<', '<=', '>', '>=',
  '&', '|', '^', '<<', '>>', '>>>', '=>'
]);

const CONTINUATION_IDENTS = new Set(['in', 'instanceof']);

const CONTROL_FLOW_PARENS = new Set(['if', 'while', 'for', 'with']);

const OS_JUNK_FILES = new Set(['.DS_Store', 'Thumbs.db', 'desktop.ini']);

function tokenizeJs(rawCode) {
  const code = rawCode.replace(/\r\n/g, '\n');
  const len = code.length;
  const tokens = [];
  const templateStack = [];
  const parenStack = [];

  let i = 0;
  let line = 1;
  let sawNewline = false;
  let braceDepth = 0;
  let parenDepth = 0;
  let bracketDepth = 0;
  let canStartRegex = true;

  function scanTemplateSegment(startLine, newlineBefore) {
    while (i < len) {
      const ch = code[i];
      if (ch === '\\') {
        if (code[i + 1] === '\n') line++;
        i += 2;
        continue;
      }
      if (ch === '\n') {
        line++;
        i++;
        continue;
      }
      if (ch === '`') {
        i++;
        tokens.push({
          type: 'tpl',
          value: '`',
          line: startLine,
          braceDepth,
          parenDepth,
          bracketDepth,
          newlineBefore
        });
        canStartRegex = false;
        return;
      }
      if (ch === '$' && code[i + 1] === '{') {
        templateStack.push({ returnBraceDepth: braceDepth });
        i += 2;
        braceDepth++;
        tokens.push({
          type: 'punct',
          value: '${',
          line,
          braceDepth,
          parenDepth,
          bracketDepth,
          newlineBefore: false
        });
        canStartRegex = true;
        return;
      }
      i++;
    }
  }

  while (i < len) {
    const ch = code[i];

    // Whitespace
    if (ch === ' ' || ch === '\t' || ch === '\v' || ch === '\f' || ch === '\r') {
      i++;
      continue;
    }
    if (ch === '\n') {
      line++;
      sawNewline = true;
      i++;
      continue;
    }

    // Line comment
    if (ch === '/' && code[i + 1] === '/') {
      i += 2;
      while (i < len && code[i] !== '\n') i++;
      continue;
    }

    // Block comment
    if (ch === '/' && code[i + 1] === '*') {
      i += 2;
      while (i < len && !(code[i] === '*' && code[i + 1] === '/')) {
        if (code[i] === '\n') {
          line++;
          sawNewline = true;
        }
        i++;
      }
      i += 2;
      continue;
    }

    const nl = sawNewline;
    sawNewline = false;

    // Single or double quoted string
    if (ch === '\'' || ch === '"') {
      const quote = ch;
      const startLine = line;
      i++;
      while (i < len) {
        const sc = code[i];
        if (sc === '\\') {
          if (code[i + 1] === '\n') line++;
          i += 2;
          continue;
        }
        if (sc === '\n') {
          line++;
          i++;
          break;
        }
        if (sc === quote) {
          i++;
          break;
        }
        i++;
      }
      tokens.push({
        type: 'str',
        value: quote,
        line: startLine,
        braceDepth,
        parenDepth,
        bracketDepth,
        newlineBefore: nl
      });
      canStartRegex = false;
      continue;
    }

    // Template literal
    if (ch === '`') {
      const startLine = line;
      i++;
      scanTemplateSegment(startLine, nl);
      continue;
    }

    // Regex literal
    if (ch === '/' && canStartRegex) {
      const startLine = line;
      i++;
      let inClass = false;
      while (i < len) {
        const rc = code[i];
        if (rc === '\\') {
          i += 2;
          continue;
        }
        if (rc === '[') {
          inClass = true;
        } else if (rc === ']') {
          inClass = false;
        } else if (rc === '/' && !inClass) {
          i++;
          break;
        } else if (rc === '\n') {
          line++;
          i++;
          break;
        }
        i++;
      }
      while (i < len && /[A-Za-z0-9_$]/.test(code[i])) i++;
      tokens.push({
        type: 'regex',
        value: '//',
        line: startLine,
        braceDepth,
        parenDepth,
        bracketDepth,
        newlineBefore: nl
      });
      canStartRegex = false;
      continue;
    }

    // Identifier / keyword
    if (/[A-Za-z_$]/.test(ch)) {
      const start = i;
      const startLine = line;
      i++;
      while (i < len && /[A-Za-z0-9_$]/.test(code[i])) i++;
      const ident = code.slice(start, i);
      tokens.push({
        type: 'ident',
        value: ident,
        line: startLine,
        braceDepth,
        parenDepth,
        bracketDepth,
        newlineBefore: nl
      });
      canStartRegex = REGEX_PRECEDING_KEYWORDS.has(ident);
      continue;
    }

    // Numeric literal
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(code[i + 1] || ''))) {
      const start = i;
      const startLine = line;
      i++;
      while (i < len && /[A-Za-z0-9_.]/.test(code[i])) i++;
      tokens.push({
        type: 'num',
        value: code.slice(start, i),
        line: startLine,
        braceDepth,
        parenDepth,
        bracketDepth,
        newlineBefore: nl
      });
      canStartRegex = false;
      continue;
    }

    // Braces, parens, brackets
    if (ch === '{') {
      braceDepth++;
      tokens.push({ type: 'punct', value: '{', line, braceDepth, parenDepth, bracketDepth, newlineBefore: nl });
      canStartRegex = true;
      i++;
      continue;
    }
    if (ch === '}') {
      braceDepth = Math.max(0, braceDepth - 1);
      tokens.push({ type: 'punct', value: '}', line, braceDepth, parenDepth, bracketDepth, newlineBefore: nl });
      i++;
      if (templateStack.length > 0 && braceDepth === templateStack[templateStack.length - 1].returnBraceDepth) {
        templateStack.pop();
        scanTemplateSegment(line, false);
      } else {
        canStartRegex = true;
      }
      continue;
    }
    if (ch === '(') {
      const prevTok = tokens[tokens.length - 1];
      const prevPrevTok = tokens[tokens.length - 2];
      const prevPrevPrevTok = tokens[tokens.length - 3];
      let isControlParen = false;
      if (prevTok && prevTok.type === 'ident') {
        if (CONTROL_FLOW_PARENS.has(prevTok.value)) {
          isControlParen = !(prevPrevTok && (prevPrevTok.value === '.' || prevPrevTok.value === '?.'));
        } else if (
          prevTok.value === 'await' &&
          prevPrevTok && prevPrevTok.type === 'ident' && prevPrevTok.value === 'for'
        ) {
          isControlParen = !(prevPrevPrevTok && (prevPrevPrevTok.value === '.' || prevPrevPrevTok.value === '?.'));
        }
      }
      parenStack.push(isControlParen);
      parenDepth++;
      tokens.push({ type: 'punct', value: '(', line, braceDepth, parenDepth, bracketDepth, newlineBefore: nl });
      canStartRegex = true;
      i++;
      continue;
    }
    if (ch === ')') {
      parenDepth = Math.max(0, parenDepth - 1);
      tokens.push({ type: 'punct', value: ')', line, braceDepth, parenDepth, bracketDepth, newlineBefore: nl });
      const wasControlParen = parenStack.length > 0 ? parenStack.pop() : false;
      canStartRegex = wasControlParen;
      i++;
      continue;
    }
    if (ch === '[') {
      bracketDepth++;
      tokens.push({ type: 'punct', value: '[', line, braceDepth, parenDepth, bracketDepth, newlineBefore: nl });
      canStartRegex = true;
      i++;
      continue;
    }
    if (ch === ']') {
      bracketDepth = Math.max(0, bracketDepth - 1);
      tokens.push({ type: 'punct', value: ']', line, braceDepth, parenDepth, bracketDepth, newlineBefore: nl });
      canStartRegex = false;
      i++;
      continue;
    }

    // Multi-char punctuators
    const three = code.slice(i, i + 3);
    const two = code.slice(i, i + 2);
    let punct = ch;
    if (three === '===' || three === '!==' || three === '...' || three === '>>>') {
      punct = three;
      i += 3;
    } else if (
      two === '=>' || two === '?.' || two === '++' || two === '--' ||
      two === '==' || two === '!=' || two === '<=' || two === '>=' ||
      two === '&&' || two === '||' || two === '??' || two === '**' ||
      two === '<<' || two === '>>'
    ) {
      punct = two;
      i += 2;
    } else {
      i += 1;
    }

    tokens.push({
      type: 'punct',
      value: punct,
      line,
      braceDepth,
      parenDepth,
      bracketDepth,
      newlineBefore: nl
    });
    canStartRegex = !(punct === '++' || punct === '--');
  }

  return tokens;
}

function isExprEnder(tok) {
  if (!tok) return false;
  if (tok.type === 'ident' || tok.type === 'num' || tok.type === 'str' || tok.type === 'tpl' || tok.type === 'regex') {
    return true;
  }
  return tok.value === ')' || tok.value === ']' || tok.value === '}' || tok.value === '++' || tok.value === '--';
}

function skipArrayDefault(tokens, j, baseBrace, baseParen, startBracket) {
  if (!tokens[j] || tokens[j].value !== '=') return j;
  j++;
  while (j < tokens.length) {
    const dt = tokens[j];
    if (dt.bracketDepth < startBracket) break;
    if (dt.braceDepth === baseBrace && dt.parenDepth === baseParen && dt.bracketDepth === startBracket && dt.value === ',') {
      break;
    }
    j++;
  }
  return j;
}

function parseBindingPattern(tokens, idx, baseBrace, baseParen, baseBracket, kind, file, declLine, out) {
  const t = tokens[idx];
  if (!t) return idx;

  if (t.type === 'ident') {
    out.push({ name: t.value, kind, file, line: declLine });
    return idx + 1;
  }

  if (t.value === '{') {
    const startBrace = t.braceDepth;
    let j = idx + 1;
    while (j < tokens.length) {
      const cur = tokens[j];
      if (cur.value === '}' && cur.braceDepth === startBrace - 1) {
        return j + 1;
      }
      if (cur.braceDepth === startBrace && cur.parenDepth === baseParen && cur.bracketDepth === baseBracket) {
        if (cur.value === '...') {
          j++;
          continue;
        }
        if (cur.value === ':') {
          j = parseBindingPattern(tokens, j + 1, startBrace, baseParen, baseBracket, kind, file, declLine, out);
          if (tokens[j] && tokens[j].value === '=') {
            j++;
            while (j < tokens.length) {
              const dt = tokens[j];
              if (dt.braceDepth < startBrace) break;
              if (dt.braceDepth === startBrace && dt.parenDepth === baseParen && dt.bracketDepth === baseBracket && dt.value === ',') {
                break;
              }
              j++;
            }
          }
          continue;
        }
        if (cur.type === 'ident') {
          const next = tokens[j + 1];
          if (next && next.value === ':') {
            j = parseBindingPattern(tokens, j + 2, startBrace, baseParen, baseBracket, kind, file, declLine, out);
            if (tokens[j] && tokens[j].value === '=') {
              j++;
              while (j < tokens.length) {
                const dt = tokens[j];
                if (dt.braceDepth < startBrace) break;
                if (dt.braceDepth === startBrace && dt.parenDepth === baseParen && dt.bracketDepth === baseBracket && dt.value === ',') {
                  break;
                }
                j++;
              }
            }
            continue;
          }
          out.push({ name: cur.value, kind, file, line: declLine });
          j++;
          if (tokens[j] && tokens[j].value === '=') {
            j++;
            while (j < tokens.length) {
              const dt = tokens[j];
              if (dt.braceDepth < startBrace) break;
              if (dt.braceDepth === startBrace && dt.parenDepth === baseParen && dt.bracketDepth === baseBracket && dt.value === ',') {
                break;
              }
              j++;
            }
          }
          continue;
        }
      }
      j++;
    }
    return j;
  }

  if (t.value === '[') {
    const startBracket = t.bracketDepth;
    let j = idx + 1;
    while (j < tokens.length) {
      const cur = tokens[j];
      if (
        cur.bracketDepth < startBracket ||
        (cur.value === ']' && cur.braceDepth === baseBrace && cur.parenDepth === baseParen && cur.bracketDepth === startBracket - 1)
      ) {
        return j + 1;
      }
      if (cur.braceDepth === baseBrace && cur.parenDepth === baseParen && cur.bracketDepth === startBracket) {
        if (cur.value === ',') {
          j++;
          continue;
        }
        if (cur.value === '...') {
          j = parseBindingPattern(tokens, j + 1, baseBrace, baseParen, startBracket, kind, file, declLine, out);
          j = skipArrayDefault(tokens, j, baseBrace, baseParen, startBracket);
          continue;
        }
        if (cur.type === 'ident') {
          j = parseBindingPattern(tokens, j, baseBrace, baseParen, startBracket, kind, file, declLine, out);
          j = skipArrayDefault(tokens, j, baseBrace, baseParen, startBracket);
          continue;
        }
      }
      if (
        (cur.value === '[' && cur.braceDepth === baseBrace && cur.parenDepth === baseParen && cur.bracketDepth === startBracket + 1) ||
        (cur.value === '{' && cur.braceDepth === baseBrace + 1 && cur.parenDepth === baseParen && cur.bracketDepth === startBracket)
      ) {
        j = parseBindingPattern(tokens, j, baseBrace, baseParen, startBracket, kind, file, declLine, out);
        j = skipArrayDefault(tokens, j, baseBrace, baseParen, startBracket);
        continue;
      }
      j++;
    }
    return j;
  }

  return idx + 1;
}

function scanTopLevelDeclarations(code, fileLabel) {
  const tokens = tokenizeJs(code);
  const decls = [];
  let i = 0;

  while (i < tokens.length) {
    const t = tokens[i];
    const prev = i > 0 ? tokens[i - 1] : null;
    const isPropAccess = prev && (prev.value === '.' || prev.value === '?.');

    if (!isPropAccess && t.braceDepth === 0 && t.parenDepth === 0 && t.bracketDepth === 0 && t.type === 'ident') {
      if (t.value === 'function') {
        let k = i + 1;
        if (tokens[k] && tokens[k].value === '*') k++;
        if (tokens[k] && tokens[k].type === 'ident') {
          decls.push({ name: tokens[k].value, kind: 'function', file: fileLabel, line: t.line });
          i = k + 1;
          continue;
        }
      }

      if (t.value === 'class') {
        const next = tokens[i + 1];
        if (next && next.type === 'ident') {
          decls.push({ name: next.value, kind: 'class', file: fileLabel, line: t.line });
          i += 2;
          continue;
        }
      }

      if (t.value === 'const' || t.value === 'let' || t.value === 'var') {
        const kind = t.value;
        const declLine = t.line;
        i++;
        while (i < tokens.length) {
          i = parseBindingPattern(tokens, i, 0, 0, 0, kind, fileLabel, declLine, decls);
          const afterBind = tokens[i];
          if (!afterBind) break;
          if (afterBind.value === '=') {
            i++;
            while (i < tokens.length) {
              const cur = tokens[i];
              if (cur.braceDepth === 0 && cur.parenDepth === 0 && cur.bracketDepth === 0) {
                if (cur.value === ';') {
                  i++;
                  break;
                }
                if (cur.value === ',') {
                  break;
                }
                const prevTok = tokens[i - 1];
                if (
                  cur.newlineBefore &&
                  cur.value !== '}' &&
                  cur.value !== ')' &&
                  cur.value !== ']' &&
                  isExprEnder(prevTok) &&
                  !CONTINUATION_PUNCT.has(cur.value) &&
                  !(cur.type === 'ident' && CONTINUATION_IDENTS.has(cur.value))
                ) {
                  break;
                }
              }
              i++;
            }
            if (tokens[i] && tokens[i].value === ',' && tokens[i].braceDepth === 0 && tokens[i].parenDepth === 0 && tokens[i].bracketDepth === 0) {
              i++;
              continue;
            }
            break;
          } else if (afterBind.value === ',') {
            i++;
            continue;
          } else if (afterBind.value === ';') {
            i++;
            break;
          } else {
            break;
          }
        }
        continue;
      }
    }

    i++;
  }

  return decls;
}

function findDuplicateDeclarations(entries) {
  const seen = new Map();
  const duplicates = [];
  for (const d of entries) {
    if (seen.has(d.name)) {
      duplicates.push({ name: d.name, first: seen.get(d.name), duplicate: d });
    } else {
      seen.set(d.name, d);
    }
  }
  return duplicates;
}

function parseArrayConst(src, name) {
  const re = new RegExp(`const\\s+${name}\\s*=\\s*\\[([\\s\\S]*?)\\];`);
  const m = src.match(re);
  if (!m) throw new Error(`Missing ${name} array in builder_promax.js`);
  const items = [];
  const itemRe = /(['"])((?:\\.|(?!\1).)*)\1/g;
  let im;
  while ((im = itemRe.exec(m[1])) !== null) {
    items.push(im[2]);
  }
  return items;
}

function parseReadSrcCalls(src) {
  const calls = [];
  const re = /readSrc\(\s*(['"])((?:\\.|(?!\1).)*)\1\s*\)/g;
  let m;
  while ((m = re.exec(src)) !== null) {
    calls.push(m[2]);
  }
  return calls;
}

function listFilesRecursive(dirRel) {
  const absDir = path.join(ROOT_DIR, dirRel);
  if (!fs.existsSync(absDir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    const rel = `${dirRel}/${entry.name}`;
    if (entry.isDirectory()) {
      out.push(...listFilesRecursive(rel));
    } else if (entry.isFile()) {
      if (OS_JUNK_FILES.has(entry.name)) continue;
      out.push(rel);
    }
  }
  return out.sort();
}

module.exports = function runBuildGuardsUnitTests(it) {
  it('Build Guard (Scanner Self-Test): detects duplicate function/const/let while ignoring comments, strings, templates, regexes, and nested blocks', () => {
    const snippetA = `
      // function ignoredInComment() {}
      /* const ignoredInBlockComment = 1; */
      const ignoredStr = "function dupFn() {} let dupVar = 1;";
      const ignoredRe = /function\\s+['"{}]/g;
      const html = \`<div>\${(() => { const inner = 1; return inner; })()}</div>
        function fakeInTemplate() {}\`;
      function sharedHelper() { return 1; }
      async function asyncWorker() {}
      const { alpha, beta: renamedBeta } = obj;
      for (let i = 0; i < 3; i++) { const scopedOnly = i; }
    `;
    const snippetB = `
      let sharedHelper = 2;
      const [firstItem] = arr;
      function uniqueFn() {}
    `;

    const declsA = scanTopLevelDeclarations(snippetA, 'a.js');
    const declsB = scanTopLevelDeclarations(snippetB, 'b.js');
    const namesA = declsA.map(d => d.name);

    assert.deepStrictEqual(namesA, [
      'ignoredStr', 'ignoredRe', 'html', 'sharedHelper', 'asyncWorker', 'alpha', 'renamedBeta'
    ]);
    assert.deepStrictEqual(declsB.map(d => d.name), ['sharedHelper', 'firstItem', 'uniqueFn']);

    const dups = findDuplicateDeclarations([...declsA, ...declsB]);
    assert.strictEqual(dups.length, 1);
    assert.strictEqual(dups[0].name, 'sharedHelper');

    // Renamed / nested object destructuring with default values must not emit default expression idents
    assert.deepStrictEqual(
      scanTopLevelDeclarations('const { x, y: z = defaultVal } = obj;', 'probe.js').map(d => d.name),
      ['x', 'z']
    );
    assert.deepStrictEqual(
      scanTopLevelDeclarations('const { a: { b } = defaultObj, c } = obj;', 'probe.js').map(d => d.name),
      ['b', 'c']
    );

    // Braceless control-flow statements followed by regex literals (while preserving division after grouping parens)
    assert.deepStrictEqual(
      scanTopLevelDeclarations("if (cond) /['\"{}]/.test(s);\nfunction afterIfRegex() {}", 'probe.js').map(d => d.name),
      ['afterIfRegex']
    );
    assert.deepStrictEqual(
      scanTopLevelDeclarations("for await (const item of items) /['\"{}]/.test(item);\nconst ratio = (a + b) / c;\nfunction afterLoopRegex() {}", 'probe.js').map(d => d.name),
      ['ratio', 'afterLoopRegex']
    );

    // Multi-line object literal initializer followed by comma continuation
    assert.deepStrictEqual(
      scanTopLevelDeclarations('const a = {\n  k: 1\n}, b = 2;', 'probe.js').map(d => d.name),
      ['a', 'b']
    );

    // Array destructuring defaults containing ']' and nested destructuring ([...], {...}, ...[...], ...{...})
    assert.deepStrictEqual(
      scanTopLevelDeclarations('const [a = arr[0] ? c : d, b] = x;', 'probe.js').map(d => d.name),
      ['a', 'b']
    );
    assert.deepStrictEqual(
      scanTopLevelDeclarations('const [a = [].concat(x), b] = arr;', 'probe.js').map(d => d.name),
      ['a', 'b']
    );
    assert.deepStrictEqual(
      scanTopLevelDeclarations('const [a, [b, c = defC]] = arr;', 'probe.js').map(d => d.name),
      ['a', 'b', 'c']
    );
    assert.deepStrictEqual(
      scanTopLevelDeclarations('const [a, { d: e = defE }] = arr;', 'probe.js').map(d => d.name),
      ['a', 'e']
    );
    assert.deepStrictEqual(
      scanTopLevelDeclarations('const [[a, b], c] = arr;', 'probe.js').map(d => d.name),
      ['a', 'b', 'c']
    );
    assert.deepStrictEqual(
      scanTopLevelDeclarations('const { a: [p, [q, r]] } = obj;', 'probe.js').map(d => d.name),
      ['p', 'q', 'r']
    );
    assert.deepStrictEqual(
      scanTopLevelDeclarations('const [x = defX, ...[y, z = defZ]] = o2;', 'probe.js').map(d => d.name),
      ['x', 'y', 'z']
    );
    assert.deepStrictEqual(
      scanTopLevelDeclarations('const [x, ...{ length }] = o2;', 'probe.js').map(d => d.name),
      ['x', 'length']
    );
  });

  it('Build Guard (Duplicate Symbol Guard): zero duplicate top-level declarations across src/app/*.js and valid IIFE compilation', () => {
    const builderSrc = fs.readFileSync(path.join(ROOT_DIR, 'builder_promax.js'), 'utf8').replace(/\r\n/g, '\n');
    const appFiles = parseArrayConst(builderSrc, 'appFiles');
    const diskAppFiles = listFilesRecursive('src/app');

    assert.ok(diskAppFiles.length >= 15, 'Expected src/app/ modules on disk');

    const allDecls = [];
    for (const rel of diskAppFiles) {
      const code = fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8');
      allDecls.push(...scanTopLevelDeclarations(code, rel));
    }

    assert.ok(allDecls.length >= 150, `Expected >= 150 top-level declarations in src/app/, found ${allDecls.length}`);
    const dups = findDuplicateDeclarations(allDecls);
    assert.strictEqual(
      dups.length,
      0,
      `Duplicate top-level declarations in src/app/: ${dups.map(d => `${d.name} (${d.first.file}:${d.first.line} & ${d.duplicate.file}:${d.duplicate.line})`).join('; ')}`
    );

    // Compile the exact concatenated IIFE to catch syntax or duplicate let/const/class errors natively
    const appJs = appFiles
      .map(rel => fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8').replace(/\r\n/g, '\n'))
      .join('\n');
    assert.doesNotThrow(() => {
      new vm.Script(`(function() {\n${appJs}\n})();`, { filename: 'src_app_iife_check.js' });
    });
  });

  it('Build Guard (Orphan File Guard): all files in src/styles/, src/ui/, and src/app/ match builder_promax.js references', () => {
    const builderSrc = fs.readFileSync(path.join(ROOT_DIR, 'builder_promax.js'), 'utf8').replace(/\r\n/g, '\n');

    const styleFiles = parseArrayConst(builderSrc, 'styleFiles');
    const uiFiles = parseArrayConst(builderSrc, 'uiFiles');
    const appFiles = parseArrayConst(builderSrc, 'appFiles');
    const readSrcRefs = parseReadSrcCalls(builderSrc);

    // Ensure no duplicate array entries inside builder_promax.js
    for (const [label, list] of [['styleFiles', styleFiles], ['uiFiles', uiFiles], ['appFiles', appFiles]]) {
      assert.strictEqual(new Set(list).size, list.length, `Duplicate entry found in ${label} in builder_promax.js`);
    }

    // Ensure every referenced path exists on disk
    const allRefs = [...styleFiles, ...uiFiles, ...appFiles, ...readSrcRefs];
    for (const rel of allRefs) {
      const abs = path.join(ROOT_DIR, rel);
      assert.ok(fs.existsSync(abs) && fs.statSync(abs).isFile(), `Referenced build input missing on disk: ${rel}`);
    }

    // Ensure every file on disk under src/styles, src/ui, src/app is referenced in builder_promax.js
    const styleRefSet = new Set(styleFiles);
    const uiRefSet = new Set([...uiFiles, ...readSrcRefs]);
    const appRefSet = new Set(appFiles);

    for (const diskFile of listFilesRecursive('src/styles')) {
      assert.ok(styleRefSet.has(diskFile), `Orphan stylesheet not in builder_promax.js styleFiles: ${diskFile}`);
    }
    for (const diskFile of listFilesRecursive('src/ui')) {
      assert.ok(uiRefSet.has(diskFile), `Orphan UI partial not in builder_promax.js uiFiles/readSrc: ${diskFile}`);
    }
    for (const diskFile of listFilesRecursive('src/app')) {
      assert.ok(appRefSet.has(diskFile), `Orphan app module not in builder_promax.js appFiles: ${diskFile}`);
    }
    const readSrcSet = new Set(readSrcRefs);
    for (const renpyLib of ['src/renpy_zip.js', 'src/renpy_pickle_decode.js', 'src/renpy_pickle_encode.js']) {
      assert.ok(readSrcSet.has(renpyLib), `Missing Ren'Py lib readSrc in builder_promax.js: ${renpyLib}`);
    }
  });

  it('Build Guard (Module Size Guard): each module in src/app/ stays <= 600 lines', () => {
    const MAX_LINES = 600;
    const diskAppFiles = listFilesRecursive('src/app');
    const oversized = [];
    for (const rel of diskAppFiles) {
      const lines = fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8').replace(/\r\n/g, '\n').split('\n').length;
      if (lines > MAX_LINES) oversized.push(`${rel} (${lines} lines)`);
    }
    assert.strictEqual(oversized.length, 0, `Modules exceeding ${MAX_LINES} lines: ${oversized.join(', ')}`);
  });

  it('Build Guard (Root Whitelist Guard): no unexpected scratch files in repository root', () => {
    const ALLOWED_ROOT_FILES = new Set([
      '.gitattributes',
      '.gitignore',
      'AGENTS.md',
      'LICENSE',
      'README.md',
      'builder_promax.js',
      'favicon.svg',
      'googleb849330cd4b9cc23.html',
      'index.html',
      'manifest.webmanifest',
      'package-lock.json',
      'package.json',
      'pako.min.js',
      'privacy.html',
      'robots.txt',
      'ruby_marshal.js',
      'run-server.bat',
      'server.js',
      'share.jpg',
      'sitemap.xml',
      'sw.js',
      'terms.html'
    ]);
    const unexpected = fs.readdirSync(ROOT_DIR, { withFileTypes: true })
      .filter((ent) => ent.isFile() && !ALLOWED_ROOT_FILES.has(ent.name))
      .map((ent) => ent.name);
    assert.strictEqual(unexpected.length, 0, `Unexpected root file(s) (move to scripts/, docs/, or src/): ${unexpected.join(', ')}`);
  });
};
