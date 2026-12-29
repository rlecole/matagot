# Matagot

- A ticket key looks like `#36`: a `TODO` carries it in brackets, as in `TODO: … (#36)`.
- Tickets live in `planning/issues/` (not in git); a new one starts from `docs/ticket-template.md`.

## A change that raises the Settings file format

The tests open older files built by hand, so they cannot prove that a file the live page really wrote still opens. Before such a change merges, run this round trip:

1. Take the Settings file the live page saved (the owner downloads it from Drive). With none, build one with the default branch's own code.
2. In a throwaway worktree of the default branch, read it with that branch's parser and note each Cat's Meals.
3. In a throwaway worktree of the change, open it (`parseSettingsFile`, then `savedSettingsOf`). Check that every Cat opens, that its daily amounts are unchanged, and that its Meals move by no more than the spec allows.
4. Save it in the new format, open it again and check that nothing changed.
5. Report the Meals before and after, Cat by Cat.

The real file names the owner's cats: it and the scripts stay in the scratchpad, never in the repo or in a commit. Remove both worktrees afterwards.
