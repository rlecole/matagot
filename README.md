Daily rations for cats

# Matagot

A static page that says what to put in each Cat's bowl at the morning and evening Meal: grams of Pellets and
quarter-Cans of Wet food, worked out from Royal Canin's Feeding guides. It runs in the browser only, with no server, and
is published on GitHub Pages. The words used here are defined in [GLOSSARY.md](GLOSSARY.md).

## Where things live

- **The cats' Settings live in the owner's Google Drive, not in this repo.** They are one visible
  file, `Matagot settings.json`, read and written by the page after signing in with Google. Nothing about the cats is
  committed here, and nothing is kept on the device.
- **The Food catalog lives in this repo**: one data file shipped with the page. It cannot be edited on the page.
- The Google client ID is public configuration in this repo. It is not a secret.

## Add a food

A food is added by editing the Food catalog file, never the code: the ration rule stays the same when the food changes.

1. Find the food's Feeding guide on its label or on Royal Canin's site (a photo of the label is enough to ask Claude to
   do it).
2. Add one entry to the catalog file, following the entries already there:
   - a short identifier that never changes afterwards (Settings refer to the food by it, so a renamed product does not
     break a Cat);
   - its name, and its kind: Pellets or Wet food;
   - for a Wet food, its Can size in grams;
   - its **full** Feeding guide, typed in as published: every weight row (in lb) and every column. The columns are
     either Activity levels (low, normal, high) or the names the guide gives them (a weight-loss phase, for example).
     Leave nothing out: a Cat can only use a Reference weight that every one of its foods publishes.
3. Run `pnpm verify`. A test checks the shipped catalog, so a typo fails the build instead of reaching the page.
4. Merge to `main` to publish. The new food is then offered when adding Pellets or Wet food to a Cat.

Removing a food, or a weight row, that a Cat still eats makes that Cat's card show an error and no ration until its
Settings are changed.

## Keep the page signed in

Google deletes the page's registration (its OAuth client) after **six months without a sign-in**. It warns by email 30
days before. The home screen shows the date to sign in by: signing in once before that date is enough.

## Repair: Google deleted the registration

The sign-in stops working. **The settings file in Google Drive is untouched either way**: nothing in it needs to be
redone.

- **Within 30 days of the deletion**: restore the client. In the [Google Cloud console](https://console.cloud.google.com/),
  open the page's project, go to APIs & Services, then Credentials, and restore the deleted client. The page works
  again with no change to the repo.
- **After 30 days**: the client cannot be restored.
  1. In the same project, create a new OAuth client of type Web application, named "Matagot", with the page's
     `https://<username>.github.io` address and the local development address as authorised JavaScript origins. Check
     that the Drive API is still enabled.
  2. Replace the old client ID with the new one in this repo's configuration, then merge to `main` to publish.
  3. Sign in on the page: it finds the same settings file in Drive.

## Develop

- `pnpm install` installs the dependencies and the git hooks.
- `pnpm dev` serves the page locally.
- `pnpm verify` runs every check: types, build, lint, tests, coverage and mutation tests. The pre-push hook runs it.
- `pnpm test:e2e` runs the page journeys against the built page.
