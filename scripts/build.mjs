import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import './lint.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_DIRS = new Set(['node_modules', '.git', '.aistudio']);

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const requiredFiles = [
  'server.js',
  'package.json',
  'metadata.json',
  'manifest.json',
  'index.html',
  'home/index.html',
  'admin/index.html',
  'login/index.html',
  'signup/index.html'
];

for (const rel of requiredFiles) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing required project file: ${rel}`);
  }
}

const files = walk(ROOT);
const htmlFiles = files.filter((f) => f.endsWith('.html'));
const cssFiles = files.filter((f) => f.endsWith('.css'));

const missingRefs = [];
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  const dir = path.dirname(file);
  for (const m of html.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/g)) {
    const raw = m[1];
    if (/^(https?:|mailto:|tel:|data:|#|javascript:)/i.test(raw)) continue;
    const clean = raw.split('?')[0].split('#')[0];
    if (!clean) continue;
    const resolved = clean.startsWith('/') ? path.join(ROOT, clean) : path.join(dir, clean);
    if (!fs.existsSync(resolved)) {
      missingRefs.push(`${path.relative(ROOT, file)} -> ${raw}`);
    }
  }
}

for (const file of cssFiles) {
  const css = fs.readFileSync(file, 'utf8');
  let depth = 0;
  let inStr = false;
  let strCh = '';
  let inComment = false;
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    const n = css[i + 1];
    if (inComment) {
      if (c === '*' && n === '/') {
        inComment = false;
        i++;
      }
      continue;
    }
    if (inStr) {
      if (c === '\\') {
        i++;
        continue;
      }
      if (c === strCh) inStr = false;
      continue;
    }
    if (c === '/' && n === '*') {
      inComment = true;
      i++;
      continue;
    }
    if (c === '"' || c === "'") {
      inStr = true;
      strCh = c;
      continue;
    }
    if (c === '{') depth++;
    else if (c === '}') depth--;
    if (depth < 0) {
      throw new Error(`Unexpected closing brace in ${path.relative(ROOT, file)} at char ${i}`);
    }
  }
  if (depth !== 0) {
    throw new Error(`Unbalanced CSS braces in ${path.relative(ROOT, file)} (depth=${depth})`);
  }

  const dir = path.dirname(file);
  for (const m of css.matchAll(/url\(([^)]+)\)/g)) {
    const raw = m[1].trim().replace(/^["']|["']$/g, '');
    if (/^(data:|https?:|#)/i.test(raw)) continue;
    const clean = raw.split('?')[0];
    const resolved = clean.startsWith('/') ? path.join(ROOT, clean) : path.join(dir, clean);
    if (!fs.existsSync(resolved)) {
      missingRefs.push(`${path.relative(ROOT, file)} -> ${raw}`);
    }
  }
}

if (missingRefs.length) {
  throw new Error(`Broken asset/page references found:\n${missingRefs.join('\n')}`);
}

console.log(`Build verified: ${htmlFiles.length} HTML pages, ${cssFiles.length} stylesheets, and all local asset links valid.`);
