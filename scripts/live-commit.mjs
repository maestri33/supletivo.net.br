// Reads the commit that a site reports in /version.json.
// Prints the 40-character commit, or "none" when the site has no valid version marker.
// Exits 1 when the site cannot be reached at all.
import { fileURLToPath } from 'node:url';

export async function readLiveCommit(origin) {
  const url = new URL('/version.json?t=' + Date.now(), origin);
  const response = await fetch(url, {
    headers: { 'cache-control': 'no-cache' },
    signal: AbortSignal.timeout(10000),
  });
  if (response.status !== 200) return 'none';
  try {
    const { commit } = await response.json();
    return /^[a-f0-9]{40}$/.test(commit ?? '') ? commit : 'none';
  } catch {
    return 'none';
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const origin = process.argv[2];
  if (!origin) {
    console.error('Usage: node scripts/live-commit.mjs <origin>');
    process.exit(2);
  }
  try {
    console.log(await readLiveCommit(origin));
  } catch (error) {
    console.error('Could not reach ' + origin + ': ' + error.message);
    process.exit(1);
  }
}
