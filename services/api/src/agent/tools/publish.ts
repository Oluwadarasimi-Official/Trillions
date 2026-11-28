import { cap, obj, str, ToolContext, ToolDef, ToolResult } from './types';

/**
 * GitHub → Vercel preview pipeline (issue 3: agent-created websites used to
 * come back as a 7-day Supabase signed URL that looked like the Supabase
 * dashboard).
 *
 * When the agent builds a website, the HTML is pushed to ONE dedicated public
 * repo (one repo for all generated sites) and Vercel — connected to that repo
 * in the Vercel dashboard once — deploys it automatically. The user gets a
 * stable live URL instead of a signed storage link.
 *
 * No Vercel token is needed anywhere in this flow: the live URL is
 * predictable (https://<domain>/sites/<slug>/) and readiness is checked by
 * polling that URL itself until it answers 200.
 *
 * GitHub auth is a server-side PAT in PREVIEW_GITHUB_TOKEN (env var, never
 * hardcoded, never logged, never echoed in any tool result). The tool is
 * hidden until that env var is set.
 */

const SITES_DIR = 'sites';
const GH = 'https://api.github.com';
const enc = encodeURIComponent;
const MAX_BYTES = 1_000_000;
/** How long to wait for Vercel to serve the new site (static deploys are usually < 60s). */
const POLL_MS = 150_000;
const POLL_EVERY_MS = 5_000;

function cfg() {
  const token = process.env.PREVIEW_GITHUB_TOKEN ?? '';
  const repo = process.env.PREVIEW_SITES_REPO ?? 'Oluwadarasimi-Official/trillion-sites';
  const domain = process.env.PREVIEW_SITES_DOMAIN ?? 'trillion-sites.vercel.app';
  const [owner, name] = repo.split('/');
  return { token, owner, name, domain };
}

/** Lowercase, URL-safe slug from a title. Never empty. */
export function slugify(title: string): string {
  const s = String(title ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
  return s || `site-${Math.random().toString(36).slice(2, 8)}`;
}

async function ghReq(token: string, signal: AbortSignal, path: string, init: RequestInit = {}) {
  const res = await fetch(`${GH}${path}`, {
    ...init,
    signal: AbortSignal.any([signal, AbortSignal.timeout(30_000)]),
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'trillion-agent',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    },
  });
  const body = res.status === 204 ? null : ((await res.json().catch(() => null)) as any);
  return { ok: res.ok, status: res.status, body };
}

/** Make sure the sites repo exists; create it (public) if it doesn't. Returns the default branch. */
async function ensureRepo(token: string, signal: AbortSignal, owner: string, name: string): Promise<{ branch: string }> {
  const get = await ghReq(token, signal, `/repos/${enc(owner)}/${enc(name)}`);
  if (get.ok) return { branch: String(get.body?.default_branch ?? 'main') };
  if (get.status !== 404) {
    throw new Error(`GitHub ${get.status}: ${typeof get.body === 'object' ? get.body?.message ?? 'error' : 'error'}`);
  }
  const create = await ghReq(token, signal, '/user/repos', {
    method: 'POST',
    body: JSON.stringify({ name, private: false, description: 'Websites published by TRILLION (GitHub → Vercel preview pipeline).' }),
  });
  if (!create.ok) {
    throw new Error(
      `Sites repo ${owner}/${name} does not exist and could not be created (GitHub ${create.status}: ${create.body?.message ?? 'error'}). ` +
        `Create it on github.com (public), connect it to a Vercel project, then try again.`,
    );
  }
  return { branch: String(create.body?.default_branch ?? 'main') };
}

async function pushFile(
  token: string,
  signal: AbortSignal,
  owner: string,
  name: string,
  branch: string,
  path: string,
  content: string,
  message: string,
): Promise<void> {
  const existing = await ghReq(token, signal, `/repos/${enc(owner)}/${enc(name)}/contents/${path.split('/').map(enc).join('/')}?ref=${enc(branch)}`);
  const sha = existing.ok ? existing.body?.sha : undefined;
  const put = await ghReq(token, signal, `/repos/${enc(owner)}/${enc(name)}/contents/${path.split('/').map(enc).join('/')}`, {
    method: 'PUT',
    body: JSON.stringify({
      message,
      content: Buffer.from(content, 'utf8').toString('base64'),
      ...(sha ? { sha } : {}),
      branch,
    }),
  });
  if (!put.ok) {
    throw new Error(`GitHub ${put.status}: ${typeof put.body === 'object' ? put.body?.message ?? 'error' : 'error'}`);
  }
}

