#!/bin/sh
# Warns when a branch changes more lines than the engineering standards allow for one pull request.
# It never fails: the limit is a prompt to split the work, or to say why it can't be split.
# Usage: checkPrSize.sh [base ref], run from the repository. The base defaults to origin/main.
BASE="${1:-origin/main}"
LIMIT=300

if ! git rev-parse --verify --quiet "$BASE" >/dev/null; then
  echo "PR size: base $BASE not found, check skipped."
  exit 0
fi

# Lockfiles and generated files are left out of the count. Binary files count as zero.
changed="$(
  git diff --numstat "$BASE...HEAD" -- . \
    ':(exclude,glob)**/*.lock' ':(exclude,glob)**/*-lock.*' ':(exclude,glob)**/*.lock.*' \
    ':(exclude,glob)**/*.g.dart' ':(exclude,glob)**/*.generated.*' ':(exclude,glob)**/generated/**' \
    ':(exclude,glob)**/dist/**' ':(exclude,glob)**/*.snap' ':(exclude,glob)**/*.svg' |
    awk '{ total += $1 + $2 } END { print total + 0 }'
)"

if [ "$changed" -le "$LIMIT" ]; then
  echo "PR size: $changed changed lines (limit $LIMIT)."
  exit 0
fi

message="$changed changed lines, over the limit of $LIMIT. Split the pull request, or say in its description why it can't be split."
if [ -n "$GITHUB_ACTIONS" ]; then
  echo "::warning title=PR size::$message"
else
  echo "⚠ PR size: $message"
fi
exit 0
