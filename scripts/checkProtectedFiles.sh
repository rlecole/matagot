#!/bin/sh
# Fails when a branch changes a file that defines the checks, or deletes a test file, and no human has approved it.
# Weakening a check is the quickest way to make a failing one pass, so a person decides, not the author.
# Usage: checkProtectedFiles.sh [base ref] [head ref], run from the repository.
# The base defaults to origin/main and the head to HEAD. CHECKS_CHANGE_APPROVED=true records the approval.
# On a pull request the approval is a label, read from three variables:
#   CHECKS_CHANGE_LAST_LABEL  the last time the label was added or removed: "<labeled|unlabeled> <account type> <login>"
#   CHECKS_CHANGE_AUTHOR      the login of the pull request's author
#   CHECKS_CHANGE_SOLE_OWNER  in a repository with one person, their login: only their own label counts on their own pull request
# Works for any stack: add the names of the project's own check configs to defines_checks.
BASE="${1:-origin/main}"
HEAD_REF="${2:-HEAD}"

if ! git rev-parse --verify --quiet "$BASE" >/dev/null; then
  echo "Protected files: base $BASE not found, so the change cannot be checked."
  exit 1
fi
MERGE_BASE="$(git merge-base "$BASE" "$HEAD_REF")" || exit 1

# Succeeds when the path defines the checks: lint, types, dependency rules, tests, git hooks, CI,
# and the docs and settings that can exempt a project from a rule.
defines_checks() {
  case "$1" in
    .husky/* | */.husky/* | .github/workflows/* | */.github/workflows/*) return 0 ;;
    .claude/standards-check | .claude/settings.json | .claude/settings.local.json | .claude/rules/*) return 0 ;;
    */.claude/standards-check | */.claude/settings.json | */.claude/settings.local.json | */.claude/rules/*) return 0 ;;
    scripts/check* | */scripts/check*) return 0 ;;
    # The saved results of the mutation tests, which git ignores: a killed mutant is not tested again.
    reports/mutation/* | */reports/mutation/*) return 0 ;;
  esac
  case "${1##*/}" in
    CLAUDE.md | CLAUDE.local.md | AGENTS.md | CODEOWNERS) return 0 ;;
    # The glossary lists the words that the glossary check refuses.
    GLOSSARY.md) return 0 ;;
    # The package of the lint configs and the check scripts, as the project holds it.
    eunomia-standards-*.tgz) return 0 ;;
    .eslintrc | .eslintrc.* | eslint.config.* | .eslintignore | eslint-suppressions.json) return 0 ;;
    .dependency-cruiser.* | .dependency-cruiser-known-violations.json | knip.json | knip.jsonc | knip.ts | knip.config.*) return 0 ;;
    tsconfig.json | tsconfig.*.json | vitest.config.* | jest.config.*) return 0 ;;
    vite.config.* | vitest.workspace.* | playwright.config.* | stryker.config.* | .strykerrc*) return 0 ;;
    setupTests.* | vitest.setup.* | jest.setup.*) return 0 ;;
    .prettierrc | .prettierrc.* | prettier.config.* | .prettierignore | pnpm-workspace.yaml) return 0 ;;
    # ESLint, knip and the test scripts skip the files git ignores.
    .gitignore) return 0 ;;
    commitlint.config.* | .commitlintrc* | .lintstagedrc* | lint-staged.config.*) return 0 ;;
    .gitleaks.toml | .gitleaksignore) return 0 ;;
  esac
  return 1
}

is_test_file() {
  case "$1" in
    *.spec.* | *.test.* | *_test.* | *Test.java | *Test.kt | *Tests.cs) return 0 ;;
    test_*.py | */test_*.py | __tests__/* | */__tests__/* | e2e/* | */e2e/*) return 0 ;;
  esac
  return 1
}

# Prints the keys of package.json that define the checks, as one line of JSON, at a commit.
package_checks() {
  git show "$1:$2" 2>/dev/null |
    jq -cS '{scripts, "lint-staged": ."lint-staged", eslintConfig, commitlint, prettier, audit: .pnpm.auditConfig,
      standards, package: [.dependencies, .devDependencies] | map(.["eunomia-standards"])}' 2>/dev/null
}

# Succeeds when package.json changed in a key that defines the checks. A dependency is not one, but for the
# package of the checks: its version decides what they refuse.
# Without jq the keys cannot be read, so any change to the file counts.
package_checks_changed() {
  command -v jq >/dev/null 2>&1 || return 0
  [ "$(package_checks "$MERGE_BASE" "$1")" != "$(package_checks "$HEAD_REF" "$1")" ]
}

# Succeeds when the path is a list of known places: the places a tool refuses and leaves out until a
# ticket fixes them. ESLint and dependency-cruiser each keep one.
is_known_places() {
  case "${1##*/}" in
    eslint-suppressions.json | .dependency-cruiser-known-violations.json) return 0 ;;
  esac
  return 1
}

