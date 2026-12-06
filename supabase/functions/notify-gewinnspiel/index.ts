// Telegram message for every new Advent raffle entry (table gewinnspiel_teilnahmen, days 6, 13, 21).
// Called by the database trigger tr_notify_gewinnspiel (AFTER INSERT). JWT verification is off,
// so the request body is not trusted: the entry is re-read from the database by its id and only
// reported if it was created in the last 10 minutes. Worst case for a forged call is a duplicate message.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import { sendeTelegramAlarm } from "../_shared/kaufProtokoll.ts"

const supabase = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '')

const VERLOSUNG: Record<number, { nr: number; schluss: string; ziehung: string }> = {
  6: { nr: 1, schluss: '06.12. 23:59 Uhr', ziehung: '07.12.' },
  13: { nr: 2, schluss: '13.12. 23:59 Uhr', ziehung: '14.12.' },
  21: { nr: 3, schluss: '21.12. 18:00 Uhr', ziehung: '21.12. abends' },
}

const ok = (text = 'ok') => new Response(text, { status: 200 })

// "anna.mueller@web.de" -> "an…@web.de"
const maskiere = (email: string) => {
  const [name, domain] = email.split('@')
  return `${name.slice(0, 2)}…@${domain ?? ''}`
}

serve(async (req) => {
  if (req.method !== 'POST') return ok()
  try {
    const body = await req.json().catch(() => ({}))
    const id = body?.record?.id
    if (typeof id !== 'string') return ok('ignoriert')

    const { data: eintrag } = await supabase.from('gewinnspiel_teilnahmen')
      .select('id, tag, email, antwort, user_id, created_at').eq('id', id).maybeSingle()
    if (!eintrag) return ok('ignoriert')
    if (Date.now() - new Date(eintrag.created_at).getTime() > 10 * 60_000) return ok('zu alt')

    const { count } = await supabase.from('gewinnspiel_teilnahmen')
      .select('id', { count: 'exact', head: true }).eq('tag', eintrag.tag)

    const v = VERLOSUNG[eintrag.tag] ?? { nr: 0, schluss: '?', ziehung: '?' }
    const zeit = new Date(eintrag.created_at).toLocaleTimeString('de-DE', {
      timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit',
    })
    const antwort = (eintrag.antwort ?? '').trim()

    await sendeTelegramAlarm([
      `🎁 Neue Anmeldung Rauhnächte-Verlosung ${v.nr} (Türchen ${eintrag.tag})`,
      `Jetzt ${count ?? '?'} Teilnehmer`,
      '',
      `Wer: ${maskiere(eintrag.email)}${eintrag.user_id ? ' (mit Konto)' : ' (Gast)'}`,
      `Antwort: ${antwort ? antwort.slice(0, 200) : '(keine)'}`,
      `Zeit: ${zeit} Uhr`,
      '',
      `Teilnahmeschluss ${v.schluss}, Auslosung ${v.ziehung}`,
    ].join('\n'))

    return ok()
  } catch (error: any) {
    console.error('notify-gewinnspiel:', error)
    return ok('fehler')
  }
})
