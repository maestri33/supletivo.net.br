# Roll back supletivo-net-br

Use this when the step **Verify the public commit and routes** is red after a publication, or when the automatic rollback below failed or did not run.

## What the workflow does by itself

1. Before publishing, it records the Worker version that is live and the build that the public site reports (`/version.json`). The log line is `Live before publishing: version '<id>', build <sha>`.
2. After publishing, it verifies the public site: 5 attempts, 10 seconds apart; if all fail it waits 60 seconds and runs 5 more. It rolls back only when both passes fail, so a network or CDN delay that clears within about two minutes does not revert a good build. A bad build stays live about two minutes longer for that reason.
3. When both passes fail it runs `wrangler rollback <recorded version> --yes` with the message `Automatic rollback: verification failed for run <run id>, commit <sha>`, then polls `/version.json` until the site reports the recorded build (or, when the earlier build had no `version.json`, until the failed build is gone). The result is written to the run summary.
4. The run stays **red on purpose** after a rollback: the new build did not pass verification. Red with `Rolled back.` in the run summary means the site is back on the earlier version; fix the change through a PR (step 4 below). Red with `The rollback did not take effect`, or with `no earlier version ... was recorded`, means the failed build may still be live: follow the manual steps below now.
5. It does not roll back when an earlier step fails (missing token, artifact mismatch, a newer commit on `main`: the log says `Not published.`) or when the publish step itself fails, because nothing new went live. Re-running an old run goes red with `Not published. A newer commit is on main.` and publishes nothing.

What it cannot do: roll back when no single live version was recorded (first publication of a Worker, or a gradual deployment with two versions; the log then has the warning `No single live version ... was found`), and it never changes bound resources (Cloudflare does not roll those back either). Cloudflare always keeps the 100 most recent versions; older ones can be deleted after 30 days, and a deleted version cannot be rolled back to. A page loaded before the rollback can still ask for assets of the newer version, which the older version may not have: [version skew](https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/#older-pages-and-rollbacks).

## Manual rollback

The workflow does not roll back by itself in the cases above. Read the failing line in the step log first; roll back if the public site serves a broken or wrong build.

**Do not merge or push to `main` until step 4.** Any push to `main` publishes again and overwrites the rollback.

1. Find the version to return to.
   - Open **GitHub → Actions → "CI: Check & Build"** and pick the latest run on `main` that is green in every step, including **Verify the public commit and routes**. That run is the last healthy one: the same check passed against the public site. The run page shows a short SHA; click it, then copy the full 40-character SHA from the commit page (confirm on screen).
   - If a run is still in progress (yellow dot), wait until it finishes before step 2. You can cancel it only before its step **Publish the verified build** starts; after that, wait for the run to end. A run that finishes later publishes its own build and overwrites the rollback.
   - Open the job **publish / deploy**, then the step **Publish the verified build**. Copy the Worker **version ID** from its log (wrangler prints it on a line that starts with `Current Version ID:`; confirm on screen that the line is in the Actions log). The Git commit and the version ID are different identifiers. Since this workflow publishes with `--message <full Git SHA>`, the version list should show the commit in its message column (confirm on screen after the first publication).
   - If that line is missing, list recent versions with `npx wrangler@4 versions list` from the repository root and pick the version whose `Created` time matches the time of that run's step **Publish the verified build**. The list shows the `Created` time and the message, not the Git commit (confirm on screen).
   - If there is no earlier green run (the first rollback after this workflow was introduced), the target is the version that was live before the first CI publication. Its version ID has to be written down before that first publication; this is tracked in issue #30. The ID is not stored in this file.
2. In Cloudflare, open **Workers & Pages → supletivo-net-br → Deployments**. On the healthy version, open the three-dot menu, choose **Rollback**, and confirm. This creates a deployment that sends 100% of traffic to that version. From the repository root, the CLI equivalent is `npx wrangler@4 rollback <WORKER_VERSION_ID> --message "<reason>"`; in a terminal it asks for confirmation (the message prompt is pre-filled by `--message`; the question "Are you sure you want to deploy this Worker Version to 100% of traffic?" still appears, answer yes). It needs `npx wrangler@4 login` or `CLOUDFLARE_API_TOKEN` in the environment. Confirm on screen that **Deployments** now lists the version you chose at 100%. **Do not merge to `main`.**
3. From the repository root, run `node scripts/verify-publication.mjs <FULL_HEALTHY_GIT_SHA>`. Use Node 22 (the version CI uses). It requests `/version.json`, the pages in the script, `/sitemap.xml`, `/robots.txt` and the redirect with campaign parameters.
   - Done when the last line is `Verified public build <FULL_HEALTHY_GIT_SHA>` and the exit code is 0.
   - On failure it stops at the first check that fails and prints it, for example `/version.json?commit=<sha> returned 404` or `Public build commit mismatch`, with exit code 1. The failure prints a Node stack trace; the message is on the `AssertionError` line. CI already retried 5 times, 10 seconds apart. Wait 1 minute, run it once more, then escalate.
   - For a legacy build without `dist/version.json`, the script fails at its first check, as expected, because that build has no version marker and its SHA cannot be confirmed through HTTP. Confirm the version ID on the **Deployments** screen, then expect 200 on `https://supletivo.net.br/`, `/sitemap.xml` and `/robots.txt`. Pages added after that release (`/termos/`, `/privacidade/`, the guides and the alias) answer 404 in a legacy build; that is correct and does not mean the rollback failed.
4. Fix or revert the faulty change through a PR, and merge it only after steps 2 and 3 are confirmed: each push to `main` publishes again. To publish the same commit again without a new commit, select **Actions → CI: Check & Build → Run workflow → main**. CI rebuilds and validates that commit before publication.

[Cloudflare rollback procedure](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)

## Test copy (proof before trusting the automatic rollback)

Status: implemented, not yet run against Cloudflare. The workflow **Test copy: publish and verify** (`deploy-test-copy.yml`, manual) calls the same `deploy.yml` job against a separate Worker. It can be deleted without touching production. What has to exist first (nothing here creates it):

- A Worker name that is not `supletivo-net-br`, for example `supletivo-net-br-test`, and its `https://<name>.<account-subdomain>.workers.dev` address. The test Worker is served from `workers.dev` only: the job generates `wrangler.test.jsonc` without the production route, and refuses any pair of name and origin that mixes production and test values.
- The repository secret `CLOUDFLARE_TEST_API_TOKEN` (permission to edit Workers scripts). Cloudflare API tokens are scoped to an account, not to one Worker (unconfirmed, check the token screen), so isolation here comes from the guards above, not from the token.
- Run it twice: first with `break_build` off (publishes a good build and records it as the earlier version), then with `break_build` on (removes `/termos/`, so verification fails twice and the rollback runs). Expected for the second run: red; log lines `Rolling back`, `Worker Version <id> has been deployed to 100% of traffic.` and, in the run summary, `Rolled back.`; the test address reports the first run's commit again.

Production runs are never pointed at the test Worker, and the test run cannot publish to `supletivo-net-br` (the guard exits with `Not published.`).
