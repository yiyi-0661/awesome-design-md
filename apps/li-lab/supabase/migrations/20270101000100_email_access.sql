-- Apply after schema.sql / the existing Storage migrations, before enabling signup.
begin;
set local lock_timeout = '4s';
-- Switch the public sign-in form on only after SMTP + both templates are ready.
create table public.login_settings (
  singleton boolean primary key default true check (singleton),
  email_ready boolean not null default false
);
insert into public.login_settings default values;
alter table public.login_settings enable row level security;
revoke all on public.login_settings from public, anon, authenticated;
grant select on public.login_settings to service_role;
alter table public.members add column github_owner boolean not null default false;
-- Only the existing Li Lab owner (override here for a different installation).
update public.members set github_owner = true where github_id = '129417133';
create table public.admin_emails (
  email text primary key check (email = lower(btrim(email)) and length(email) between 3 and 254),
  note text not null default '' check (length(note) <= 120),
  created_at timestamptz not null default now()
);
alter table public.admin_emails enable row level security;
revoke all on public.admin_emails, public.members from public, anon, authenticated;
revoke truncate, references, trigger on public.method_articles, public.method_revisions,
  public.analysis_jobs, public.analysis_results, public.radar_preferences,
  public.preference_audit, public.research_issues, public.monthly_usage from anon, authenticated;
grant select, insert, update, delete on public.admin_emails to service_role;

-- members is the legacy GitHub registry. Never accept role or email from user_metadata.
-- Only the owner OAuth callback can register a GitHub member. Email users only need auth.users.
create function public.workspace_access() returns text
language sql stable security definer set search_path = '' as $$
  select case
    when m.enabled is false then null
    when m.github_owner and exists (
      select 1 from auth.identities i where i.user_id = u.id and i.provider = 'github'
        and i.provider_id = m.github_id
    ) and (auth.jwt()->'amr') @> '[{"method":"oauth"}]'::jsonb then 'github'
    when u.email_confirmed_at is null or nullif(u.email,'') is null then null
    when exists (select 1 from public.admin_emails a where a.email = lower(u.email)) then 'admin'
    else 'member'
  end
  from auth.users u left join public.members m on m.user_id = u.id
  where u.id = auth.uid() and exists (
    select 1 from auth.sessions s where s.user_id = u.id and s.id::text = auth.jwt()->>'session_id'
  )
$$;
revoke all on function public.workspace_access() from public, anon;
grant execute on function public.workspace_access() to authenticated;

drop policy if exists "published methods are public" on public.method_articles;
drop policy if exists "members write methods" on public.method_articles;
drop policy if exists "members read revisions" on public.method_revisions;
drop policy if exists "members create revisions" on public.method_revisions;
grant select on public.method_articles to anon, authenticated;
grant insert, update, delete on public.method_articles to authenticated;
create policy "public library" on public.method_articles for select using (state = 'published');
create policy "read workspace notes" on public.method_articles for select to authenticated
  using ((select public.workspace_access()) in ('admin','github')
    or (author_id = auth.uid() and (select public.workspace_access()) = 'member'));
create policy "write own notes" on public.method_articles for all to authenticated
  using (author_id = auth.uid() and (select public.workspace_access()) is not null)
  with check (author_id = auth.uid() and updated_by = auth.uid()
    and (select public.workspace_access()) is not null
    and (state <> 'published' or (select public.workspace_access()) in ('admin','github')));
create policy "read note history" on public.method_revisions for select to authenticated
  using ((select public.workspace_access()) in ('admin','github') or
    ((select public.workspace_access()) = 'member' and exists (
      select 1 from public.method_articles a where a.id = article_id and a.author_id = auth.uid()
    )));

-- Jobs are mutated only by the server. Keep the original upload path / job checks.
drop policy if exists "owners read own analysis jobs" on public.analysis_jobs;
drop policy if exists "owners create own analysis jobs" on public.analysis_jobs;
drop policy if exists "owners delete own analysis jobs" on public.analysis_jobs;
drop policy if exists "owners read own analysis results" on public.analysis_results;
create policy "admin jobs" on public.analysis_jobs for select to authenticated
  using ((select public.workspace_access()) in ('admin','github'));
create policy "admin results" on public.analysis_results for select to authenticated
  using ((select public.workspace_access()) in ('admin','github'));
drop policy if exists "owners upload current analysis input" on storage.objects;
create policy "admin upload current input" on storage.objects for insert to authenticated
  with check (bucket_id = 'analysis-inputs' and (select public.workspace_access()) in ('admin','github')
    and (storage.foldername(name))[1] = auth.uid()::text and exists (
      select 1 from public.analysis_jobs j where j.owner_id = auth.uid()
        and j.storage_path = name and j.state = 'uploading'
    ));
notify pgrst, 'reload schema';
commit;
