#!/usr/bin/env bash
# Puts tested builds of main on the public downloads page:
#   desktop/release.sh <commit> <zip>...
# Each file keeps one name, so links to it never change. Runs in Actions, with GH_TOKEN and GITHUB_REPOSITORY.
set -euo pipefail
commit=$1; shift
tag=downloads
repo="repos/$GITHUB_REPOSITORY"

if ! gh api "$repo/releases/tags/$tag" > /dev/null 2>&1; then
  gh release create "$tag" --repo "$GITHUB_REPOSITORY" --target "$commit" --title 'Ninefold for Windows and Mac' \
    --notes-file desktop/release-notes.md --latest
fi
release=$(gh api "$repo/releases/tags/$tag" --jq .id)

for file in "$@"; do
  name=$(basename "$file")
  held=$(gh api "$repo/releases/$release/assets?per_page=100" --jq ".[] | select(.name == \"$name\") | \"\(.id) \(.label)\"")
  if [ -n "$held" ]; then
    # The label ends with the commit the file was built from.
    old=${held##* }
    order=$(gh api "$repo/compare/$old...$commit" --jq .status 2> /dev/null || echo unknown)
    case "$order" in
      behind|identical) echo "$name is already at $old"; continue;;
    esac
  fi
  # Uploaded whole under another name first, so the link is only ever without a file for a moment.
  gh api "$repo/releases/$release/assets?per_page=100" --jq ".[] | select(.name == \"next-$name\") | .id" |
    while read -r id; do gh api -X DELETE "$repo/releases/assets/$id"; done
  cp "$file" "next-$name"
  gh release upload "$tag" "next-$name" --repo "$GITHUB_REPOSITORY"
  rm "next-$name"
  next=$(gh api "$repo/releases/$release/assets?per_page=100" --jq ".[] | select(.name == \"next-$name\") | .id")
  if [ -n "$held" ]; then gh api -X DELETE "$repo/releases/assets/${held%% *}"; fi
  gh api -X PATCH "$repo/releases/assets/$next" -f name="$name" -f label="$name ${commit:0:7}" > /dev/null
  echo "$name is now at ${commit:0:7}"
done

gh release edit "$tag" --repo "$GITHUB_REPOSITORY" --notes-file desktop/release-notes.md --latest > /dev/null
echo "Published at https://github.com/$GITHUB_REPOSITORY/releases/tag/$tag" >> "${GITHUB_STEP_SUMMARY:-/dev/stdout}"
