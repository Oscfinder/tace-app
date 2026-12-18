# End-to-end tests (Playwright)

Two kinds of test, run separately.

## 1. `e2e/checks/` — no database needed

Run against a **fake Supabase** (`scripts/render-test/mock.mjs`), so they run anywhere and on every push in CI.

| File | What it proves |
|---|---|
| `accessibility.spec.ts` | axe (WCAG 2.1 A and AA) on every public page and every dashboard page, as each kind of signed-in person. **Serious or critical findings fail the test** |
| `mobile.spec.ts` | no sideways scrolling at 360, 375 and 768 px on every page |
| `touch-targets.spec.ts` | on a phone, every button, link and field is at least 44 x 44 px (admin pages excluded: a desktop tool) |
| `keyboard.spec.ts` | Tab shows the focus on every control; includes a negative control proving the check can fail |
| `apply-journey.spec.ts` | the public /apply form for a guardian, a young person and an organisation, validation, and completing it on throttled slow 3G without losing answers |

Run them:

```
npm run e2e:build   # production build with the fake Supabase address baked in
npm run e2e         # starts the fake Supabase and the app, runs the checks
```

Locally the installed **Microsoft Edge** is used (nothing to download). In CI, set `E2E_CHANNEL=""` and run `npx playwright install chromium`. Set `E2E_DEBUG=1` to print failed requests while the apply journeys run. After any change to `components/` or `app/`, run `npm run e2e:build` again, because the checks run a built copy.

Developer helpers in `scripts/render-test/`: `axe-report.mjs` (findings grouped by rule), `probe.mjs` (failed requests and console errors), `dom.mjs` (print elements).

## 2. `e2e/journeys/` — needs a real TEST database

These sign in as real people and use the real database rules. **They create and delete accounts, so never point them at the live project.** They are skipped unless both variables are set:

```
E2E_SUPABASE_URL=...         # the TEST project (or the local stack)
E2E_SERVICE_ROLE_KEY=...     # that project's service key
E2E_FORBIDDEN_HOSTS=...      # optional: comma list of host names that must never be used (put the live project's host here)
```

The app itself must be built and started against the same project (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `IP_HASH_SALT`), then:

```
E2E_NO_SERVER=1 npm run e2e:journeys
```

CI does this for you: the `Journeys` job starts a local Supabase (`supabase start`) on the runner, applies every migration, builds the app against it and runs these. Each run starts from an empty database.

| File | Journey |
|---|---|
| `messaging.spec.ts` | two browsers: mentor and child message live; contact details blocked; pausing the match stops sending; the 31st message in an hour is refused |
| `access.spec.ts` | logged-out visitors go to login; no role can open the admin area; a sponsor sees only their own child and never the surname, address, phone or health details; the public list hides children without consent |

**Not yet written** (see `docs/PHASE_5D_REPORT.md`): the admin journeys (approve, reject, flag, photo move, donation and receipt, clear a mentor, match, publish), the guardian's first sign-in through the emailed link, the mentor's vetting-to-consent path, the member's update-twice and RSVP, and sponsor and mentor sign-up end to end. The journeys above have not yet been run against a real database (none was available while writing them), so expect to adjust a selector on the first run.
