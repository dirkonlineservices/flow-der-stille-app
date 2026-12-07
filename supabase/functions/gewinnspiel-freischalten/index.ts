// Unlocks the Advent raffle prize (Rauhnächte audiobook) for a drawn winner.
// Admin only: called by hand with the secret GEWINNSPIEL_ADMIN_TOKEN in the x-admin-token header.
// JWT verification is off for this function; the token is the only way in.
//
// POST { "tag": 6, "email": "winner@example.com" }
// - only works for an e-mail that really entered the raffle of that day (gewinnspiel_teilnahmen)
// - creates a passwordless account for that e-mail if there is none (same way as the Magic Link
//   express purchase), so the winner can log in later via "Magic Link anfordern" on /pakete
// - adds a kaeufe row (price 0, order_id GEWINNSPIEL.TAG<tag>.<email>) for the Rauhnächte
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const supabase = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '')
const PREIS_PRODUKT = 'rauhnaechte'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405)
  const expected = Deno.env.get('GEWINNSPIEL_ADMIN_TOKEN') ?? ''
  if (!expected || req.headers.get('x-admin-token') !== expected) return json({ error: 'forbidden' }, 403)

  try {
    const { tag, email: rawEmail } = await req.json()
    const email = String(rawEmail ?? '').trim().toLowerCase()
    if (![6, 13, 21].includes(Number(tag)) || !email) return json({ error: 'tag (6, 13, 21) und email nötig' }, 400)

    const { data: teilnahme } = await supabase.from('gewinnspiel_teilnahmen')
      .select('id, user_id').eq('tag', tag).eq('email', email).maybeSingle()
    if (!teilnahme) return json({ error: 'Diese E-Mail hat an dieser Verlosung nicht teilgenommen.' }, 404)

    // Find or create the account. generateLink(magiclink) creates the user if it does not exist yet.
    let userId: string | null = teilnahme.user_id
    let neuesKonto = false
    if (!userId) {
      const { data, error } = await supabase.auth.admin.generateLink({ type: 'magiclink', email })
      if (error || !data?.user) return json({ error: `Konto konnte nicht angelegt werden: ${error?.message}` }, 500)
      userId = data.user.id
      neuesKonto = !data.user.last_sign_in_at
    }

    const orderId = `GEWINNSPIEL.TAG${tag}.${email}`
    const { data: vorhanden } = await supabase.from('kaeufe').select('id, order_id')
      .eq('user_id', userId).eq('produkt_id', PREIS_PRODUKT).maybeSingle()
    if (vorhanden) {
      return json({ ok: true, hinweis: 'Rauhnächte waren schon freigeschaltet', user_id: userId, order_id: vorhanden.order_id })
    }

    const { error: insErr } = await supabase.from('kaeufe').insert({
      user_id: userId, produkt_id: PREIS_PRODUKT, order_id: orderId, preis: 0, waehrung: 'EUR',
      email, widerruf_verzicht_akzeptiert: true,
    })
    if (insErr) return json({ error: `Freischaltung fehlgeschlagen: ${insErr.message}` }, 500)

    return json({ ok: true, user_id: userId, neues_konto: neuesKonto, order_id: orderId })
  } catch (error: any) {
    console.error('gewinnspiel-freischalten:', error)
    return json({ error: String(error?.message || error) }, 500)
  }
})
