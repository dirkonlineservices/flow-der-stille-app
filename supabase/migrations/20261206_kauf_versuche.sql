-- Purchase attempt log: every call of verify-apple-purchase, verify-google-play-purchase
-- and process-purchase writes one row, so paid-but-not-unlocked purchases can be traced.
-- Only edge functions (service role) write here; no client access.
create table if not exists public.kauf_versuche (
  id bigint generated always as identity primary key,
  zeit timestamptz not null default now(),
  plattform text not null check (plattform in ('apple', 'google', 'paypal')),
  store_produkt_id text,
  db_produkt_id text,
  transaktion_id text,
  user_id uuid,
  email text,
  preis numeric,
  waehrung text,
  bezahlt boolean not null default false,
  status text not null check (status in ('ok', 'fehler', 'unbekanntes_produkt', 'erstattet')),
  fehler text,
  umgebung text
);

create index if not exists kauf_versuche_zeit_idx on public.kauf_versuche (zeit desc);
create index if not exists kauf_versuche_status_idx on public.kauf_versuche (status) where status <> 'ok';

alter table public.kauf_versuche enable row level security;
-- No policies on purpose: anon and authenticated users can neither read nor write.
revoke all on public.kauf_versuche from anon, authenticated;
