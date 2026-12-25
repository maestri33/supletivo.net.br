// Checks that a rollback took effect: the public /version.json must stop reporting the failed build.
// Usage: node scripts/confirm-rollback.mjs <origin> <failed-commit> <expected-commit|none|unknown>
// With a 40-character expected commit, the site must report exactly that commit AND pass
// scripts/verify-publication.mjs for it, so a failed and an earlier build built from the same commit
// are told apart by their pages (for example a missing /termos/), not only by the commit.
// With "none" or "unknown" (the earlier build had no version marker, or it could not be read),
// the site only has to stop reporting the failed commit.
// Env: CONFIRM_ATTEMPTS (default 6) and CONFIRM_DELAY_MS (default 10000) set the polling.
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

let live = 'unreachable';
let detail = '';
for (let attempt = 1; attempt <= attempts; attempt++) {
  try {
    live = await readLiveCommit(origin);
    const recovered = exact ? live === expected : live !== failed;
    if (recovered && exact) {
      // The commit alone proves nothing when both builds come from the same commit.
      const check = spawnSync(process.execPath, [verifyScript, expected, origin], { encoding: 'utf8' });
      if (check.status === 0) {
        console.log('Rolled back. ' + origin + ' reports build ' + live + ' and passes the same route check as a publication.');
        process.exit(0);
      }
      detail = ' The site reports build ' + live + ' but fails the route check: ' + (check.stderr.match(/^\w*Error.*$/m)?.[0] ?? 'see the log') + '.';
    } else if (recovered) {
      console.log('Rolled back. ' + origin + '/version.json now reports: ' + describe(live) + '.');
      console.log('The earlier build could not be identified, so only the removal of the failed build ' + failed + ' was checked.');
      process.exit(0);
    }
  } catch (error) {
    live = 'unreachable (' + error.message + ')';
  }
  if (attempt < attempts) await new Promise((resolve) => setTimeout(resolve, delay));
}

console.error(
  '::error::The rollback is not confirmed. ' + origin + '/version.json reports: ' + describe(live) +
  '. Expected: ' + (exact ? expected + ' and a passing route check' : 'anything except ' + failed) + '.' + detail +
  ' The failed build ' + failed + ' may still be live. Check Deployments in Cloudflare and follow docs/rollback.md now.',
);
process.exit(1);
