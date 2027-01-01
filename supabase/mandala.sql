-- Mandala: run this once in your studiOne Supabase project (SQL Editor).
-- One row per person holds the whole chart.
create table if not exists public.mandala (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_ms bigint not null
);

alter table public.mandala enable row level security;

create policy "Your own mandala" on public.mandala
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
