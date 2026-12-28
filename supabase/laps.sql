-- Laps: run this once in your studiOne Supabase project (SQL Editor).
-- Each row is one lap; its daily log is kept with it in "log".
create table if not exists public.laps (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  title text not null,
  kind text not null default 'check',
  target numeric,
  unit text,
  start_date text not null,
  end_date text,
  sort integer not null default 0,
  created_at bigint not null,
  updated_ms bigint not null,
  deleted boolean not null default false,
  log jsonb not null default '{}'::jsonb,
  primary key (user_id, id)
);

alter table public.laps enable row level security;

create policy "Your own laps" on public.laps
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
