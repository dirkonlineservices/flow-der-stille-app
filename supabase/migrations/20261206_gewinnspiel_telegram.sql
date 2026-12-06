-- Telegram message for every new Advent raffle entry (edge function notify-gewinnspiel).
-- Same webhook mechanism as tr_notify_new_purchase on kaeufe.
DROP TRIGGER IF EXISTS tr_notify_gewinnspiel ON public.gewinnspiel_teilnahmen;
CREATE TRIGGER tr_notify_gewinnspiel
  AFTER INSERT ON public.gewinnspiel_teilnahmen
  FOR EACH ROW EXECUTE FUNCTION supabase_functions.http_request(
    'https://fsfoxgezrcqkjhfyqcwa.supabase.co/functions/v1/notify-gewinnspiel',
    'POST',
    '{"Content-type":"application/json"}',
    '{}',
    '5000'
  );
