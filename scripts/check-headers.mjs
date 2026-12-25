// Fails the build when an inline <script> or <style> block of a built page has no matching hash in the
// Content-Security-Policy of public/_headers. Without this check an Astro upgrade could change an inline
// script and the browser would silently stop hydrating the page.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist';
const HEADERS_FILE = 'public/_headers';

function htmlFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return htmlFiles(path);
    return name.endsWith('.html') ? [path] : [];
  });
}

const sha256 = (text) => `'sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}'`;

const csp = readFileSync(HEADERS_FILE, 'utf8')
  .split('\n')
  .map((line) => line.trim())
  .find((line) => line.startsWith('Content-Security-Policy'));
if (!csp) {
  console.error(`check-headers: no Content-Security-Policy line in ${HEADERS_FILE}`);
  process.exit(1);
}

const blocks = [
  // Executable inline scripts only: JSON data blocks (type="application/ld+json") are not governed by script-src.
  { name: 'script', re: /<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g },
  { name: 'style', re: /<style()[^>]*>([\s\S]*?)<\/style>/g },
];
const missing = [];
for (const file of htmlFiles(DIST)) {
  const html = readFileSync(file, 'utf8');
  for (const { name, re } of blocks) {
    for (const match of html.matchAll(re)) {
      const [, attrs, body] = match;
      if (name === 'script' && /type=["']application\/(ld\+)?json["']/.test(attrs)) continue;
      const hash = sha256(body);
      if (!csp.includes(hash)) missing.push(`${file}: inline ${name} ${hash}`);
    }
  }
}

if (missing.length > 0) {
  console.error('check-headers: inline blocks without a hash in the Content-Security-Policy of public/_headers:');
  for (const line of missing) console.error(`  ${line}`);
  process.exit(1);
}
console.log(`check-headers: every inline script and style in ${DIST} has a hash in ${HEADERS_FILE}`);
