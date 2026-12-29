Daily rations for cats

# Matagot

A static page that says what to put in each Cat's bowl at the morning and evening Meal: grams of Pellets and
quarter-Cans of Wet food, as the owner sets them, with the Day's calories against the Cat's Calorie target. Royal
Canin's Feeding guides only suggest a Calorie target. It runs in the browser only, with no server, and is published on
GitHub Pages. The words used here are defined in [GLOSSARY.md](GLOSSARY.md).

## Where things live

- **The cats' Settings live in the owner's Google Drive, not in this repo.** They are one visible
  file, `Matagot settings.json`, read and written by the page after signing in with Google. Nothing about the cats is
  committed here, and nothing is kept on the device.
- **The Food catalog lives in this repo**: one data file shipped with the page,
  [`src/domain/foodCatalogFile.json`](src/domain/foodCatalogFile.json). It cannot be edited on the page.
- The Google client ID is public configuration in this repo: the `GOOGLE_CLIENT_ID` constant in
  [`src/main.tsx`](src/main.tsx). It is not a secret.

## Add a food

A food is added by editing the Food catalog file, `src/domain/foodCatalogFile.json`, never the code: the ration rule
stays the same when the food changes. A food needs only its Calorie figure, and its Feeding guide when it has one: a
food of another brand can come with its Calorie figure alone.

1. Find the food's Calorie figure, and its Feeding guide if it publishes one, on its label or on the maker's site (a
   photo of the label is enough to ask Claude to do it).
2. Add one entry to the `foods` list of the catalog file, following the entries already there:
   - `id`: a short identifier that never changes afterwards (Settings refer to the food by it, so a renamed product
     does not break a Cat);
   - `name`, and `kind`: `"pellets"` for Pellets or `"wet"` for a Wet food;
   - `canGrams`, for a Wet food only: its Can size in whole grams;
   - `calorieFigure`: its Calorie figure, the whole kcal ME per kg as fed that Royal Canin publishes for it (on its
     label or its product page, often next to the kcal per cup or per can). Where two sources disagree, take the one
     from the same source as its Feeding guide;
   - `guide`, only when the food has one: its **full** Feeding guide, typed in as published, every weight row and every
     column. A food with none counts in the Day's calories, but a Cat eating it gets no Suggested calorie target.
     - `columns` is `"activity"` when the guide's columns are Activity levels, or the list of the names the guide
       gives them (`["Weight Loss", "Post Weight-loss Maintenance"]`, for example).
     - `rows` holds one entry per weight: `lb`, the weight in lb, then the grams per day under each column. The
       Activity level columns are `low`, `normal` and `high`; a named column is written exactly as in `columns`.
     - Leave nothing out: the Guide calories are read between the rows around a Cat's Measured weight, and each food
       offers as its guide column only a column that has a figure on every row.
3. Read every figure again against the label: the checks catch a mistake in the file's shape (a field name, a kind, a
   column, a value that is not a number, a Calorie figure missing or not a whole number above zero, a Can size not a
   whole number of grams above zero), not a wrong number of grams or kcal.
4. Run `pnpm verify`. A test, `src/domain/foodCatalog.spec.ts`, reads the shipped catalog, so a file of the wrong shape
   fails the checks instead of reaching the page.
5. Merge to `main` to publish. The new food is then offered when adding Pellets or Wet food to any Cat.

Removing a food that a Cat still eats makes that Cat's card show an error and no Ration until the food is removed from
its Settings. Removing a column, or a figure from a row, that a Cat's food is read in makes the Settings file
unreadable: put the column back. Several tests use the shipped foods and their figures (`src/domain/foodCatalog.spec.ts`,
`src/domain/cans.spec.ts`, `src/domain/calorieSuggestions.spec.ts`, `src/ui/home/CatCard/CatCard.spec.tsx`, among
others): removing or changing a food they use means updating them too.

## Keep the page signed in

Google deletes the page's registration (its OAuth client) after **six months without a sign-in**. It warns by email 30
days before. The home screen shows the date to sign in by: signing in once before that date is enough.

## Repair: Google deleted the registration

The sign-in stops working. **The Settings file in Google Drive is untouched either way**: nothing in it needs to be
redone.

- **Within 30 days of the deletion**: restore the client. In the [Google Cloud console](https://console.cloud.google.com/),
  open the page's project, go to APIs & Services, then Credentials, and restore the deleted client. Compare its client
  ID with the `GOOGLE_CLIENT_ID` constant of `src/main.tsx`: if they are the same, the page works again with no change
  to the repo; if not, replace it as in step 2 below.
- **After 30 days**: the client cannot be restored.
  1. In the same project, create a new OAuth client of type Web application, named "Matagot", with the page's
     `https://<username>.github.io` address and the local development address, `http://localhost:5173`, as authorised
     JavaScript origins. Check that the Drive API is still enabled.
  2. Replace the old client ID with the new one in the `GOOGLE_CLIENT_ID` constant of `src/main.tsx`, then merge to
     `main` to publish.
  3. Sign in on the page: it should find the same Settings file in Drive, since the new client belongs to the same
     project. If it says it finds no Settings file, do not start empty: the file is still in Drive, readable as text,
     and holds every Cat to type in again.

## Develop

- `pnpm install` installs the dependencies and the git hooks.
- `pnpm dev` serves the page locally, at `http://localhost:5173/matagot/`.
- `pnpm verify` runs the local checks: types, build, lint, unit tests with coverage, integration tests, and mutation
  tests on the changed files. The pre-push hook runs it. The journeys, the secret scan and the dependency audit run in CI.
- `pnpm test:e2e` builds the page and runs the journeys of `e2e/` against it.
- `pnpm test:live` runs the live check of Drive (below), with its three variables, listed in `.env.example`, set in
  the shell.

## Live check of Drive

Every other test of the Settings file runs on a stand-in for Drive. The live check, in
`src/infrastructure/google/driveSettingsStore.live.spec.ts`, runs the same loads and saves against the real Google
Drive, every day at 06:00 UTC and on demand (the "Live tests" workflow). It never blocks a merge. It writes only to the
Drive of a Google account kept for it alone, never the owner's: that separate account is what protects the owner's file. It deletes for good each file it
created. If a run is killed, the file it left makes the next runs stop, writing nothing: delete "Matagot settings.json"
from that account's Drive, in the bin too.

Set it up once:

1. Create a Google account for the check alone. Never use the owner's account.
2. In the [Google Cloud console](https://console.cloud.google.com/), create a project for the check, separate from the
   page's, and enable the Drive API in it. On its OAuth consent screen, choose External and publish it ("In
   production"): in Testing, Google ends the check's access after 7 days. Its one scope,
   `https://www.googleapis.com/auth/drive.file`, needs no review by Google.
3. Create an OAuth client of type Web application, with `https://developers.google.com/oauthplayground` as authorised
   redirect URI.
4. In the [OAuth 2.0 Playground](https://developers.google.com/oauthplayground), tick "Use your own OAuth credentials"
   in its settings and give the client's ID and secret. Authorise the scope
   `https://www.googleapis.com/auth/drive.file`, signed in as the check's account, then exchange the code for tokens.
5. In the repository's settings on GitHub, under Secrets and variables, then Actions, add `MATAGOT_LIVE_DRIVE_CLIENT_ID`,
   `MATAGOT_LIVE_DRIVE_CLIENT_SECRET` and `MATAGOT_LIVE_DRIVE_REFRESH_TOKEN` (the refresh token of step 4).
6. Run the "Live tests" workflow by hand from the Actions tab and check that it passes.
