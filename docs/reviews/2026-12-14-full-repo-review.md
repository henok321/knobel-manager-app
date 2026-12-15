# Full repository review (2026-12-14)

Review of the whole app at `e021321` covering security, performance, architecture and code structure: four independent
passes (security, performance, architecture, unmerged branches), with the top findings re-checked against the code and
the backend contract. Findings 1–18 were fixed on branch `fix/review-findings`, one commit per finding; the commit
messages name the change. The items under "Left out" remain open.

**Assumed load:** hobby tournaments, 10–50 teams of 4–5 players, a few rounds, one organiser on a laptop or phone,
often on venue Wi-Fi.

**Verdict:** clean base. There is no XSS sink, every request goes through one client, cache tags match the backend's
read model, and `knip` and the tests are clean. The real problems are three UI bugs that block or hide a tournament
(1–3) and a CI pipeline that hands the deploy key to dependency code (4–6).

## Must fix

### 1. The crash screen crashes too (`src/App.tsx:28`)

`ErrorBoundary` wrapped `MantineProvider`, but its fallback is built from Mantine components, which throw without their
provider. Any render error, such as a lazy chunk that is gone after a deploy, ended in a white page.

**Fix:** move the boundary inside `MantineProvider`.

### 2. "Start game" can stay hidden for valid setups (`GameViewContent.tsx:102`)

`sufficientTeams` compared `teamSize` (players per team) with the number of teams. With team size 6, table size 3 and
4 teams, the backend assigns tables and would accept the start, but the button never appeared.

**Fix:** drop the check. All rounds being assigned is enough, and the backend validates the start anyway.

### 3. A table where everyone scored 0 blocks "Complete game" (`GameViewContent.tsx:80-84`)

Progress counted a table only if its score total was above 0, while the cards and the modal used "scores present". An
all-zero table showed "scores entered", but progress stayed below 100 % and "Complete game" stayed disabled.

**Fix:** one rule, `isTableScored`, in `utils/gameProgress.ts`, together with the start, progress and completion
logic, all with tests.

## Should fix

### 4. The deploy job runs dependency code before it uses the deploy key (`.github/workflows/pipeline.yml`)

`pnpm install` and `pnpm build` ran in the same job that then received the Firebase service account. Renovate PRs come
from the same repo, so the fork guard did not apply. A malicious release could change `PATH` during the build and read
the key when the deploy action calls `npx firebase-tools`.

**Fix:** a `build` job without secrets uploads `dist`. The `deploy` job runs no project code and only deploys the
artifact. `firebase-tools` is pinned (`firebaseToolsVersion`) instead of the action's default `latest`; it ships without
a lockfile, so its transitive dependencies still resolve fresh on every deploy.
It takes `firebase.json` from the repo, not from the artifact, because its `predeploy` hooks run with the key.

### 5. Third-party actions were referenced by movable tags

`FirebaseExtended/action-hosting-deploy@v0` and `pnpm/action-setup@v6` run next to the deploy key. Anyone who moves
those tags controls the next deploy.

**Fix:** pin every action to a commit SHA and let Renovate maintain the pins (`helpers:pinGitHubActionDigests`).

### 6. pnpm's release cooldown was switched off (`pnpm-workspace.yaml`)

`minimumReleaseAge: 0` let transitive dependencies published minutes earlier into an automerged Renovate PR, bypassing
Renovate's 7-day wait, which only covers the bumped package. The `>=` overrides always pulled the newest version,
including future majors.

**Fix:** pnpm's default cooldown is back, and the overrides are capped at the next major (`>=1.13.6 <2`,
`>=10.2.1 <12`; a caret would have downgraded `minimatch` 11 → 10 under `glob`).

### 7. Score save errors were invisible (`RoundsPanel.tsx:129`)

A failed save set an alert in the panel behind the modal's overlay. A 409 ("game not in progress", for example after
completing the game in another tab) made "Save" appear to do nothing.

**Fix:** show the backend message as a notification.

### 8. Tied teams got different ranks and medals (`src/shared/RankingsTable.tsx:52`)

`rank = index + 1`: two teams on 30 points were shown as 1 🥇 and 2 🥈 in API order, and before the first score the
first three teams on 0 points got medals. The calculation also existed twice, in the panel and in the print view, with
two different ways of finding a table's round.

**Fix:** one function in `rankings.ts` with competition ranking (1, 1, 3), no medals for 0 points, and tests.

### 9. Number inputs accepted values the backend rejects (`ScoreEntryModal.tsx`, `GameForm.tsx`)

