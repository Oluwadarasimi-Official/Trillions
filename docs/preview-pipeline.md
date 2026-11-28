# Preview pipeline — GitHub → Vercel (issue 3)

When the agent builds a website, `publish_website` pushes the HTML to one
dedicated public repo and Vercel deploys it automatically, so the user gets a
stable live URL (`https://trillion-sites.vercel.app/sites/<slug>/`) instead of
a 7-day Supabase signed URL. The mobile card opens the live URL in the
in-app WebView; the Supabase file is still kept as the download.

No Vercel token is used anywhere: the live URL is predictable and readiness
is checked by polling the URL itself until it answers 200.

## One-time setup (do once, in this order)

1. **GitHub token** — on github.com, create a Personal Access Token (classic)
   with the `repo` scope, for the account that owns the sites repo. (A
   fine-grained token works too if it has read/write on that repo.)
   Set it in the Render dashboard on service `trillion-api` as env var
   `PREVIEW_GITHUB_TOKEN`. Never put it in code, chat, or a commit.
2. **Sites repo** — the tool creates `Oluwadarasimi-Official/trillion-sites`
   (public) automatically on first publish. To use a different repo, set env
   var `PREVIEW_SITES_REPO` to `owner/name` instead.
3. **Vercel project (the only manual dashboard step)** — in the Vercel
   dashboard: Add New → Project → Import the `trillion-sites` repo → Deploy
   (framework: leave as "Other", no build command, no output directory).
   After the first deploy, every push to the repo auto-deploys. If the
   project's domain is not `trillion-sites.vercel.app`, set env var
   `PREVIEW_SITES_DOMAIN` to the project's domain (no `https://`).
4. **Database** — apply migration `20261128000004_published_sites.sql`
   (Supabase SQL Editor or `supabase db push`). Publishing still works
   without it; the table is only the durable record of published sites.

Until step 1 is done the tool stays hidden (`enabled()` checks the env var).
Until step 3 is done, publishing pushes to GitHub fine but the live URL
returns Vercel's 404 page until the project is connected — the tool then
reports the site as "deploying".

## How it works

- Tool: `services/api/src/agent/tools/publish.ts` (`publish_website`).
  Requires user approval (it publishes to a public URL). Slug comes from
  the title (`"Birthday card for Arike"` → `birthday-card-for-arike`) or the
  `slug` argument. Re-publishing the same slug updates that site in place.
- Each site is one self-contained HTML file at `sites/<slug>/index.html`
  (inline CSS/JS; no external local files).
- The tool polls the live URL for up to 150s. If Vercel has not served it
  by then, the card still shows the live URL with a "Deploying…" badge —
  static deploys normally finish in under a minute, so a tap a moment later
  opens the live site.
- Record: `public.published_sites` (owner, slug, title, repo_path, live_url,
  status), RLS owner-only, Data API grants included in the migration.

## Troubleshooting

- "Preview pipeline is not configured" → `PREVIEW_GITHUB_TOKEN` is missing
  on the API service (Render env vars, then redeploy/restart the service).
- "Sites repo does not exist and could not be created" → the token lacks
  `repo` scope, or the account cannot create that repo. Create the repo
  manually on github.com (public) and try again.
- Card says "Deploying…" for minutes → check the Vercel project: is the
  repo connected, and did the latest deployment succeed? (Vercel dashboard →
  the project → Deployments.) A failed first import usually means the
  framework preset was wrong — set it to "Other" with no build command.
- Live URL shows the previous version → Vercel serves the newest successful
  deployment; check Deployments for a failed build, then re-publish.