/** Poll the live URL until Vercel serves it (200) or the budget runs out. */
async function waitLive(liveUrl: string, signal: AbortSignal): Promise<boolean> {
  const deadline = Date.now() + POLL_MS;
  while (Date.now() < deadline) {
    if (signal.aborted) return false;
    try {
      const res = await fetch(liveUrl, { signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]), redirect: 'follow' });
      if (res.ok) return true;
    } catch {
      // Not up yet (or a transient network error) — keep polling.
    }
    await new Promise((r) => setTimeout(r, POLL_EVERY_MS));
  }
  return false;
}

export const publishWebsite: ToolDef = {
  name: 'publish_website',
  progress: (a) => `Publishing ${a.title ?? 'website'}`,
  description:
    'Publish a website the user asked for as a LIVE public page. Use this — not create_file — whenever the user wants a website, web page, landing page or anything they should open in a browser. ' +
    'The HTML is pushed to the TRILLION sites repo and Vercel deploys it automatically; the user gets a stable public URL. ' +
    'Use create_file only for downloadable files (documents, code, data), never for websites. ' +
    'The HTML must be a single self-contained file (inline CSS/JS, no external local files).',
  parameters: obj(
    {
      title: str('Short site title, e.g. "Birthday card for Arike"'),
      html: str('The complete self-contained HTML page (max 1 MB)'),
      slug: str('URL slug, e.g. "arike-birthday" (optional — made from the title)'),
    },
    ['title', 'html'],
  ),
  confirm: true,
  describe: (a) => `Publish “${String(a.title ?? 'website').slice(0, 80)}” as a PUBLIC website (GitHub → Vercel)`,
  enabled: () => !!process.env.PREVIEW_GITHUB_TOKEN,
  async run(args, ctx) {
    const title = String(args.title ?? 'Untitled site').trim().slice(0, 120) || 'Untitled site';
    const html = String(args.html ?? '');
    const bytes = Buffer.byteLength(html, 'utf8');
    if (!html.trim()) return { ok: false, summary: 'Empty HTML' };
    if (bytes > MAX_BYTES) return { ok: false, summary: 'HTML is larger than 1 MB' };
    const slug = slugify(String(args.slug ?? '') || title);
    const { token, owner, name, domain } = cfg();
    if (!token || !owner || !name) {
      return { ok: false, summary: 'Preview pipeline is not configured on this server (PREVIEW_GITHUB_TOKEN / PREVIEW_SITES_REPO missing)' };
    }
    const repoPath = `${SITES_DIR}/${slug}/index.html`;
    const liveUrl = `https://${domain}/sites/${slug}/`;

    try {
      const { branch } = await ensureRepo(token, ctx.signal, owner, name);
      await pushFile(token, ctx.signal, owner, name, branch, repoPath, html, `Publish ${slug} — ${title}`);
    } catch (e) {
      return { ok: false, summary: cap(`Could not publish: ${(e as Error).message}`, 400) };
    }

    const live = await waitLive(liveUrl, ctx.signal);
    const deployStatus = live ? 'live' : 'deploying';

    // Keep the Supabase download card working too (same as create_file).
    let url = '';
    const path = `${ctx.userId}/${ctx.runId}/${slug}.html`;
    const up = await ctx.db.storage
      .from('artifacts')
      .upload(path, Buffer.from(html, 'utf8'), { contentType: 'text/html; charset=utf-8', upsert: true });
    if (!up.error) {
      const signed = await ctx.db.storage.from('artifacts').createSignedUrl(path, 7 * 24 * 3600);
      url = signed.data?.signedUrl ?? '';
    }

    // Best-effort record (the table comes from migration 20261128000004; if it
    // has not been applied yet the publish still succeeds).
    await ctx.db
      .from('published_sites')
      .upsert(
        { owner_id: ctx.userId, slug, title, repo_path: repoPath, live_url: liveUrl, status: deployStatus },
        { onConflict: 'owner_id,slug' },
      )
      .then(() => undefined, () => undefined);

    ctx.emit({ type: 'artifact', name: `${slug}.html`, url, mime: 'text/html', size: bytes, path, liveUrl, deployStatus });
    return live
      ? { ok: true, summary: `Published “${title}” — live at ${liveUrl}`, content: `Live site: ${liveUrl}\nThe user sees it as a card; tapping it opens the live site. The file is also saved as a download.` }
      : {
          ok: true,
          summary: `Published “${title}” — deploying, live shortly at ${liveUrl}`,
          content: `Pushed to GitHub; Vercel is still deploying. The site will be live at ${liveUrl} within a minute or two — tell the user to tap the card again if it is not up yet.`,
        };
  },
};

