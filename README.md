# QuickQuotient

QuickQuotient is a responsive mental-math practice app. It has timed drills, account-based progress, streaks, and a public leaderboard. It uses GitHub Pages and Supabase instead of AWS so the project can be built and demonstrated without an AWS payment card.

## Architecture

```mermaid
flowchart LR
  Browser[Phone or desktop browser] -->|Static files over HTTPS| Pages[GitHub Pages]
  Browser -->|Sign up, sign in, session| Auth[Supabase Auth]
  Browser -->|Personal rounds with user session| RLS[(Supabase Postgres with RLS)]
  Browser -->|Leaderboard RPC: public names and best scores only| Board[SECURITY DEFINER SQL function]
  Browser -->|Score summary and bearer token| Save[save-round Edge Function]
  Save -->|Verifies token; derives user ID| Auth
  Save -->|Validates and inserts using server-only key| RLS
  Actions[GitHub Actions] -->|Run tests before deployment| Pages
  Actions -->|Deployment result and test logs| Monitor[GitHub Actions checks]
  Save -->|Runtime logs| Logs[Supabase Function Logs]
```

The browser never receives a service-role key. A user's ID is read from the verified Supabase session on the server, not trusted from the score-submission body. Direct table inserts are revoked; the Edge Function is the intended score-write path. The leaderboard returns display names, not email addresses, and only each player's best score for the selected mode and difficulty.

## Folder structure

```text
frontend/                     Static HTML, CSS, JavaScript and unit tests
  index.html
  js/
  tests/
supabase/
  schema.sql                  rounds table and owner-only progress policy
  secure-score-submissions.sql
  leaderboard.sql             safe public leaderboard RPC
  functions/save-round/       authenticated score-saving Edge Function
.github/workflows/
  deploy-pages.yml            tests, then deploys frontend/ to GitHub Pages
package.json                  local server and Node test scripts
```

## Run locally

Install Node.js 20 or newer, then run these commands from the repository root:

```sh
npm test
npm start
```

Open `http://127.0.0.1:8000`. Guests can play but their scores are not saved.

## Supabase setup

1. Create a Supabase project on the Free plan. Supabase may pause inactive free projects; its current limits and terms can change.
2. In **Project Settings → API Keys**, copy the project's **publishable** key and Project URL into `frontend/js/supabase-config.js`. A publishable key is intended for browser use; never put a secret/service-role key in this file.
3. In the Supabase SQL Editor, run `supabase/schema.sql`, then `supabase/secure-score-submissions.sql`, then `supabase/leaderboard.sql`. The last script adds a narrowly-scoped public RPC that exposes only leaderboard names and score summaries. Confirm the RPC executes and returns no rows (or sample rows) without an SQL error.
4. Configure **Authentication → URL Configuration** with the local URL and your GitHub Pages URL as allowed redirect URLs. For this student demo, keep Email auth enabled and turn off **Confirm email** under **Authentication → Sign In / Providers**. Without a configured email sender, confirmation emails may not reliably reach users. This permits immediate signup, but accepts unverified email addresses; for production, configure SMTP and re-enable confirmation.
5. Deploy `save-round` from the repository root with the Supabase CLI:

   ```sh
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   supabase functions deploy save-round
   ```

   The project's function runtime supplies its standard Supabase environment variables. Check **Edge Functions → Secrets** for the service-role environment value if deployment reports score saving is not configured. Set secrets in Supabase only; never paste them into chat or commit them. The gateway's legacy JWT check is disabled for this function because it verifies the bearer token directly with `auth.getUser(token)` before accepting a score; do not remove that application-level check.
6. In **Edge Functions → save-round → Logs**, check invocation errors. Test with a signed-in account; the result screen should report that the score was saved and the personal progress panel should update. A guest request should be rejected.

## GitHub Pages deployment

Push the project to the `main` branch of the intended GitHub repository. The workflow runs `npm test`; it only attempts Pages deployment for a public repository. On GitHub Free, the repository must be public for Pages, which exposes the source and commit history. This repository is public and the site is deployed at [QuickQuotient](https://vortextechmech-cyber.github.io/First-Project-App/). The workflow publishes `frontend/`; **Settings → Pages** should use **GitHub Actions** as the build/deploy source.

The deployed URL is configured as Supabase's site URL and allowed authentication redirect. The local development URL (`http://127.0.0.1:8000/**`) is also allowed. The publishable key is public by design; row-level security and server-side token verification protect the data paths.

## Monitoring and costs

- GitHub Actions provides a visible pass/fail check for the test suite and Pages deployment.
- Supabase **Edge Functions → Logs** shows score-save invocation errors; **Observability/Usage** shows project usage.
- This free-tier design does not create a paid alerting service or promise an out-of-band alarm. Check provider quotas and usage in their dashboards; free-tier availability and limits can change.
- GitHub Pages and Supabase Free are intended to keep a small student demo at or near zero cost, but quotas, inactivity policies, and provider terms may change. Review the current pricing pages before public use.

## Design choices and limitations

- Plain HTML, CSS, and JavaScript keep the frontend approachable and dependency-light.
- Supabase Auth, Postgres, RLS, and Edge Functions replace Cognito, DynamoDB, and Lambda after AWS signup required a bank card.
- Easy subtraction avoids negative answers; division is generated with whole-number results.
- Score submission validation rejects inconsistent, excessive, or malformed summaries and limits each user to 10 saves per minute.
- Questions are generated in the browser, so a determined user can falsify their claimed score. Preventing that requires server-side question generation and answer verification.
- The displayed streak uses UTC calendar days. Leaderboard entries show a user's best saved round for a mode and difficulty; only display names are returned.
- Email delivery, redirect URLs, free-tier quotas, and project-pause behavior depend on provider settings and must be checked in the dashboards.

## Remove the project

1. In GitHub **Settings → Pages**, disable Pages deployment if you no longer want the site public.
2. In Supabase **Project Settings → General → Delete project**, permanently delete the Supabase project and its user accounts, rounds, and functions. Export any data you want to keep first.
3. If desired, delete the GitHub repository from **Settings → General → Danger Zone**. This permanently deletes the source and workflow history; download a copy first if needed.

Deleting the project or repository is permanent. No AWS resources were created for this version.
