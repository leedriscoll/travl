-- Run once in the Supabase SQL editor.
-- The app talks to this table from its server with the service role key,
-- so row level security stays on with no policies: nothing else can read it.

create table if not exists trips (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table trips enable row level security;

-- Added for the weekly route list ("Surprise me" and nearby airports).
-- Safe to run again: it only creates what's missing.
create table if not exists kv (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table kv enable row level security;