Decimals and values above the backend bounds (team and table size 1–20, rounds 1–50, integer scores) were sent and came
back as 400 behind a generic "An error occurred".

**Fix:** integer-only inputs with the backend bounds, and the backend message in the notification.

### 10. The Rounds tab loaded in a waterfall and showed the wrong empty state (`RoundsPanel.tsx`, `GameDetail.tsx`)

Reloading a running game ran three requests one after another. While the second was loading, the panel showed "Setup
not available". The per-round `getTables` call only repeated data `getGameTables` already had, and each score save
refetched both.

**Fix:** derive the round's tables from `getGameTables`, decide setup mode from the rounds alone, and start the tables
query together with the game query.

### 11. Login waited for Google scripts on phones and Safari (`src/auth/firebaseConfig.ts:14`)

`getAuth()` installs the popup and redirect resolver, which loads `apis.google.com` and an auth iframe before the first
auth state arrives. If a content blocker or bad Wi-Fi blocks those, the spinner lasts up to 35 s. The app only uses
email and password.

**Fix:** `initializeAuth` with IndexedDB and local storage persistence. This also saves about 12 kB minified.

### 12. The data cache survived a user change without an explicit logout (`src/auth/AuthContext.tsx`)

When another user signed in through a second tab, or a session ended without a logout, the previous user's cached game
list could be shown for up to 60 s.

**Fix:** reset the API state whenever the signed-in uid changes.

## Nice to have

### 13. Every load error said "Game not found" (`GameDetail.tsx`, `PrintView.tsx`, `Games.tsx`)

403, 500 and network errors showed "not found". The game list's error page had no header, so there was no way to log
out.

**Fix:** "not found" only for 404, the generic error message otherwise, and the list's error page inside `Layout`.

### 14. The print view rendered before the tables loaded (`PrintView.tsx`)

Opened directly or reloaded, the view printed empty score sheets until the tables arrived.

**Fix:** wait for the tables query as well.

### 15. Unknown rounds fell back to the database id (`src/utils/tableAssignments.ts:25`)

A round id is never a valid round number, and a test pinned that fallback.

**Fix:** skip such tables and test that instead.

### 16. Hosting sent no basic security headers (`firebase.json`)

Only HSTS was sent.

**Fix:** `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` and
`Content-Security-Policy: frame-ancestors 'none'`. A full CSP needs a preview-channel test first because Mantine
injects inline styles.

### 17. Every CI job had write permissions, and checkout kept the token on disk

`lint`, `test` and `audit` run dependency code with `pull-requests: write` and `checks: write`.

**Fix:** `contents: read` by default, write permissions only for `deploy`, and `persist-credentials: false`.

### 18. Small cleanups

Comments that break the one-line rule, a possible stray `0` in the game header, two pieces of state for one modal, and
a `biome-ignore` that Biome now reports as unused.

## Found in the second review round

- **`index.html` was cached for an hour.** A reload within that hour after a deploy used the old entry chunk, whose
  lazy chunks were already gone, and showed the crash screen. Everything outside `/assets/**` is now `no-cache`
  (revalidated, a 304 when unchanged); hashed assets stay immutable.
- **An older commit could overwrite a newer deploy.** Two merges in quick succession could finish out of order. The
  production deploy now skips a commit that is no longer the tip of `main`, as the backend pipeline does.
- **The e2e rankings check expected ranks without ties**, the print view printed empty sheets when the tables failed to
  load, and `firebase-tools` ran as `latest` next to the deploy key. All fixed.

## Left out

- **Audit log without pagination.** At 50 teams the log reaches about 1,500 events, each with full `old`/`new` rows, all
  rendered. A real fix needs `limit`/`before` on the backend endpoint.
- **Vendor chunk split.** The entry chunk is 742 kB (233 kB gzip). A vendor chunk would only help app-only deploys,
  and the frequent dependency bumps cancel most of that.
- **Renovate automerges runtime dependencies.** Minor and patch bumps of `firebase`, Mantine and so on go live without
  review; the 7-day cooldown is the only safeguard. Limiting automerge to dev dependencies and actions is a policy
  decision.
- **`vite-plugin-mkcert`** installs a system-wide root CA for local HTTPS. `http://localhost` is already a secure
  context; removing it changes the dev and e2e setup.
- **Firebase service account roles.** Check in IAM that the CI account has only Firebase Hosting Admin and not
  Authentication Admin.

## Branches

`refactor/id-rename`, `e2e-mobile-project` and `mobile-view-fixes` were already squash-merged into `main` (#742,
#779, #780) and have been deleted.
