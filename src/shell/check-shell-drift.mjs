#!/usr/bin/env node
// Drift check for vendored copies of the shared shell (shell/ in EU-Meshcore-Analyzer/Branding).
//
// A site vendors shell/ as a folder and keeps a shell.lock.json next to it with the sha256 of
// every file at the time of copying. This script has two jobs:
//
//   node scripts/check-shell-drift.mjs --write-lock <copy-dir>
//     Write <copy-dir>/shell.lock.json from the files in shell/ here (run after copying).
//
//   node scripts/check-shell-drift.mjs <copy-dir> [<copy-dir> ...]
//     For every copy: compare its files with its lock (local edits) and its lock with shell/
//     here (upstream changes). Exit 1 on any difference.
//
//   node scripts/check-shell-drift.mjs --self <copy-dir>
//     Only compare the copy with its own lock, for a site's CI without this repo checked out.
//
// fonts.css is not part of the lock: it holds the font path, which differs per site.
// No dependencies, Node 20 or newer.
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile, stat } from 'node:fs/promises';
import { join, relative, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
export const SHELL_DIR = resolve(HERE, '..', 'shell');
export const LOCK_NAME = 'shell.lock.json';
const SKIP = new Set(['fonts.css', 'README.md', LOCK_NAME]);

async function walk(dir, base = dir) {
  const out = [];
  for (const name of await readdir(dir)) {
    const p = join(dir, name);
    const s = await stat(p);
    if (s.isDirectory()) out.push(...(await walk(p, base)));
    else if (!SKIP.has(name) && !name.startsWith('.')) out.push(relative(base, p).split('\\').join('/'));
  }
  return out.sort();
}

export async function hashes(dir) {
  const out = {};
  for (const rel of await walk(dir)) out[rel] = createHash('sha256').update(await readFile(join(dir, rel))).digest('hex');
  return out;
}

async function gitHead() {
  // `git rev-parse` also works in a worktree, where .git is a file, not a folder.
  try {
    const { execFileSync } = await import('node:child_process');
    return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: resolve(HERE, '..'), encoding: 'utf8' }).trim();
  } catch { /* no git on PATH: fall back to reading .git */ }
  try {
    const head = (await readFile(resolve(HERE, '..', '.git', 'HEAD'), 'utf8')).trim();
    if (!head.startsWith('ref:')) return head;
    return (await readFile(resolve(HERE, '..', '.git', head.slice(5).trim()), 'utf8')).trim();
  } catch {
    return 'unknown';
  }
}

export async function writeLock(copyDir, sourceDir = SHELL_DIR) {
  const lock = { source: 'EU-Meshcore-Analyzer/Branding/shell', commit: await gitHead(), written: new Date().toISOString().slice(0, 10), files: await hashes(sourceDir) };
  await writeFile(join(copyDir, LOCK_NAME), JSON.stringify(lock, null, 2) + '\n');
  return lock;
}

/** Compare two hash maps. Returns { changed, missing, extra } relative to `expected`. */
export function diff(expected, actual) {
  const changed = [], missing = [], extra = [];
  for (const [f, h] of Object.entries(expected)) {
    if (!(f in actual)) missing.push(f);
    else if (actual[f] !== h) changed.push(f);
  }
  for (const f of Object.keys(actual)) if (!(f in expected)) extra.push(f);
  return { changed, missing, extra };
}

function report(label, d) {
  const lines = [];
  for (const f of d.changed) lines.push(`  changed  ${f}`);
  for (const f of d.missing) lines.push(`  missing  ${f}`);
  for (const f of d.extra) lines.push(`  extra    ${f}`);
  if (lines.length) console.log(`${label}\n${lines.join('\n')}`);
  return lines.length;
}

export async function checkCopy(copyDir, { self = false, sourceDir = SHELL_DIR } = {}) {
  let lock;
  try {
    lock = JSON.parse(await readFile(join(copyDir, LOCK_NAME), 'utf8'));
  } catch {
    console.log(`${copyDir}: no ${LOCK_NAME} (run --write-lock first)`);
    return 1;
  }
  // A site may keep its own files (fonts, logo) next to the copy; only edits and removals count.
  let problems = report(`${copyDir}: differs from its lock (local edits)`, { ...diff(lock.files, await hashes(copyDir)), extra: [] });
  if (!self) problems += report(`${copyDir}: lock is behind shell/ here (update the copy and rewrite the lock)`, diff(await hashes(sourceDir), lock.files));
  if (!problems) console.log(`${copyDir}: ok (lock from ${lock.commit.slice(0, 7)}, ${lock.written})`);
  return problems;
}

async function main(argv) {
  const args = argv.filter((a) => !a.startsWith('--'));
  const self = argv.includes('--self');
  if (argv.includes('--write-lock')) {
    for (const dir of args) {
      const lock = await writeLock(resolve(dir));
      console.log(`${dir}/${LOCK_NAME}: ${Object.keys(lock.files).length} files from ${lock.commit.slice(0, 7)}`);
    }
    return 0;
  }
  if (!args.length) {
    console.log('usage: check-shell-drift.mjs [--self] <copy-dir> ...  |  --write-lock <copy-dir> ...');
    return 2;
  }
  let problems = 0;
  for (const dir of args) problems += await checkCopy(resolve(dir), { self });
  return problems ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(await main(process.argv.slice(2)));
