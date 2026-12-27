#!/bin/sh
# The definition-of-done command, `pnpm verify`: typecheck, build, lint, tests, then the mutation tests on the
# changed files. The steps that share no file run side by side, and only a step that fails shows its output.
# A state that already passed is not judged twice: the run is skipped, so verify costs nothing
# when it is asked again for the same files, by a person, an agent, the pre-push hook or the end of a session.
# The states that passed are listed in the git folder that the work trees of the repository share, which no
# commit holds. CI never skips, and VERIFY_FORCE=1 runs the steps whatever the list says.
# Usage: checkAll.sh, run from the app's folder.
KEPT=50

# run_step <name> <arguments of pnpm...>: runs one step with its output kept aside, and says how it ended.
run_step() {
  step="$1"
  shift
  started="$(date +%s)"
  if pnpm "$@" >"$OUTPUT/$step" 2>&1; then
    echo "verify: $step passed ($(($(date +%s) - started))s)"
  else
    : >"$OUTPUT/$step.failed"
    echo "verify: $step failed"
    return 1
  fi
}

# Three lines of steps run side by side. Two steps stay one after the other where they can write the same
# files: the compiler's incremental files for the typecheck and the build, the coverage report for the tests.
# The mutation tests time each mutant, so they run alone, and only on code that passed the rest.
run_steps() {
  { run_step typecheck typecheck && run_step build run --if-present build; } &
  run_step lint lint &
  { run_step test test && run_step test:integration test:integration; } &
  wait
  ls "$OUTPUT"/*.failed >/dev/null 2>&1 || run_step test:mutation:changed test:mutation:changed
  failed=0
  for step in typecheck build lint test test:integration test:mutation:changed; do
    [ -f "$OUTPUT/$step.failed" ] || continue
    failed=1
    echo
    echo "--- $step failed ---"
    cat "$OUTPUT/$step"
  done
  return "$failed"
}

# Stops every process started below this script: a step is a pnpm that starts a shell that starts a tool.
stop_steps() {
  kill $(ps -A -o pid= -o ppid= | awk -v root="$$" '
    { parent[$1] = $2 }
    END {
      for (pid in parent) {
        above = pid
        while (above in parent && above != root) above = parent[above]
        if (above == root && pid != root) print pid
      }
    }') 2>/dev/null
}

# Prints one key for all that the result depends on, or fails when it cannot be told, as outside git:
# every file of the repository as it is now, committed or not, those that git ignores left out; the commit
# that the mutation tests compare with; the folder the steps run in; Node and the package manager.
# The files are read through a copy of the index, so what is staged stays as it is.
state_key() {
  [ "$(git rev-parse --is-inside-work-tree 2>/dev/null)" = true ] || return 1
  git_dir="$(git rev-parse --absolute-git-dir 2>/dev/null)" || return 1
  base="$(sh "$(dirname "$0")/checkMutation.sh" --base 2>/dev/null)" || return 1
  scratch="$git_dir/verify-index.$$"
  [ ! -f "${GIT_INDEX_FILE:-$git_dir/index}" ] || cp "${GIT_INDEX_FILE:-$git_dir/index}" "$scratch" || return 1
  tree="$(GIT_INDEX_FILE="$scratch" git add -A >/dev/null 2>&1 && GIT_INDEX_FILE="$scratch" git write-tree 2>/dev/null)"
  rm -f "$scratch" "$scratch.lock"
  [ -n "$tree" ] || return 1
  # pnpm names itself, Node and the machine to the scripts it runs.
  tools="${npm_config_user_agent:-$(node --version 2>/dev/null) pnpm $(pnpm --version 2>/dev/null)}"
  printf 'tree %s\nbase %s\nfolder %s\ntools %s\n' "$tree" "${base:-none}" "$(git rev-parse --show-prefix)" "$tools" |
    git hash-object --stdin
}

key=''
if [ -z "$CI" ]; then
  key="$(state_key)" || key=''
fi
passed="$(git rev-parse --git-common-dir 2>/dev/null)/verify-passed"

if [ -n "$key" ] && [ -z "$VERIFY_FORCE" ] && grep -qxF "$key" "$passed" 2>/dev/null; then
  echo 'verify: this exact state already passed, skipped. VERIFY_FORCE=1 pnpm verify runs it again.'
  exit 0
fi

OUTPUT="$(mktemp -d)" || exit 1
trap 'rm -rf "$OUTPUT"' EXIT
trap 'stop_steps; exit 130' INT TERM HUP
run_steps || exit 1
[ -n "$key" ] || exit 0
# A step that writes a file git does not ignore leaves a state that no step judged.
if [ "$(state_key)" != "$key" ]; then
  echo 'verify: passed, but the steps changed files that git does not ignore, so this pass is not recorded.'
  exit 0
fi
{
  grep -vxF "$key" "$passed" 2>/dev/null
  echo "$key"
} | tail -n "$KEPT" >"$passed.$$" && mv "$passed.$$" "$passed"
exit 0
