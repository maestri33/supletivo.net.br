import assert from 'node:assert/strict';

const [commit, origin = 'https://supletivo.net.br'] = process.argv.slice(2);
assert.match(commit ?? '', /^[a-f0-9]{40}$/, 'Expected the full Git commit SHA');

async function check(path, status) {
  const url = new URL(path, origin);
  const response = await fetch(url, {
    redirect: 'manual',
    headers: { 'cache-control': 'no-cache' },
    signal: AbortSignal.timeout(10000),
  });
  assert.equal(response.status, status, path + ' returned ' + response.status + ', expected ' + status);
  console.log(response.status, path);
  return response;
}

const version = await check('/version.json?commit=' + commit, 200);
const live = (await version.json()).commit;
assert.equal(live, commit, 'Public build commit mismatch: live ' + live + ', expected ' + commit);

for (const path of [
  '/', '/ensino-fundamental/', '/terminar-ensino-medio/', '/eja-a-distancia/',
  '/supletivo-online/', '/privacidade/', '/termos/', '/sitemap.xml', '/robots.txt',
]) {
  const response = await check(path, 200);
  await response.body?.cancel();
}

const query = '?ref=abc&utm_source=x';
const alias = await check('/supletivo-ensino-fundamental/' + query, 301);
const target = new URL(alias.headers.get('location'), origin);
assert.equal(target.href, new URL('/ensino-fundamental/' + query, origin).href);
await (await check(target.href, 200)).body?.cancel();
console.log('Verified public build', commit);
