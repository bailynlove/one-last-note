#!/usr/bin/env bash
set -euo pipefail

sha=$(git rev-parse HEAD)
latest=$(git tag --sort=-v:refname | awk '/^v[0-9]+\.[0-9]+\.[0-9]+$/ && !found { print; found=1 }')

# Retry the same release without incrementing the version or replacing its assets.
if [[ -n $latest ]]; then
  git merge-base --is-ancestor "$latest" HEAD || { echo "Not a successor of $latest" >&2; exit 1; }
  if [[ $(git rev-parse "$latest^{commit}") == "$sha" ]]; then
    gh release view "$latest" >/dev/null
    echo "tag=$latest" >> "$GITHUB_OUTPUT"
    exit 0
  fi
fi

IFS=. read -r major minor _ <<< "${latest:-v0.0.0}"
tag="$major.$((minor + 1)).0"
file="one-last-note-$tag-linux-x64.tar.gz"
mv "$RUNNER_TEMP/one-last-note.tar.gz" "$RUNNER_TEMP/$file"
(cd "$RUNNER_TEMP" && sha256sum "$file" > "$file.sha256")
gh release create "$tag" "$RUNNER_TEMP/$file" "$RUNNER_TEMP/$file.sha256" \
  --target "$sha" --title "$tag" --generate-notes
echo "tag=$tag" >> "$GITHUB_OUTPUT"
