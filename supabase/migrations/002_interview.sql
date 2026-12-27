-- Interview dates, status, ready ticks and news updates. Run 001_init.sql first, then this once:
-- SQL Editor -> New query -> paste -> Run. Running it again does no harm.

alter table public.dossiers
  add column if not exists interview_at timestamptz,
  add column if not exists status text not null default 'preparing'
    check (status in ('preparing', 'interviewed', 'offer', 'closed')),
  add column if not exists ready smallint[] not null default '{}', -- which questions are ticked, counted from 0
  add column if not exists updates jsonb not null default '[]',    -- news found after the brief was made
  add column if not exists checked_at timestamptz;                 -- when that news was last looked for

-- Only these columns can be changed. The brief itself still can't be.
grant update (interview_at, status, ready, updates, checked_at) on public.dossiers to authenticated;

-- Row-level security: only your own rows, for reading and for changing.
alter table public.dossiers enable row level security;
drop policy if exists "own dossiers" on public.dossiers;
create policy "own dossiers" on public.dossiers for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
