-- Laps target history: run this once in your studiOne Supabase project (SQL Editor).
-- It adds one column and changes nothing else; your laps and their days stay as they are.
alter table public.laps add column if not exists targets jsonb;
