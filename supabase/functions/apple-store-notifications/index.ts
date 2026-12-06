// Receives App Store Server Notifications V2 (configured in App Store Connect → App-Informationen).
// Apple calls this without a Supabase login, so JWT verification is off for this function.
// Security: the notification body is never trusted. Only the transaction ID is read from it,
// and the transaction itself is re-fetched from the App Store Server API.
//
// What it does:
// - Purchase (ONE_TIME_CHARGE): waits for the app to unlock it, then checks kaeufe. If the
//   purchase is still missing, it logs nicht_freigeschaltet and sends a Telegram alarm.
// - Refund / revoke: removes the unlock from kaeufe and sends a Telegram info.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import { APPLE_PRODUKT_ALIAS, BUNDLE_ID, decodeJwsPayload, fetchAppleTransaction } from "../_shared/appleApi.ts"
import {
  ermittleDbProdukt, meldeErstattung, protokolliereKauf, protokolliereUndAlarmiere, warte, type KaufVersuch,
} from "../_shared/kaufProtokoll.ts"

const supabase = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '')

// How long the app gets to verify and unlock the purchase itself before we raise an alarm.
const WARTEZEIT_MS = 90_000

const ok = () => new Response('ok', { status: 200 })

async function pruefeFreischaltung(log: KaufVersuch, orderPrefix: string) {
  await warte(WARTEZEIT_MS)
  const { data } = await supabase.from('kaeufe').select('id, user_id, email').like('order_id', `${orderPrefix}\\_%`).limit(1)
  if (data && data.length > 0) {
    log.status = 'ok'
    log.user_id = data[0].user_id
    log.email = data[0].email
    await protokolliereKauf(supabase, log)
  } else {
    log.status = 'nicht_freigeschaltet'
    log.fehler = `Apple meldet den Kauf, aber nach ${WARTEZEIT_MS / 1000} s gibt es keinen Eintrag in kaeufe.`
    await protokolliereUndAlarmiere(supabase, log)
  }
}

serve(async (req) => {
  if (req.method !== 'POST') return ok()

  const log: KaufVersuch = { plattform: 'apple', bezahlt: false, status: 'info', quelle: 'store_meldung' }

  try {
    const { signedPayload } = await req.json()
    if (!signedPayload) return ok()

    const note = decodeJwsPayload(signedPayload)
    const typ: string = note.notificationType || '?'
    log.meldung = note.subtype ? `${typ}/${note.subtype}` : typ
    const data = note.data || {}
    if (data.bundleId && data.bundleId !== BUNDLE_ID) return ok()

    if (typ === 'TEST' || !data.signedTransactionInfo) {
      log.fehler = typ === 'TEST' ? 'Testmeldung von Apple' : 'Meldung ohne Transaktion'
      log.umgebung = data.environment ?? null
      await protokolliereKauf(supabase, log)
      return ok()
    }

    // Only the ID is taken from the (unverified) notification; the transaction comes from Apple.
    const unverified = decodeJwsPayload(data.signedTransactionInfo)
    const tx = await fetchAppleTransaction(String(unverified.transactionId))
    if (tx.bundleId !== BUNDLE_ID) return ok()

    const isSandbox = tx.environment === 'Sandbox'
    const orderPrefix = `${isSandbox ? 'APPLE.SANDBOX' : 'APPLE'}.${tx.originalTransactionId || tx.transactionId}`
    log.store_produkt_id = tx.productId
    log.transaktion_id = orderPrefix
    log.preis = typeof tx.price === 'number' ? tx.price / 1000 : null
    log.waehrung = tx.currency ?? null
    log.umgebung = tx.environment ?? null
    log.db_produkt_id = await ermittleDbProdukt(supabase, tx.productId, APPLE_PRODUKT_ALIAS)

    // Refund or revoke: remove the unlock.
    if (tx.revocationDate || typ === 'REFUND' || typ === 'REVOKE') {
      const { data: geloescht } = await supabase.from('kaeufe').delete().like('order_id', `${orderPrefix}\\_%`).select('id')
      log.status = 'erstattet'
      log.fehler = `Erstattung gemeldet (${log.meldung})`
      await protokolliereKauf(supabase, log)
      await meldeErstattung(log, geloescht?.length ?? 0)
      return ok()
    }

    if (typ === 'ONE_TIME_CHARGE') {
      log.bezahlt = !isSandbox
      if (!log.db_produkt_id) {
        log.status = 'unbekanntes_produkt'
        log.fehler = `Store-Produkt ${tx.productId} ist in produkte nicht bekannt (weder id noch play_store_id).`
        await protokolliereUndAlarmiere(supabase, log)
        return ok()
      }
      // Answer Apple right away; the unlock check runs in the background.
      // @ts-ignore EdgeRuntime is provided by the Supabase runtime
      EdgeRuntime.waitUntil(pruefeFreischaltung(log, orderPrefix))
      return ok()
    }

    // Any other notification type: keep it for the record.
    await protokolliereKauf(supabase, log)
    return ok()
  } catch (error: any) {
    console.error('apple-store-notifications:', error)
    log.status = 'fehler'
    log.fehler = String(error?.message || error)
    await protokolliereKauf(supabase, log)
    // Non-2xx makes Apple retry the notification later.
    return new Response('error', { status: 500 })
  }
})
