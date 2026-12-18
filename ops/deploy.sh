#!/usr/bin/env bash
# Installed on tc as the forced command for the dedicated deployment key.
set -euo pipefail
umask 077
export PATH="/opt/one-last-note/bin:$PATH"
cd /mnt/data/workplace/one-last-note-releases
exec 9>deploy.lock
flock -n 9
previous=$(readlink -e current)
[[ -d $previous ]]

# Input: two header lines followed by the exact GitHub Release asset.
read -r tag
read -r digest
[[ $tag =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ && $digest =~ ^[0-9a-f]{64}$ ]]
stage=$(mktemp -d "$PWD/.stage.XXXXXXXX")
trap 'rm -rf "$stage"' EXIT
cat > "$stage/package"
echo "$digest  $stage/package" | sha256sum --check --status
if [[ ! -d $tag ]]; then
  mkdir "$stage/app"
  tar -xzf "$stage/package" -C "$stage/app" --no-same-owner
  test -s "$stage/app/apps/web/.next/BUILD_ID"
  echo "$digest" > "$stage/app/package.sha256"
  mv "$stage/app" "$tag"
fi
grep -Fxq "$digest" "$tag/package.sha256"

# tc's local ClamAV must be online before uploads can be processed.
timeout 5 bash -c ': </dev/tcp/127.0.0.1/3310'

# Apply additive migrations before switching any service. Never roll the DB back.
(
  cd "$tag/packages/infrastructure"
  node --env-file=/etc/one-last-note.env --import tsx src/db/migrate-cli.ts
)
switch_to() {
  ln -s "$1" "$stage/next"
  mv -Tf "$stage/next" current
}
restart() {
  sudo -n systemctl restart oln-api oln-worker oln-web oln-web-public
}
healthy() {
  curl -fs --max-time 3 http://127.0.0.1:4000/ready >/dev/null &&
    curl -fs --max-time 3 http://127.0.0.1:3000/health >/dev/null &&
    curl -fs --max-time 3 http://127.0.0.1:41615/health >/dev/null &&
    systemctl is-active --quiet oln-worker
}

switch_to "$PWD/$tag"
if restart; then
  for _ in {1..30}; do
    if healthy; then
      echo "Deployed $tag"
      exit 0
    fi
    sleep 2
  done
fi
echo "Deployment failed; restoring $previous" >&2
switch_to "$previous"
restart
exit 1
