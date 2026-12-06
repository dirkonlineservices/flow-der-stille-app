// Receives Google Play Real-time Developer Notifications (RTDN) via a Pub/Sub push subscription.
// Pub/Sub calls this without a Supabase login, so JWT verification is off for this function.
// Security: the push URL carries a secret (?token=…, secret RTDN_TOKEN). The notification body is
// never trusted: every purchase is re-fetched from the Google Play Developer API.
//
// What it does:
// - Purchase (oneTimeProductNotification type 1): waits for the app to unlock it, then checks
//   kaeufe. If the purchase is still missing, it logs nicht_freigeschaltet and sends a Telegram alarm.
// - Voided purchase (refund/chargeback): removes the unlock from kaeufe and sends a Telegram info.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import { google } from "https://esm.sh/googleapis@126.0.1"
import {
  ermittleDbProdukt, meldeErstattung, protokolliereKauf, protokolliereUndAlarmiere, warte, type KaufVersuch,
} from "../_shared/kaufProtokoll.ts"

const PACKAGE_NAME = 'app.flowderstille.de'
const supabase = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '')

// How long the app gets to verify and unlock the purchase itself before we raise an alarm.
const WARTEZEIT_MS = 90_000

const ok = () => new Response('ok', { status: 200 })
const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`)

const androidPublisher = () => {
  const raw = Deno.env.get('GOOGLE_SERVICE_ACCOUNT') || Deno.env.get('GOOGLE_PLAY_SERVICE_ACCOUNT') || '{}'
  const credentials = JSON.parse(raw)
  if (!credentials.client_email) throw new Error('Google-Zugang fehlt (GOOGLE_SERVICE_ACCOUNT).')
  const auth = new google.auth.GoogleAuth({ credentials, scopes: ['https://www.googleapis.com/auth/androidpublisher'] })
  return google.androidpublisher({ version: 'v3', auth })
}

async function pruefeFreischaltung(log: KaufVersuch, orderId: string) {
  await warte(WARTEZEIT_MS)
  const { data } = await supabase.from('kaeufe').select('id, user_id, email')
    .like('order_id', `${escapeLike(orderId)}\\_%`).limit(1)
  if (data && data.length > 0) {
    log.status = 'ok'
    log.user_id = data[0].user_id
    log.email = data[0].email
    await protokolliereKauf(supabase, log)
  } else {
    log.status = 'nicht_freigeschaltet'
    log.fehler = `Google meldet den Kauf, aber nach ${WARTEZEIT_MS / 1000} s gibt es keinen Eintrag in kaeufe.`
    await protokolliereUndAlarmiere(supabase, log)
  }
}

serve(async (req) => {
  if (req.method !== 'POST') return ok()

  const expected = Deno.env.get('RTDN_TOKEN') ?? ''
  const token = new URL(req.url).searchParams.get('token') ?? ''
  if (!expected || token !== expected) return new Response('forbidden', { status: 403 })

  const log: KaufVersuch = { plattform: 'google', bezahlt: false, status: 'info', quelle: 'store_meldung' }

  try {
    const body = await req.json()
    const raw = body?.message?.data
    if (!raw) return ok()
    const note = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(raw), (c) => c.charCodeAt(0))))
    if (note.packageName && note.packageName !== PACKAGE_NAME) return ok()

    if (note.testNotification) {
      log.meldung = 'TEST'
      log.fehler = 'Testmeldung von Google Play'
      await protokolliereKauf(supabase, log)
      return ok()
    }

    // Refund / chargeback / revoked purchase
    if (note.voidedPurchaseNotification) {
      const v = note.voidedPurchaseNotification
      log.meldung = `VOIDED/${v.refundType ?? ''}`
      log.transaktion_id = v.orderId ?? null
      let geloescht = 0
      if (v.orderId) {
        for (const o of [v.orderId, `GPA.TEST-${v.orderId}`]) {
          const { data: rows } = await supabase.from('kaeufe').delete()
            .like('order_id', `${escapeLike(o)}\\_%`).select('id, produkt_id')
          geloescht += rows?.length ?? 0
          if (rows?.[0]?.produkt_id) log.db_produkt_id = rows[0].produkt_id
        }
      }
      log.status = 'erstattet'
      log.fehler = 'Erstattung/Storno von Google gemeldet'
      await protokolliereKauf(supabase, log)
      await meldeErstattung(log, geloescht)
      return ok()
    }

    const p = note.oneTimeProductNotification
    if (!p) {
      log.meldung = 'ANDERE'
      await protokolliereKauf(supabase, log)
      return ok()
    }

    // notificationType: 1 = purchased, 2 = canceled (pending purchase cancelled)
    log.meldung = p.notificationType === 1 ? 'ONE_TIME_PRODUCT_PURCHASED' : `ONE_TIME_PRODUCT_${p.notificationType}`
    log.store_produkt_id = p.sku ?? null
    if (p.notificationType !== 1) {
      await protokolliereKauf(supabase, log)
      return ok()
    }

    // Re-fetch the purchase from Google; the notification itself is not trusted.
    const purchase = await androidPublisher().purchases.products.get({
      packageName: PACKAGE_NAME, productId: p.sku, token: p.purchaseToken,
    })
    const d = purchase.data
    if (d.purchaseState !== 0) {
      log.fehler = `purchaseState ${d.purchaseState} (nicht abgeschlossen)`
      await protokolliereKauf(supabase, log)
      return ok()
    }
    const isTest = d.purchaseType === 0
    const googleOrderId = d.orderId || `GPA.${String(p.purchaseToken).substring(0, 16)}`
    const orderId = isTest ? `GPA.TEST-${googleOrderId}` : googleOrderId
    log.transaktion_id = orderId
    log.umgebung = isTest ? 'Test' : 'Production'
    log.bezahlt = !isTest
    log.db_produkt_id = await ermittleDbProdukt(supabase, p.sku)

    if (!log.db_produkt_id) {
      log.status = 'unbekanntes_produkt'
      log.fehler = `Store-Produkt ${p.sku} ist in produkte nicht bekannt (weder id noch play_store_id).`
      await protokolliereUndAlarmiere(supabase, log)
      return ok()
    }

    // Answer Pub/Sub right away; the unlock check runs in the background.
    // @ts-ignore EdgeRuntime is provided by the Supabase runtime
    EdgeRuntime.waitUntil(pruefeFreischaltung(log, orderId))
    return ok()
  } catch (error: any) {
    console.error('google-play-notifications:', error)
    log.status = 'fehler'
    log.fehler = String(error?.message || error)
    await protokolliereKauf(supabase, log)
    // Non-2xx makes Pub/Sub retry the message later.
    return new Response('error', { status: 500 })
  }
})
