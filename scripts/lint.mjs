import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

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

const files = walk(ROOT);
const jsFiles = files.filter((f) => f.endsWith('.js') || f.endsWith('.mjs'));
const jsonFiles = files.filter((f) => f.endsWith('.json'));

for (const file of jsFiles) {
  execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
}

for (const file of jsonFiles) {
  JSON.parse(fs.readFileSync(file, 'utf8'));
}

// Validate inline scripts embedded in home-templates.js
const templatesFile = path.join(ROOT, 'assets', 'js', 'pages', 'home-templates.js');
if (fs.existsSync(templatesFile)) {
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(templatesFile, 'utf8'), sandbox);
  const routes = sandbox.window.P || {};
  for (const [route, html] of Object.entries(routes)) {
    const scripts = [...String(html).matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)];
    scripts.forEach((match, idx) => {
      const code = match[1].trim();
      if (!code) return;
      try {
        new vm.Script(code);
      } catch (err) {
        throw new Error(`Syntax error in home-templates route "${route}" script #${idx}: ${err.message}`);
      }
    });
  }
}

console.log(`Lint passed: ${jsFiles.length} JS/MJS files and ${jsonFiles.length} JSON files verified.`);
