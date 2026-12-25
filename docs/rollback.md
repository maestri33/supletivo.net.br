# Roll back supletivo-net-br

1. Find the last healthy production CI run. Record its Git commit and the Cloudflare Worker **version ID** from the publish step. These are different identifiers. Check for a newer publication in progress before rolling back.
2. In Cloudflare, open **Workers & Pages → supletivo-net-br → Deployments**. On the confirmed healthy version, open the three-dot menu, choose **Rollback**, and confirm. This creates a deployment sending 100% of traffic to that version. From this repository, the equivalent interactive CLI command is `npx wrangler@4 rollback <WORKER_VERSION_ID>`.
3. From the repository root, run `node scripts/verify-publication.mjs <FULL_HEALTHY_GIT_SHA>`. The check requests the public version marker and the mapped routes, including the redirect with campaign parameters. Allow time for propagation and check the deployment history. For a legacy build without a version marker, verify the Worker version ID in the dashboard and check the routes that existed in that release. Its SHA cannot be confirmed through HTTP.
4. Fix or revert the faulty change through a PR before the next production push. Each main push can publish again. To repeat a release manually, select **Actions → CI — Lint & Build → Run workflow → main**. CI rebuilds and validates that commit before publication.

The public route check expects the pages from issue #21. Land the route change before enabling this workflow. A red verification step after publication calls for inspection or rollback; the step does not reverse a deployment.

[Cloudflare rollback procedure](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)
