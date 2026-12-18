# Releases and tc

Use a PR into `release` for testing, then a PR from `release` into `master` for promotion. Use a merge commit for promotion to keep the two long-lived histories connected. The pipeline also handles squash and rebase merges and hotfix PRs into `master`.

| Event | Result |
| --- | --- |
| PR opened or updated | Existing CI checks, no deployment credentials |
| PR merged into `release` | Auto-test the exact merged commit |
| PR merged into `master` | Auto-test, publish a GitHub Release with a Linux x64 package and SHA-256 checksum, then deploy the published package to tc |
| PR closed without merging, or direct push | No release or deployment |
| Manual CI run | Test and build a temporary Actions artifact only |

The release version lives in the Git tag and package name. Each new master merge that passes tests increments the minor component of the highest stable tag: `v0.1.0`, `v0.2.0`, up to `v0.10.0` and beyond. Private workspace manifests and the Chrome extension have independent versions. Only merged code is checked out for publication, never the PR head. The server does not need git or registry credentials.

## One-time setup

Before enabling deployment, verify the release gates and recovery plan in [release-checklist.md](release-checklist.md). This pipeline does not grant GA approval. Back up PostgreSQL and the object store. Verify the live endpoints use durable storage, not the development S3Mock. Confirm the old app is a working rollback target.

1. On tc, keep the existing four systemd units: `oln-api`, `oln-worker`, `oln-web` and `oln-web-public`. They must use the same unprivileged app account, Node 24+ and the pinned pnpm version. Keep production settings in `/etc/one-last-note.env`, readable by that account, never in GitHub or the package. Verify ClamAV is listening on loopback port 3310.
2. Install [ops/deploy.sh](../../ops/deploy.sh) as root-owned, executable `/opt/one-last-note/deploy.sh`. Link `/opt/one-last-note/bin` to the Node bin directory used by the units. Create `/mnt/data/workplace/one-last-note-releases` on the data volume, writable by the app account. Initially link its `current` to the existing working directory. Set `WorkingDirectory=/mnt/data/workplace/one-last-note-releases/current` in a systemd drop-in for each unit and reload systemd. Allow only the required noninteractive restart command from the script. Reinstall the script if the deployment protocol changes.
3. Authorize a **dedicated** SSH key for the app account with `restrict,command="/opt/one-last-note/deploy.sh"`. Do not use a personal SSH key. Confirm GitHub-hosted runners can reach the SSH endpoint.
4. In the GitHub `production` environment restrict deployments to `master`. Set `TC_HOST`, `TC_USER`, `TC_SSH_KEY` (dedicated private key), `TC_KNOWN_HOSTS` (verified host key entry using the alias `tc`), and optionally `TC_PORT` (default 22). The local SSH alias is not available on runners. Verify the host key independently; the workflow never learns a key on first connection.

## Retry and rollback

The GitHub Release remains published if deployment fails. Fix the prerequisite and rerun the failed job. A retry of the same release reuses the tag and package. A superseded release cannot be deployed by rerunning its job.

Deployment verifies the checksum, stages a versioned directory, checks the scanner port and applies migrations before changing `current`. Migrations must remain backward-compatible. If restart, API readiness, either web health check or worker activation fails, the script switches back to the previous directory and restarts the units. Check service health after any rollback. Database migrations are never automatically reversed.

For manual rollback, point `current` at the previous verified release, restart all four units together and verify the same health endpoints. Retain the previous package on disk; monitor space and remove older inactive directories as needed.
