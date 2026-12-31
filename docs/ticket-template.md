---
title: '<what works once this ticket is merged>'
status: open
blocked-by: [<keys of the tickets that must be merged first>]
parent: <file of the spec, when the ticket has one>
---

<!--
One ticket is one piece of work that fits one pull request: about 300 changed lines, and eight acceptance criteria at most.
Its key is the name of this file. Use the words of GLOSSARY.md.
Whoever builds it reads this file and the section of the spec it names, and asks nobody.
What it leaves open, they stop on or choose alone. Delete these comments once the ticket is written.
-->

## What must work

<!--
What a user or a caller can do once this is merged, in a few sentences.
Name the section of the spec this comes from, and the tickets it builds on.
-->

## Acceptance criteria

<!--
How to check it: one line for each thing that must be true, with the values to expect.
- A value is written out: "a session of 3 hours is flagged", not "long sessions are flagged".
- Each way it fails has its line (not found, conflict, invalid input, upstream down, no access),
  with what the user or the caller gets.
- A test proves each line. A line only a person can check starts with "Hand check:".
-->

- [ ]

## Choices made

<!--
Each choice the builder would otherwise make alone, already made:
- A threshold, a rounding, an order, a default.
- The meaning of a word that GLOSSARY.md does not hold yet.
- A name or a text the user sees.
- Where a value comes from, and which source wins when two disagree.
- An exception to a rule of the standards, named in words. A rule wins over a ticket that names none.
For a choice that is hard to reverse and picked over a real alternative, add why, and what was turned down:
the builder puts it in a decision record, with no private data.
Write "none" when the criteria leave nothing to choose.
-->

## Out of scope

<!--
What is close to this ticket and not built by it, with the ticket that builds it.
Write "nothing" when there is nothing.
-->
