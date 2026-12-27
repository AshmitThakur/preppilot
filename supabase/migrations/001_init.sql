-- PrepPilot schema. Run this once in Supabase: SQL Editor -> New query -> paste -> Run.

create table if not exists public.dossiers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  company text not null,
  job_description text not null,
  content jsonb not null,            -- the validated dossier
  sources jsonb not null default '[]', -- numbered research sources
  notes jsonb not null default '[]',   -- warnings shown to the user
  created_at timestamptz not null default now()
);

create table if not exists public.runs (
  id uuid primary key default gen_random_uuid(),
  dossier_id uuid references public.dossiers (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  model text not null,               -- which model answered, or 'template'
  attempts int not null,
  latency_ms int not null,
  fell_back boolean not null default false,
  errors jsonb not null default '[]',
  created_at timestamptz not null default now()
);

create index if not exists dossiers_user_created on public.dossiers (user_id, created_at desc);

-- Grants decide which tables the API can touch at all; the policies below decide which rows.
-- New Supabase projects no longer grant this automatically. Signed-out visitors (anon) get nothing.
grant select, insert on public.dossiers to authenticated;
grant select, insert on public.runs to authenticated;

-- Row-level security: the database itself refuses to show anyone else's rows.
alter table public.dossiers enable row level security;
alter table public.runs enable row level security;

drop policy if exists "own dossiers" on public.dossiers;
create policy "own dossiers" on public.dossiers for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own runs" on public.runs;
create policy "own runs" on public.runs for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
