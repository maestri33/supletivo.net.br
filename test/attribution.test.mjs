import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { captureAttribution } from '../src/lib/attribution.ts';

let cookies;
let values;
let cookieLines;
beforeEach(() => {
  cookies = new Map();
  values = new Map();
  cookieLines = [];
  globalThis.location = new URL('https://supletivo.net.br/');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  } });
  globalThis.document = {
    get cookie() { return Array.from(cookies, pair => pair.join('=')).join('; '); },
    set cookie(line) { cookieLines.push(line); const [key, value] = line.split(';')[0].split('='); cookies.set(key, value); },
  };
});

const stash = (data, ts = Date.now()) => cookies.set('supletivo.attr', encodeURIComponent(JSON.stringify({ ...data, ts })));

test('explicit URL referral replaces the shared referral and survives a clean visit', () => {
  cookies.set('sb_ref', 'from-www');
  assert.deepEqual(captureAttribution(''), { ref: 'from-www' });
  captureAttribution('?ref=partner:@-2');
  assert.equal(captureAttribution('').ref, 'partner:@-2');
  assert.equal(decodeURIComponent(cookies.get('sb_ref')), 'partner:@-2');
});

test('referrals are trimmed and invalid ones are ignored, as on www', () => {
  cookies.set('sb_ref', 'bad%20value');
  for (const ref of ['bad%00value', 'a'.repeat(65), '%20', 'bad value']) {
    assert.deepEqual(captureAttribution('?ref=' + ref), {});
  }
  assert.equal(values.size, 0);
  assert.deepEqual(captureAttribution('?ref=%20abc'), { ref: 'abc' });
});

test('a new explicit referral replaces the whole stored attribution, as on www', () => {
  stash({ ref: 'a', utm_source: 'google' });
  assert.deepEqual(captureAttribution('?ref=b&utm_source=fb'), { ref: 'b', utm_source: 'fb' });
  assert.deepEqual(captureAttribution(''), { ref: 'b', utm_source: 'fb' });
});

test('a stored referral keeps the stored campaign and ignores new campaign fields, as on www', () => {
  stash({ ref: 'a', utm_source: 'google' });
  assert.deepEqual(captureAttribution('?utm_source=fb&gclid=g'), { ref: 'a', utm_source: 'google' });
  assert.equal(values.size, 0);
});

test('without a referral the latest campaign wins, as on www', () => {
  captureAttribution('?utm_source=x&fbclid=abc&email=private&cpf=private');
  assert.deepEqual(captureAttribution('?utm_source=y'), { utm_source: 'y', fbclid: 'abc' });
  assert.deepEqual(captureAttribution(''), { utm_source: 'y', fbclid: 'abc' });
  assert.ok(!decodeURIComponent(cookies.get('supletivo.attr')).includes('private'));
});

test('the stored blob wins over the shared referral cookie; the shared one fills a missing referral', () => {
  stash({ ref: 'blob' });
  cookies.set('sb_ref', 'shared');
  assert.deepEqual(captureAttribution(''), { ref: 'blob' });
  stash({ utm_source: 'x' });
  assert.deepEqual(captureAttribution(''), { utm_source: 'x', ref: 'shared' });
});

test('campaign values are kept: inner spaces, accents and long click ids, cut at 255', () => {
  const long = 'f'.repeat(130);
  const result = captureAttribution('?utm_campaign=black%20friday&utm_term=a%C3%A7%C3%A3o&fbclid=' + long + '&gclid=' + 'g'.repeat(300));
  assert.deepEqual(result, {
    utm_campaign: 'black friday', utm_term: 'ação', fbclid: long, gclid: 'g'.repeat(255),
  });
});

test('an expired sb_attribution item is deleted when read, and an unexpired one is kept', () => {
  values.set('sb_attribution', JSON.stringify({ utm_source: 'old', ts: Date.now() - 91 * 24 * 60 * 60 * 1000 }));
  assert.deepEqual(captureAttribution(''), {});
  assert.equal(values.has('sb_attribution'), false);
  values.set('sb_attribution', JSON.stringify({ utm_source: 'new', ts: Date.now() - 89 * 24 * 60 * 60 * 1000 }));
  assert.deepEqual(captureAttribution(''), { utm_source: 'new' });
  assert.equal(values.has('sb_attribution'), true);
});

test('a non-numeric timestamp keeps the stored item and returns its attribution fields', () => {
  const stored = JSON.stringify({ utm_source: 'partner', ts: true });
  values.set('sb_attribution', stored);
  assert.deepEqual(captureAttribution(''), { utm_source: 'partner' });
  assert.equal(values.get('sb_attribution'), stored);
});

test('the cookie stays under the browser limit with 7 maximum-length non-ASCII fields; storage and result keep them whole', () => {
  const long = '日'.repeat(255);
  const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'];
  const search = '?ref=abc&' + keys.map(key => key + '=' + encodeURIComponent(long)).join('&');
  const result = captureAttribution(search);
  assert.equal(result.ref, 'abc');
  for (const key of keys) assert.equal(result[key], long);
  const saved = JSON.parse(values.get('sb_attribution'));
  for (const key of keys) assert.equal(saved[key], long);
  assert.ok(cookieLines.length > 0);
  for (const line of cookieLines) assert.ok(Buffer.byteLength(line) <= 4096, 'cookie line of ' + Buffer.byteLength(line) + ' bytes');
  const cookie = JSON.parse(decodeURIComponent(cookies.get('supletivo.attr')));
  assert.equal(cookie.ref, 'abc');
  assert.equal(decodeURIComponent(cookies.get('sb_ref')), 'abc');
  // 7 campaign fields, ref and ts make 9 keys; fewer means the cookie dropped some.
  assert.ok(Object.keys(cookie).length < keys.length + 2);
});
