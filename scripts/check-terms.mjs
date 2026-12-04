#!/usr/bin/env node
/**
 * Checks that terms which must never be published do not appear in the
 * build output (dist/) or in any file that would be committed.
 *
 * The terms are NOT in this repository. They come from:
 *   - the FORBIDDEN_TERMS environment variable (comma-separated), or
 *   - the local file .forbidden-terms (one term per line, # for comments),
 *     which is listed in .gitignore.
 *
 * Matching is case-insensitive and on substrings.
 * Exit code 1 if any term is found (or if no terms are configured).
 *
 * Usage: npm run check:terms   (run after npm run build)
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(import.meta.url), '../..');
const TERMS_FILE = join(ROOT, '.forbidden-terms');
const BINARY = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif', '.ico', '.woff', '.woff2']);

function loadTerms() {
  if (process.env.FORBIDDEN_TERMS) {
    return process.env.FORBIDDEN_TERMS.split(',');
  }
  if (existsSync(TERMS_FILE)) {
    return readFileSync(TERMS_FILE, 'utf8')
      .split('\n')
      .map((line) => line.replace(/#.*/, ''));
  }
  return [];
}

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...walk(path));
    else out.push(path);
  }
  return out;
}

/** Files that git would commit: tracked plus untracked-but-not-ignored. */
function repoFiles() {
  const list = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  return list
    .split('\0')
    .filter(Boolean)
    .map((f) => join(ROOT, f))
    .filter((f) => existsSync(f));
}

const terms = loadTerms()
  .map((t) => t.trim())
  .filter(Boolean)
  .map((t) => t.toLowerCase());

if (!terms.length) {
  console.error('check-terms: no terms configured. Set FORBIDDEN_TERMS or create .forbidden-terms.');
  process.exit(1);
}

const distDir = join(ROOT, 'dist');
if (!existsSync(distDir)) {
  console.error('check-terms: dist/ not found. Run npm run build first.');
  process.exit(1);
}

const files = [...new Set([...walk(distDir), ...repoFiles()])].filter(
  (f) => !BINARY.has(extname(f).toLowerCase()),
);

let hits = 0;
for (const file of files) {
  const rel = relative(ROOT, file);
  // The file name counts too.
  const lines = [rel, ...readFileSync(file, 'utf8').split('\n')];
  lines.forEach((line, i) => {
    const lower = line.toLowerCase();
    terms.forEach((term, t) => {
      if (lower.includes(term)) {
        hits++;
        // Report the term by position only, so the output does not repeat it.
        console.log(`  ${rel}${i === 0 ? ' (file name)' : `:${i}`}  term #${t + 1}`);
      }
    });
  });
}

if (hits) {
  console.error(`check-terms: ${hits} match(es) in ${files.length} files.`);
  process.exit(1);
}
console.log(`check-terms: OK — ${terms.length} terms, ${files.length} files, no matches.`);
