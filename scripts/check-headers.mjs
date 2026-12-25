// After astro build, reject missing inline hashes, inline event handlers, and script sources containing * or 'unsafe-inline' tokens.
// Browsers report inline violations in Report-Only mode and block them when the policy enforces.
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

// The file must contain exactly one policy header.
const policyLines = readFileSync(HEADERS_FILE, 'utf8')
  .split('\n')
  .map((line) => line.trim())
  .flatMap((line) => {
    const name = POLICY_HEADERS.find((header) => line.toLowerCase().startsWith(`${header.toLowerCase()}:`));
    return name ? [{ name, value: line.slice(name.length + 1) }] : [];
  });
if (policyLines.length !== 1) {
  fail(
    `${HEADERS_FILE} must have exactly one of ${POLICY_HEADERS.join(' or ')}, found ${policyLines.length}` +
      (policyLines.length > 0 ? `: ${policyLines.map((line) => line.name).join(', ')}` : ''),
  );
}
const [{ name: mode, value: policy }] = policyLines;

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

// A script directive that allows any script or any inline script makes the hashes pointless.
for (const name of ['script-src-elem', 'script-src']) {
  for (const token of directives.get(name) ?? []) {
    if (token === '*' || token.toLowerCase() === "'unsafe-inline'") {
      fail(`${name} in ${HEADERS_FILE} contains ${token}, which allows scripts that have no hash.`);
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

const problems = [];
for (const file of htmlFiles(DIST)) {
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
  // Report-Only reports inline event handlers such as onclick. An enforcing policy blocks them.
  const markup = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
  for (const [, tag, attrs] of markup.matchAll(new RegExp(String.raw`<([a-zA-Z][^\s>/]*)${ATTRIBUTES}>`, 'g'))) {
    for (const attribute of attributeNames(attrs).keys()) {
      if (/^on[a-z]+$/.test(attribute)) problems.push(`${file}: <${tag}> has the inline event handler ${attribute}. Remove it from the markup.`);
    }
  }
}

if (problems.length > 0) {
  console.error(`check-headers: the ${mode} of ${HEADERS_FILE} does not cover the built pages.`);
  for (const line of problems) console.error(`  ${line}`);
  process.exit(1);
}
console.log(
  `check-headers: ${mode} found. Every executable inline script and every inline style in ${DIST} has a hash in ${scriptDirective.name} or ${styleDirective.name}.`,
);
