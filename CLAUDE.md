# Matagot

- A ticket key looks like `#36`: a `TODO` carries it in brackets, as in `TODO: … (#36)`.
- Tickets live in `planning/issues/` (not in git); a new one starts from `docs/ticket-template.md`.
- Decision records live in `docs/decisions/` (in git); a new one starts from `docs/decision-template.md`.

## A change that raises the Settings file format

`src/domain/settingsFile/olderSettingsFiles/` keeps one Settings file of each older format, saved by the page's own code of that format with Cat A and Cat B, and beside it what that code showed: each Cat's daily amounts and Meals. `src/domain/settingsFile/olderSettingsFiles.spec.ts` opens each in the current format, checks those amounts and Meals, allowing only the moves a spec gives, then saves it and opens it again.

A change that raises the format from n-1 to n adds the file of format n-1 and its test:

1. In a throwaway worktree of the default branch (format n-1), save a Settings file with Cat A and Cat B through that code, each eating at least one Pellets and one Wet food, and note each Cat's daily amounts and Meals as that code shows them.
2. Keep both as `format-<n-1>.json` and `format-<n-1>.shown.json`, and add them to the spec's list, with the moves the change's spec allows.
3. Remove the worktree afterwards.

Never use the owner's real cats or real Drive file: the kept files say Cat A and Cat B.
