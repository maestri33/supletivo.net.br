// This postbuild check fails the build if dist has no HTML or the single CSP header is outside the /* rule.
// It checks hashes for executable inline scripts and <style> blocks, and rejects inline handlers and javascript: URLs.
// It also rejects *, 'unsafe-inline' and scheme-only sources in script-src and script-src-elem.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist';
const HEADERS_FILE = 'public/_headers';
const POLICY_HEADERS = ['Content-Security-Policy', 'Content-Security-Policy-Report-Only'];

function fail(message) {
  console.error(`check-headers: ${message}`);
  process.exit(1);
}

function htmlFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return htmlFiles(path);
    return name.endsWith('.html') ? [path] : [];
  });
}

const sha256 = (text) => `'sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}'`;

if (!existsSync(HEADERS_FILE)) fail(`${HEADERS_FILE} not found. Run from the repository root.`);
if (!existsSync(DIST)) fail(`${DIST}/ not found. Run \`astro build\` first.`);

const policyLines = [];
let rule;
for (const rawLine of readFileSync(HEADERS_FILE, 'utf8').split('\n')) {
  const line = rawLine.trim();
  if (!line || line.startsWith('#')) continue;
  if (!/^[ \t]/.test(rawLine)) rule = line;
  const name = POLICY_HEADERS.find((header) => line.toLowerCase().startsWith(`${header.toLowerCase()}:`));
  if (name) policyLines.push({ name, value: line.slice(name.length + 1), rule });
}
if (policyLines.length !== 1) {
  fail(
    `${HEADERS_FILE} must have exactly one of ${POLICY_HEADERS.join(' or ')}, found ${policyLines.length}` +
      (policyLines.length > 0 ? `: ${policyLines.map((line) => line.name).join(', ')}` : ''),
  );
}
const [{ name: mode, value: policy }] = policyLines;
if (policyLines[0].rule !== '/*') fail(`${mode} in ${HEADERS_FILE} must be inside the /* rule.`);

const directives = new Map();
for (const part of policy.split(';')) {
  const [directive, ...tokens] = part.trim().split(/\s+/);
  if (directive) directives.set(directive.toLowerCase(), tokens);
}

// The directive that governs each kind of block, as the browser picks it: the specific one, then the broader one.
function governing(names) {
  const found = names.find((name) => directives.has(name));
  return found ? { name: found, tokens: directives.get(found) } : null;
}
const scriptDirective = governing(['script-src-elem', 'script-src', 'default-src']);
const styleDirective = governing(['style-src-elem', 'style-src', 'default-src']);
if (!scriptDirective) fail(`the ${mode} of ${HEADERS_FILE} has no script-src, script-src-elem or default-src.`);
if (!styleDirective) fail(`the ${mode} of ${HEADERS_FILE} has no style-src, style-src-elem or default-src.`);

for (const name of ['script-src-elem', 'script-src']) {
  for (const token of directives.get(name) ?? []) {
    if (token === '*' || token.toLowerCase() === "'unsafe-inline'" || /^[a-z][a-z0-9+.-]*:$/i.test(token)) {
      fail(`${name} in ${HEADERS_FILE} contains ${token}. Remove it. Use 'self', hashes or named hosts for scripts.`);
    }
  }
}

const ATTRIBUTES = String.raw`((?:"[^"]*"|'[^']*'|[^'">])*)`;
const attributeNames = (attrs) => {
  const names = new Map();
  for (const match of attrs.matchAll(/([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) {
    names.set(match[1].toLowerCase(), match[2] ?? match[3] ?? match[4] ?? '');
  }
  return names;
};

const blocks = [
  { name: 'script', re: new RegExp(String.raw`<script\b${ATTRIBUTES}>([\s\S]*?)</script\s*>`, 'gi'), directive: scriptDirective },
  { name: 'style', re: new RegExp(String.raw`<style\b${ATTRIBUTES}>([\s\S]*?)</style\s*>`, 'gi'), directive: styleDirective },
];
// JSON data blocks (type="application/json" or "application/ld+json") do not execute and script-src does not govern them.
const dataBlock = /^application\/(ld\+)?json$/i;

const urlAttributes = new Set(['href', 'xlink:href', 'src', 'action', 'formaction', 'data', 'poster', 'cite', 'background']);
function isJavascriptUrl(value) {
  // Decode the character references that can occur in an ASCII scheme before checking its prefix.
  const decoded = value.replace(/&#(?:x([\da-f]+)|(\d+));?|&(colon|Tab|NewLine);/gi, (ref, hex, decimal, name) => {
    if (name) return { colon: ':', Tab: '\t', NewLine: '\n' }[name] ?? ref;
    const code = hex ? parseInt(hex, 16) : Number(decimal);
    return code <= 127 ? String.fromCharCode(code) : ref;
  });
  return /^[\u0000-\u0020]*javascript:/i.test(decoded.replace(/[\t\n\r]/g, ''));
}

const files = htmlFiles(DIST);
if (!files.length) fail(`${DIST}/ contains no HTML files. Run \`astro build\` first.`);
const problems = [];
for (const file of files) {
  const html = readFileSync(file, 'utf8');
  for (const { name, re, directive } of blocks) {
    for (const [, attrs, body] of html.matchAll(re)) {
      const attributes = attributeNames(attrs);
      if (name === 'script' && (attributes.has('src') || dataBlock.test((attributes.get('type') ?? '').trim()))) continue;
      const hash = sha256(body);
      if (!directive.tokens.includes(hash)) {
        problems.push(`${file}: inline ${name} ${hash} is missing. Add the hash to ${directive.name} in ${HEADERS_FILE}.`);
      }
    }
  }
  // Keep the opening tags and their attributes, but skip comments and raw text.
  const markup = html.replace(new RegExp(String.raw`<!--[\s\S]*?-->|(<(script|style|textarea|title)\b${ATTRIBUTES}>)[\s\S]*?<\/\2\s*>`, 'gi'), '$1');
  for (const [, tag, attrs] of markup.matchAll(new RegExp(String.raw`<([a-zA-Z][^\s>/]*)${ATTRIBUTES}>`, 'g'))) {
    for (const [attribute, value] of attributeNames(attrs)) {
      if (/^on[a-z]+$/.test(attribute)) problems.push(`${file}: <${tag}> has the inline event handler ${attribute}. Remove it from the markup.`);
      if (urlAttributes.has(attribute) && isJavascriptUrl(value)) {
        problems.push(`${file}: <${tag}> has a javascript: URL in ${attribute}. Remove it from the markup.`);
      }
    }
  }
}

if (problems.length > 0) {
  console.error(`check-headers: the ${mode} of ${HEADERS_FILE} does not cover the built pages.`);
  for (const line of problems) console.error(`  ${line}`);
  process.exit(1);
}
console.log(
  `check-headers: ${mode} found. Every executable inline script and every inline <style> block in ${DIST} has its SHA-256 hash in the policy.`,
);
