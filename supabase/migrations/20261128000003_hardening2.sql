-- TRILLION hardening pass 2: Data API grants for the Phase 1 tables + search_path on touch_updated_at.
-- Never edit the applied 20261127000001_init.sql; everything here is additive and idempotent.
-- Context: Supabase stopped auto-granting Data API access to new public tables (Oct 2026), so
-- without these grants PostgREST returns "permission denied" on tables that look fine under RLS.
-- Later migrations already granted on connections (agent harness) and scheduled_tasks (hardening);
-- those are NOT duplicated here.

-- 1. touch_updated_at: pin search_path so the trigger function can't be hijacked via search_path.
alter function public.touch_updated_at() set search_path = public;

-- 2. Phase 1 tables: authenticated users get full access to their own rows (RLS still enforces
-- owner_id = auth.uid()); the service role (server) gets full access; anon gets nothing.
-- usage_records stays read-only for clients (server writes it with the service role).
do $$
declare t text;
begin
  foreach t in array array['profiles','projects','conversations','messages','memories','agent_tasks','task_steps'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
end $$;

grant select on public.usage_records to authenticated;
grant select, insert, update, delete on public.usage_records to service_role;

-- 3. Agent harness tables that never got Data API grants either (created in 20261127000002):
-- agent_runs / agent_steps are server-written and client-read; connections already has grants.
grant select on public.agent_runs to authenticated;
grant select, insert, update, delete on public.agent_runs to service_role;
grant select on public.agent_steps to authenticated;
grant select, insert, update, delete on public.agent_steps to service_role;
