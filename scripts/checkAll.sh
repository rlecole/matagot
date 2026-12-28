#!/bin/sh
# The definition-of-done command, `pnpm verify`: typecheck, build, lint, tests, then the mutation tests on the
# changed files. The steps that share no file run side by side, and only a step that fails shows its output.
# A state that already passed is not judged twice: the run is skipped, so verify costs nothing
# when it is asked again for the same files, by a person, an agent, the pre-push hook or the end of a session.
# The states that passed are listed in the git folder that the work trees of the repository share, which no
# commit holds. CI never skips, and VERIFY_FORCE=1 runs the steps whatever the list says.
# One run at a time in a folder: a second one waits for the first, then finds the state it passed.
# However a run ends, it stops every process that it started.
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
  lanes="$!"
  run_step lint lint &
  lanes="$lanes $!"
  { run_step test test && run_step test:integration test:integration; } &
  wait $lanes "$!"
  # In the background too: the shell acts on a signal while it waits, not while a step holds it.
  if ! ls "$OUTPUT"/*.failed >/dev/null 2>&1; then
    run_step test:mutation:changed test:mutation:changed &
    wait "$!"
  fi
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

# A short wait: a fifth of a second where sleep takes a fraction, as on macOS and Linux.
pause() {
  sleep 0.2 2>/dev/null || sleep 1
}

# For awk, with parent[] filled from ps: tells whether a process is below this script.
BELOW='function below(pid) { while (pid in parent && pid != root) pid = parent[pid]; return pid == root }'

# Notes once a second the process groups of the processes below this script, its own left out. pnpm gives each
# script a group of its own, and a worker that outlives its tool keeps that group when it loses its parent:
# the group is then all that still ties it to this run.
note_groups() {
  trap 'kill "$nap" 2>/dev/null; wait; exit' TERM
  while :; do
    ps -A -o pid= -o ppid= -o pgid= | awk -v root="$$" -v group="$GROUP" "$BELOW"'
      { parent[$1] = $2; of[$1] = $3 }
      END { for (pid in parent) if (of[pid] != group && below(pid)) print of[pid] }' >>"$OUTPUT/groups"
    sleep 1 &
    nap="$!"
    wait "$nap"
  done
}

# Sets `left` to the living processes that this run started. A step is a pnpm that starts a shell that starts a
# tool that starts workers, and a tool that dies leaves its workers alive under another parent. So three kinds
# count: a process below this script, a process of a group noted above, and a process of the script's own group
# that was not there when the steps started and whose parent is outside the group.
find_left() {
  ps -A -o pid= -o ppid= -o pgid= -o stat= >"$OUTPUT/processes" &
  wait "$!"
  left="$(awk -v root="$$" -v ps="$!" -v group="$GROUP" -v before=" $BEFORE " \
    -v noted=" $(sort -u "$OUTPUT/groups" 2>/dev/null | tr '\n' ' ')" "$BELOW"'
    $4 !~ /^Z/ && $1 != ps { parent[$1] = $2; of[$1] = $3 }
    END {
      # Never this script, nor what started it.
      for (pid = root; pid in parent && !(pid in above); pid = parent[pid]) above[pid]
      for (pid in parent) {
        if (pid in above) continue
        orphan = of[pid] == group && of[parent[pid]] != group && !index(before, " " pid " ")
        if (below(pid) || index(noted, " " of[pid] " ") || orphan) print pid
      }
    }' "$OUTPUT/processes")"
}

# Stops them: asks first, and after two seconds no longer asks.
stop_steps() {
  if [ -n "$watcher" ]; then
    kill "$watcher" 2>/dev/null
    wait "$watcher"
  fi
  find_left
  [ -n "$left" ] || return 0
  kill $left 2>/dev/null
  for try in 1 2 3 4 5 6 7 8 9 10; do
    pause
    find_left
    [ -n "$left" ] || return 0
  done
  kill -9 $left 2>/dev/null
}

# runs_verify <process number>: tells whether that process is a run of this script.
runs_verify() {
  case "$1" in '' | *[!0-9]*) return 1 ;; esac
  ps -o args= -p "$1" 2>/dev/null | grep -qF "${0##*/}"
}

# Waits for the run in progress in this folder, if any, then holds the folder until this run ends. Two test runs
# in one folder write the same coverage files, and one deletes those of the other. The lock is a file that names
# the process, in the git folder of the work tree: another work tree has its own. Outside git there is none.
take_turn() {
  lock="$(git rev-parse --absolute-git-dir 2>/dev/null)" || return 0
  lock="$lock/verify-running-$(git rev-parse --show-prefix | tr / _)"
  if ! echo "$$" >"$lock.$$"; then
    lock=''
    return 0
  fi
  told=''
  # A link is made in one move, and fails when the lock is there.
  until ln "$lock.$$" "$lock" 2>/dev/null; do
    holder="$(cat "$lock" 2>/dev/null)"
    if [ "$holder" != "$$" ] && runs_verify "$holder"; then
      if [ -z "$told" ]; then
        echo "verify: another run is in progress in this folder (process $holder), waiting for it to end."
        told=yes
      fi
      sleep 1
      continue
    fi
    # The run that held the lock died. Two runs that wait can both take it: the last to write keeps it.
    echo "$$" >"$lock.$$.new" && mv -f "$lock.$$.new" "$lock"
    pause
    [ "$(cat "$lock" 2>/dev/null)" != "$$" ] || break
  done
  rm -f "$lock.$$"
}

# What every end of the run goes through: a pass, a failure, a signal.
finish() {
  trap '' INT TERM HUP
  [ -z "$BEFORE" ] || stop_steps
  if [ -n "$lock" ]; then
    [ "$(cat "$lock" 2>/dev/null)" != "$$" ] || rm -f "$lock"
    rm -f "$lock.$$" "$lock.$$.new"
  fi
  rm -rf "$OUTPUT"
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

OUTPUT="$(mktemp -d)" || exit 1
BEFORE=''
watcher=''
lock=''
trap finish EXIT
trap 'exit 130' INT TERM HUP
take_turn

key=''
if [ -z "$CI" ]; then
  key="$(state_key)" || key=''
fi
passed="$(git rev-parse --git-common-dir 2>/dev/null)/verify-passed"

if [ -n "$key" ] && [ -z "$VERIFY_FORCE" ] && grep -qxF "$key" "$passed" 2>/dev/null; then
  echo 'verify: this exact state already passed, skipped. VERIFY_FORCE=1 pnpm verify runs it again.'
  exit 0
fi

GROUP="$(ps -o pgid= -p "$$" | tr -d ' ')"
BEFORE="$(ps -A -o pid= -o pgid= | awk -v group="$GROUP" '$2 == group { printf "%s ", $1 }')"
BEFORE="${BEFORE:-none}"
if [ -n "$GROUP" ]; then
  note_groups &
  watcher="$!"
fi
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
