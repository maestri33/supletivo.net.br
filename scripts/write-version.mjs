import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Outside this project's Git checkout, dist/version.json records "unknown" so the build can finish.
// verify-publication.mjs requires a full commit SHA.
function currentCommit() {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  try {
    if (resolve(git('rev-parse', '--show-toplevel')) !== resolve('.')) return 'unknown';
    return git('rev-parse', '--verify', 'HEAD');
  } catch {
    return 'unknown';
  }
}

const commit = currentCommit();
if (commit === 'unknown') console.warn('write-version: not a git checkout of this project, wrote commit "unknown".');
writeFileSync('dist/version.json', JSON.stringify({ commit }) + '\n');
