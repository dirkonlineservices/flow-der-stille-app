-- Store notifications (Apple App Store Server Notifications V2, Google Play RTDN) are logged
-- in kauf_versuche too. quelle tells app calls apart from notifications sent by the stores.
alter table public.kauf_versuche add column if not exists quelle text not null default 'app';
alter table public.kauf_versuche add column if not exists meldung text;

alter table public.kauf_versuche drop constraint if exists kauf_versuche_quelle_check;
alter table public.kauf_versuche add constraint kauf_versuche_quelle_check
  check (quelle in ('app', 'store_meldung'));

alter table public.kauf_versuche drop constraint if exists kauf_versuche_status_check;
alter table public.kauf_versuche add constraint kauf_versuche_status_check
  check (status in ('ok', 'fehler', 'unbekanntes_produkt', 'erstattet', 'nicht_freigeschaltet', 'info'));
