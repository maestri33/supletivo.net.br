// This postbuild check requires HTML in dist and one CSP header under /* that lists each directive once. It rejects *, 'unsafe-inline' and scheme-only sources in script-src and script-src-elem.
// It fails the build on missing hashes for executable inline scripts or <style> blocks, inline event handlers and javascript: URLs, including srcset candidates.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'parse5';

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
  if (/^(?:\/|\S+:\/\/)/.test(line)) {
    rule = line;
    continue;
  }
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
if (policyLines[0].rule !== '/*') fail(`${mode} in ${HEADERS_FILE} must be inside the /* rule. Move it under the /* line.`);

const directives = new Map();
for (const part of policy.split(';')) {
  const [directive, ...tokens] = part.trim().split(/\s+/);
  if (!directive) continue;
  const name = directive.toLowerCase();
  if (directives.has(name)) fail(`${mode} in ${HEADERS_FILE} repeats ${name}. Keep one copy of the directive.`);
  directives.set(name, tokens);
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

function* elements(node) {
  if (node.tagName) yield node;
  for (const child of node.content?.childNodes ?? node.childNodes ?? []) yield* elements(child);
}

function* pageElements(html) {
  const options = { sourceCodeLocationInfo: true };
  let hasNoscript = false;
  for (const element of elements(parse(html, options))) {
    if (element.tagName === 'noscript') hasNoscript = true;
    yield { element, fallback: false };
  }
  if (!hasNoscript) return;

  // Parse again with scripting disabled, when noscript content is markup. The attribute checks and the style hash check apply to that markup, in the head and the body.
  for (const element of elements(parse(html, { ...options, scriptingEnabled: false }))) {
    yield { element, fallback: true };
  }
}

const HTML_NAMESPACE = 'http://www.w3.org/1999/xhtml';
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const XLINK_NAMESPACE = 'http://www.w3.org/1999/xlink';

// JSON data blocks (type="application/json" or "application/ld+json") do not execute and script-src does not govern them.
const dataBlock = /^application\/(ld\+)?json$/i;

// Only HTML and SVG scripts execute. A script with src (HTML) or href / xlink:href (SVG) is external and has no inline body to hash.
function needsScriptHash({ attrs, namespaceURI }) {
  if (namespaceURI !== HTML_NAMESPACE && namespaceURI !== SVG_NAMESPACE) return false;
  if (attrs.some(({ name, namespace, value }) => name === 'type' && !namespace && dataBlock.test(value.trim()))) return false;
  if (namespaceURI === SVG_NAMESPACE) {
    return !attrs.some(({ name, namespace }) => name === 'href' && (!namespace || namespace === XLINK_NAMESPACE));
  }
  return !attrs.some(({ name }) => name === 'src');
}
const urlAttributes = new Set(['href', 'xlink:href', 'src', 'action', 'formaction', 'poster', 'cite', 'background']);
const isJavascriptUrl = (url) => /^[\u0000-\u0020]*javascript:/i.test(url.replace(/[\t\n\r]/g, ''));

function* srcsetUrls(input) {
  const space = /[\t\n\f\r ]/;
  let pos = 0;
  while (pos < input.length) {
    while (pos < input.length && (space.test(input[pos]) || input[pos] === ',')) pos++;
    const start = pos;
    while (pos < input.length && !space.test(input[pos])) pos++;
    const url = input.slice(start, pos);
    if (!url) break;
    yield url.replace(/,+$/, '');
    if (url.endsWith(',')) continue;

    // A comma separates descriptors from the next candidate unless it is inside parentheses.
    let inParens = false;
    while (pos < input.length) {
      const char = input[pos++];
      if (char === '(') inParens = true;
      if (char === ')') inParens = false;
      if (char === ',' && !inParens) break;
    }
  }
}

const files = htmlFiles(DIST);
if (!files.length) fail(`${DIST}/ contains no HTML files. Run \`astro build\` again and check its output.`);
const problems = new Set();
for (const file of files) {
  for (const { element, fallback } of pageElements(readFileSync(file, 'utf8'))) {
    const { tagName: tag, attrs } = element;
    const where = `${file}:${element.sourceCodeLocation?.startLine ?? 1}`;
    for (const { name, prefix, value } of attrs) {
      const attribute = prefix ? `${prefix}:${name}` : name;
      if (/^on[a-z]+$/.test(attribute)) problems.add(`${where}: <${tag}> has the inline event handler ${attribute}. Remove it from the markup.`);
      const isSrcset = attribute === 'srcset' && (tag === 'img' || tag === 'source');
      const isUrl = urlAttributes.has(attribute) || (tag === 'object' && attribute === 'data');
      if ((isUrl && isJavascriptUrl(value)) || (isSrcset && [...srcsetUrls(value)].some(isJavascriptUrl))) {
        problems.add(`${where}: <${tag}> has a javascript: URL in ${attribute}. Remove it from the markup.`);
      }
    }

    if (tag !== 'style' && tag !== 'script') continue;
    if (fallback && tag !== 'style') continue;
    if (tag === 'script' && !needsScriptHash(element)) continue;
    const directive = tag === 'script' ? scriptDirective : styleDirective;
    const body = element.childNodes.filter((node) => node.nodeName === '#text').map((node) => node.value).join('');
    const hash = sha256(body);
    if (!directive.tokens.includes(hash)) {
      problems.add(`${where}: inline ${tag} has no hash in ${directive.name}. Add ${hash} to ${directive.name} in ${HEADERS_FILE}.`);
    }
  }
}

if (problems.size > 0) {
  console.error(`check-headers: CSP or markup checks failed for pages in ${DIST}.`);
  for (const line of problems) console.error(`  ${line}`);
  process.exit(1);
}
console.log(
  `check-headers: ${mode} found. Every executable inline script and every inline <style> block in ${DIST} has its SHA-256 hash in the policy.`,
);
