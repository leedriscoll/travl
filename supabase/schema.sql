-- Run once in the Supabase SQL editor.
-- The app talks to this table from its server with the service role key,
-- so row level security stays on with no policies: nothing else can read it.

create table if not exists trips (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table trips enable row level security;
