#!/usr/bin/env bash
set -euo pipefail

script="$PWD/ops/release.sh"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cd "$tmp"
export RUNNER_TEMP="$tmp" GITHUB_OUTPUT="$tmp/output"
git init -q
git config user.name Test
git config user.email ci@example.invalid

# Simulate GitHub tagging the exact commit and keeping the published assets.
gh() {
  [[ $1 == release ]]
  case $2 in
    create)
      [[ $6 == --target && $7 == "$(git rev-parse HEAD)" ]]
      sha256sum --check "$5"
      git tag "$3" "$7" ;;
    view) git rev-parse --verify "$3" >/dev/null ;;
    *) return 1 ;;
  esac
}
export -f gh

publish() {
  git commit -qm test --allow-empty
  echo package > one-last-note.tar.gz
  bash "$script"
  grep -Fxq "tag=$1" output
}
publish v0.1.0
bash "$script"
test "$(git tag)" = v0.1.0
git tag v0.9.0
publish v0.10.0
git checkout -q v0.1.0
if bash "$script"; then
  echo 'Expected an obsolete release to be rejected' >&2
  exit 1
fi
