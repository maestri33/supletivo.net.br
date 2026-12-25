# Roll back supletivo-net-br

Use this when the step **Verify the public commit and routes** is red after a publication. The workflow does not roll back by itself: a red step calls for inspection or rollback, and the step does not reverse a deployment.

**Do not merge or push to `main` until step 4.** Any push to `main` publishes again and overwrites the rollback.

1. Find the version to return to.
   - Open **GitHub → Actions → "CI — Lint & Build"** and pick the latest run on `main` that is green in every step, including **Verify the public commit and routes**. That run is the last healthy one: the same check passed against the public site. Its full Git commit SHA is shown on the run page.
   - If a run is still in progress (yellow dot), wait until it finishes, or cancel it, before step 2. A run that finishes later publishes its own build and overwrites the rollback.
   - Open the job **publish / deploy**, then the step **Publish the verified build**. Copy the Worker **version ID** from its log (wrangler prints it on a line that starts with `Current Version ID:`; confirm on screen that the line is in the Actions log). The Git commit and the version ID are different identifiers.
   - If that line is missing, list recent versions with `npx wrangler@4 versions list` from the repository root and pick the one uploaded by that run (confirm on screen which one it is; the list does not show the Git commit).
2. In Cloudflare, open **Workers & Pages → supletivo-net-br → Deployments**. On the healthy version, open the three-dot menu, choose **Rollback**, and confirm. This creates a deployment that sends 100% of traffic to that version. From the repository root, the CLI equivalent is `npx wrangler@4 rollback <WORKER_VERSION_ID> --message "<reason>"`; with `--message` it skips the confirmation prompts. Confirm on screen that **Deployments** now lists the version you chose at 100%. **Do not merge to `main`.**
3. From the repository root, run `node scripts/verify-publication.mjs <FULL_HEALTHY_GIT_SHA>`. It needs Node 22 (the version CI uses). It requests `/version.json`, the pages in the script, `/sitemap.xml`, `/robots.txt` and the redirect with campaign parameters.
   - Done when the last line is `Verified public build <FULL_HEALTHY_GIT_SHA>` and the exit code is 0.
   - On failure it stops at the first check that fails and prints it, for example `/version.json?commit=<sha> returned 404` or `Public build commit mismatch`, with exit code 1. CI repeats the check 5 times, 10 seconds apart. Do the same: wait 1 minute, run it once more, then escalate.
   - For a legacy build without `dist/version.json`, the script fails at its first check, as expected, because that build has no version marker and its SHA cannot be confirmed through HTTP. Confirm the version ID on the **Deployments** screen, then open `https://supletivo.net.br/` and the pages listed in `scripts/verify-publication.mjs`, and expect each to answer 200.
4. Fix or revert the faulty change through a PR before the next production push. Each main push can publish again. To repeat a release manually, select **Actions → CI — Lint & Build → Run workflow → main**. CI rebuilds and validates that commit before publication.

[Cloudflare rollback procedure](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)
