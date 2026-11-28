-- Published sites (GitHub → Vercel preview pipeline, issue 3).
-- One row per site the agent publishes: slug → live Vercel URL. The live URL
-- is also carried on the artifact event itself; this table is the durable
-- record (the event is SSE-only) and the source for re-publishing the same slug.
-- Additive and idempotent: safe to re-run.

create table if not exists public.published_sites (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  slug text not null,
  title text,
  repo_path text not null,
  live_url text not null,
  status text not null default 'deploying' check (status in ('deploying', 'live', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, slug)
);
create index if not exists published_sites_owner_idx on public.published_sites (owner_id, updated_at desc);

alter table public.published_sites enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'published_sites' and policyname = 'owner all') then
    create policy "owner all" on public.published_sites for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
  end if;
end $$;

create trigger touch_published_sites before update on public.published_sites
  for each row execute function public.touch_updated_at();

-- Data API grants (Supabase stopped auto-granting these on new public tables,
-- Oct 2026): authenticated users get full access to their own rows (RLS still
-- enforces owner_id = auth.uid()); the service role (server) gets full access;
-- anon gets nothing.
grant select, insert, update, delete on public.published_sites to authenticated;
grant select, insert, update, delete on public.published_sites to service_role;
