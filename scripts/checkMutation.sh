#!/bin/sh
# Runs the mutation tests on the files of domain/ and use-cases/ and the hooks of ui/ that the work changes: the
# commits of the branch, and what is not committed yet, so `pnpm verify` judges a session before its first commit.
# A changed spec counts as a change to the file it covers, so a weakened test is caught too.
# Usage: checkMutation.sh [base ref], run from the app's folder. `pnpm test:mutation` runs every file instead.
# checkMutation.sh --base [base ref] runs nothing: it prints the commit the work is compared with, or nothing
# when every file would run. checkAll.sh asks, as the same files judged from another commit are another run.
ONLY_BASE=''
if [ "$1" = --base ]; then
  ONLY_BASE=yes
  shift
fi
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

if [ -n "$ONLY_BASE" ]; then
  [ -z "$BASE" ] || git merge-base "$BASE" HEAD
  exit
fi
if [ -z "$BASE" ]; then
  # Nothing to compare with, as in a repository with no commit yet: every file runs, so nothing is skipped.
  echo 'Mutation tests: no base branch found (origin/main, main), so every file runs.'
  exec pnpm exec stryker run
fi
FROM="$(git merge-base "$BASE" HEAD)" || exit 1

files="$(
  {
    git diff --name-only --relative "$FROM" -- 'src/domain/*.ts' 'src/use-cases/*.ts' 'src/ui/*/use[A-Z]*.ts*'
    git ls-files --others --exclude-standard -- 'src/domain/*.ts' 'src/use-cases/*.ts' 'src/ui/*/use[A-Z]*.ts*'
  } |
    grep -E '^src/(domain|use-cases)/.*\.ts$|^src/ui/(.*/)?use[A-Z][^/]*\.tsx?$' |
    sed -E 's/\.(spec|test)\.tsx?$/.ts/' | grep -v '/mocks/' |
    while IFS= read -r file; do
      # The spec of a hook can be a .tsx beside a .ts, or beside a .tsx.
      [ -f "$file" ] || file="${file}x"
      [ -f "$file" ] && printf '%s\n' "$file"
    done | sort -u | paste -sd, -
)"

if [ -z "$files" ]; then
  echo "Mutation tests: no change in domain/, use-cases/ or a hook of ui/ since $BASE."
  exit 0
fi
echo "Mutation tests on: $files"
pnpm exec stryker run --mutate "$files"