# Succeeds when the list of known places holds a place at the head that it did not hold at the base: a place
# more that the check leaves out. A list that only got shorter is what a ticket leaves behind, and a list
# that is gone leaves nothing out. Without jq, or with a list that cannot be read, it is taken as longer.
known_places_grew() {
  newer="$(git show "$HEAD_REF:$1" 2>/dev/null)"
  [ -n "$newer" ] || return 1
  command -v jq >/dev/null 2>&1 || return 0
  case "${1##*/}" in
    eslint-suppressions.json)
      filter='($old[0] // {}) as $before
        | [$new[0] | paths(type == "number") as $place
            | select(getpath($place) > ($before | getpath($place) // 0))]
        | length > 0'
      ;;
    *)
      filter='def place: {type, from, to, rule: .rule.name};
        (($new[0] // []) | map(place)) - (($old[0] // []) | map(place)) | length > 0'
      ;;
  esac
  lists="$(mktemp -d)" || return 0
  git show "$MERGE_BASE:$1" >"$lists/old" 2>/dev/null
  printf '%s' "$newer" >"$lists/new"
  jq -en --slurpfile old "$lists/old" --slurpfile new "$lists/new" "$filter" >/dev/null 2>&1
  grew=$?
  rm -rf "$lists"
  [ "$grew" -ne 1 ]
}

found=''
note() {
  found="$found
  $1"
}

inspect() {
  if is_known_places "$1"; then
    ! known_places_grew "$1" || note "$1 holds more places that a check leaves out"
  elif defines_checks "$1"; then
    note "$1 defines the checks"
  elif [ "${1##*/}" = package.json ] && package_checks_changed "$1"; then
    note "$1 changes its scripts or a check config"
  fi
}

changes="$(git diff --name-status -M "$MERGE_BASE" "$HEAD_REF")"
while IFS="$(printf '\t')" read -r status path renamed; do
  [ -n "$status" ] || continue
  # A rename lists the old path, then the new one. A moved test file is not a deleted one.
  inspect "$path"
  [ -z "$renamed" ] || inspect "$renamed"
  if [ "$status" = D ] && is_test_file "$path"; then
    note "$path is a deleted test file"
  fi
done <<EOF
$changes
EOF

if [ -z "$found" ]; then
  echo 'Protected files: none changed.'
  exit 0
fi

lower() {
  printf '%s' "$1" | tr '[:upper:]' '[:lower:]'
}

# Succeeds when a person who may approve the change did. A bot never may, and the author only as the sole owner.
approved() {
  [ "$CHECKS_CHANGE_APPROVED" != true ] || return 0
  case "$CHECKS_CHANGE_LAST_LABEL" in
    "labeled User $CHECKS_CHANGE_AUTHOR")
      # GitHub ignores the case of a login, and the variable is typed by hand.
      if [ -n "$CHECKS_CHANGE_SOLE_OWNER" ] &&
        [ "$(lower "$CHECKS_CHANGE_AUTHOR")" = "$(lower "$CHECKS_CHANGE_SOLE_OWNER")" ]; then
        echo 'The sole owner approved their own change.'
        return 0
      fi
      echo 'The author cannot approve a change to the checks.'
      ;;
    "labeled User "*) return 0 ;;
  esac
  return 1
}

echo "Protected files changed:$found"
if approved; then
  echo 'A person approved the change.'
  exit 0
fi
echo 'No person has approved this. Someone other than the author reads the change and approves it,'
echo 'only if the task is to change the checks, not to make a failing one pass.'
exit 1
