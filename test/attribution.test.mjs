import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { captureAttribution } from '../src/lib/attribution.ts';

let cookies;
let values;
beforeEach(() => {
  cookies = new Map();
  values = new Map();
  globalThis.location = new URL('https://supletivo.net.br/');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  } });
  globalThis.document = {
    get cookie() { return Array.from(cookies, pair => pair.join('=')).join('; '); },
    set cookie(line) { const [key, value] = line.split(';')[0].split('='); cookies.set(key, value); },
  };
});

test('explicit URL referral replaces the shared referral and survives a clean visit', () => {
  cookies.set('sb_ref', 'from-www');
  assert.deepEqual(captureAttribution(''), { ref: 'from-www' });
  captureAttribution('?ref=partner:@-2');
  assert.equal(captureAttribution('').ref, 'partner:@-2');
  assert.equal(decodeURIComponent(cookies.get('sb_ref')), 'partner:@-2');
});

test('invalid URL and stored referrals are ignored', () => {
  cookies.set('sb_ref', 'bad%20value');
  for (const ref of ['bad%2Fvalue', 'a'.repeat(65), '%20abc']) {
    assert.deepEqual(captureAttribution('?ref=' + ref), {});
  }
  assert.equal(values.size, 0);
});

test('first campaign survives later visits, including when only shared cookies remain', () => {
  captureAttribution('?utm_source=x&fbclid=abc&email=private&cpf=private');
  values.clear();
  assert.deepEqual(captureAttribution('?utm_source=y'), { utm_source: 'x', fbclid: 'abc' });
  assert.deepEqual(captureAttribution(''), { utm_source: 'x', fbclid: 'abc' });
  assert.ok(!decodeURIComponent(cookies.get('supletivo.attr')).includes('private'));
});
