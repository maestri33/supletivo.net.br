// Confirms a rollback took effect: /version.json must report the earlier commit, and when both builds share a commit the route check must also pass.
// With "none" or "unknown" it waits for the failed commit to go away and for a 200 on the home page.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readLiveCommit } from './live-commit.mjs';

const [origin, failed, expected] = process.argv.slice(2);
if (!origin || !/^[a-f0-9]{40}$/.test(failed ?? '') || !expected) {
  console.error('Usage: node scripts/confirm-rollback.mjs <origin> <failed-commit> <expected-commit|none|unknown>');
  process.exit(2);
}

const attempts = Number(process.env.CONFIRM_ATTEMPTS ?? 6);
const delay = Number(process.env.CONFIRM_DELAY_MS ?? 10000);
const exact = /^[a-f0-9]{40}$/.test(expected);
const describe = (live) => (live === 'none' ? 'no version marker' : live);
const verifyScript = fileURLToPath(new URL('./verify-publication.mjs', import.meta.url));

// Returns why the home page does not count as up, or '' when it answers 200.
const readHomeProblem = async (site) => {
  try {
    const { status } = await fetch(new URL('/', site), { signal: AbortSignal.timeout(10000) });
    return status === 200 ? '' : 'answers ' + status + ', expected 200';
  } catch (error) {
    return 'did not answer (' + error.message + ')';
  }
};

let live = 'unreachable';
let detail = '';
let cause = '';
for (let attempt = 1; attempt <= attempts; attempt++) {
  detail = '';
  cause = '';
  try {
    live = await readLiveCommit(origin);
    const recovered = exact ? live === expected : live !== failed;
    if (recovered && expected === failed) {
      // The commit alone proves nothing when both builds come from the same commit.
      const check = spawnSync(process.execPath, [verifyScript, expected, origin], { encoding: 'utf8' });
      if (check.status === 0) {
        console.log('Rolled back. ' + origin + ' reports build ' + live + ' and passes the same route check as a publication.');
        process.exit(0);
      }
      detail = ' The site reports build ' + live + ' but fails the route check: ' + (check.stderr.match(/^\w*Error.*$/m)?.[0] ?? 'see the log') + '.';
      cause = 'routes';
    } else if (recovered && !exact && (cause = await readHomeProblem(origin))) {
      detail = ' /version.json no longer reports the failed build, but ' + origin + '/ ' + cause + '.';
      cause = 'home';
    } else if (recovered) {
      console.log('Rolled back. ' + origin + '/version.json now reports: ' + describe(live) + '.');
      if (!exact) console.log('The earlier build could not be identified. Checked: build ' + failed + ' is gone from /version.json and / answers 200.');
      process.exit(0);
    }
  } catch (error) {
    live = 'unreachable (' + error.message + ')';
  }
  if (attempt < attempts) await new Promise((resolve) => setTimeout(resolve, delay));
}

const expectedMarker = exact ? expected : 'anything except ' + failed;
const routeRequirement = expected === failed ? ' and a passing route check' : '';
console.error(
  '::error::The rollback is not confirmed. ' + origin + '/version.json reports: ' + describe(live) +
  '. Expected: ' + expectedMarker + routeRequirement + '.' + detail +
  (cause === 'routes'
    ? ' The earlier and the failed build share this commit, so the pages decide which one is live.'
    : cause === 'home'
      ? ''
      : ' The failed build ' + failed + ' may still be live.') +
  ' Check Deployments in Cloudflare and follow docs/rollback.md now.',
);
process.exit(1);
