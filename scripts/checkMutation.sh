#!/bin/sh
# Runs the mutation tests on the files of domain/ and use-cases/ that the work changes: the commits of the
# branch, and what is not committed yet, so `pnpm verify` judges a session before its first commit.
# A changed spec counts as a change to the file it covers, so a weakened test is caught too.
# Usage: checkMutation.sh [base ref], run from the app's folder. `pnpm test:mutation` runs every file instead.
BASE="$1"

if [ -n "$BASE" ]; then
  # A base that was asked for and is missing is a misconfiguration, as in CI with a shallow clone.
  if ! git rev-parse --verify --quiet "$BASE^{commit}" >/dev/null 2>&1; then
    echo "Mutation tests: base $BASE not found."
    exit 1
  fi
else
  # No base given: the default branch of the remote, else the local one.
  for candidate in origin/HEAD origin/main origin/master main master; do
    if git rev-parse --verify --quiet "$candidate^{commit}" >/dev/null 2>&1; then
      BASE="$candidate"
      break
    fi
  done
fi

if [ -z "$BASE" ]; then
  # Nothing to compare with, as in a repository with no commit yet: every file runs, so nothing is skipped.
  echo 'Mutation tests: no base branch found (origin/main, main), so every file runs.'
  exec pnpm exec stryker run
fi
FROM="$(git merge-base "$BASE" HEAD)" || exit 1

files="$(
  {
    git diff --name-only --relative "$FROM" -- 'src/domain/*.ts' 'src/use-cases/*.ts'
    git ls-files --others --exclude-standard -- 'src/domain/*.ts' 'src/use-cases/*.ts'
  } |
    sed -E 's/\.(spec|test)\.ts$/.ts/' | grep -v '/mocks/' | sort -u |
    while IFS= read -r file; do
      [ -f "$file" ] && printf '%s\n' "$file"
    done | paste -sd, -
)"

if [ -z "$files" ]; then
  echo "Mutation tests: no change in domain/ or use-cases/ since $BASE."
  exit 0
fi
echo "Mutation tests on: $files"
pnpm exec stryker run --mutate "$files"
