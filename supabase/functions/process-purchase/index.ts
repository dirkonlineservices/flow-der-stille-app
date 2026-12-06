// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import { protokolliereUndAlarmiere, type KaufVersuch } from "../_shared/kaufProtokoll.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Hilfsfunktion: PayPal Access Token generieren
async function getPayPalAccessToken(clientId: string, secret: string) {
  const auth = btoa(`${clientId}:${secret}`);
  const response = await fetch('https://api-m.paypal.com/v1/oauth2/token', {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials'
  });
  
  if (!response.ok) throw new Error("PayPal Token Generierung fehlgeschlagen");
  const data = await response.json();
  return data.access_token;
}

// Hilfsfunktion: Order Status bei PayPal abfragen
async function verifyPayPalOrder(orderId: string, accessToken: string) {
  const response = await fetch(`https://api-m.paypal.com/v2/checkout/orders/${orderId}`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    }
  });
  
  if (!response.ok) throw new Error("PayPal Order Verifizierung fehlgeschlagen");
  return await response.json();
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const logClient = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '');
  // Collected step by step so the catch block can log as much as is known.
  const log: KaufVersuch = { plattform: 'paypal', bezahlt: false, status: 'fehler', waehrung: 'EUR' };

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error("Missing Authorization header");

    const bodyText = await req.text();
    if (!bodyText) throw new Error("Request Body ist leer");
    
    const payload = JSON.parse(bodyText);
    const { transaction_id, product_id, product_name, price, guest_email, guest_name } = payload;
    log.store_produkt_id = product_id ?? null;
    log.transaktion_id = transaction_id ?? null;
    log.email = guest_email ?? null;

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';

    const supabaseClient = createClient(supabaseUrl, supabaseServiceKey);

    // PayPal-Bestellung serverseitig prüfen – ohne Bestätigung durch PayPal keine Freischaltung
    if (!transaction_id || !product_id) {
      throw new Error("transaction_id und product_id sind Pflicht.");
    }
    const paypalClientId = Deno.env.get('PAYPAL_LIVE_CLIENT_ID') || Deno.env.get('VITE_PAYPAL_CLIENT_ID');
    const paypalSecret = Deno.env.get('PAYPAL_LIVE_SECRET') || Deno.env.get('PAYPAL_SECRET');
    if (!paypalClientId || !paypalSecret) {
      throw new Error("PayPal-Zugang fehlt (PAYPAL_LIVE_CLIENT_ID / PAYPAL_LIVE_SECRET).");
    }

    const accessToken = await getPayPalAccessToken(paypalClientId, paypalSecret);
    const orderDetails = await verifyPayPalOrder(transaction_id, accessToken);
    if (orderDetails.status !== 'COMPLETED') {
      throw new Error(`PayPal-Bestellung ist nicht abgeschlossen (Status: ${orderDetails.status}).`);
    }

    const paidAmount = orderDetails.purchase_units?.[0]?.amount;
    const paidValue = parseFloat(paidAmount?.value || '0');
    // PayPal confirmed the order: from here on the customer has paid.
    log.bezahlt = true;
    log.preis = paidValue;
    log.waehrung = paidAmount?.currency_code ?? 'EUR';
    log.email = orderDetails.payer?.email_address || guest_email || null;
    const { data: produktRow } = await supabaseClient
      .from('produkte')
      .select('preis')
      .eq('id', product_id)
      .maybeSingle();
    if (!produktRow) {
      log.status = 'unbekanntes_produkt';
      throw new Error(`Unbekanntes Produkt: ${product_id}`);
    }
    log.db_produkt_id = product_id;
    // Optional web promotion (app_config promo_*): accept the discounted price while it runs.
    // 2 hours grace after promo_ende so orders started just before midnight still unlock.
    let mindestPreis = Number(produktRow.preis);
    const { data: promoRows } = await supabaseClient
      .from('app_config')
      .select('key, value')
      .in('key', ['promo_aktiv', 'promo_rabatt_prozent', 'promo_start', 'promo_ende']);
    if (promoRows && promoRows.length > 0) {
      const promo: Record<string, string> = {};
      promoRows.forEach((row: any) => { promo[row.key] = row.value; });
      const prozent = Math.min(90, Math.max(0, parseInt(promo.promo_rabatt_prozent || '0', 10) || 0));
      const jetzt = Date.now();
      const start = promo.promo_start ? new Date(promo.promo_start).getTime() : -Infinity;
      const ende = promo.promo_ende ? new Date(promo.promo_ende).getTime() + 2 * 60 * 60 * 1000 : Infinity;
      if (promo.promo_aktiv === 'true' && prozent > 0 && jetzt >= start && jetzt <= ende) {
        mindestPreis = Math.round(mindestPreis * (100 - prozent)) / 100;
      }
    }
    if (paidAmount?.currency_code !== 'EUR' || paidValue + 0.001 < mindestPreis) {
      throw new Error(`Bezahlter Betrag ${paidAmount?.value} ${paidAmount?.currency_code} passt nicht zum Produktpreis ${produktRow.preis} EUR (Mindestbetrag ${mindestPreis} EUR).`);
    }
    console.log(`Transaktion ${transaction_id} von PayPal bestätigt (${paidValue} EUR).`);

    let activeUser: any = null;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const supabaseUserClient = createClient(supabaseUrl, supabaseAnonKey, {
          global: { headers: { Authorization: authHeader } }
        });
        const { data: { user } } = await supabaseUserClient.auth.getUser();
        if (user) {
          activeUser = user;
        }
      } catch (authErr) {
        console.warn("User auth header check warning (might be guest):", authErr);
      }
    }

    const verifiedGuestEmail = orderDetails.payer?.email_address || guest_email;
    const userEmail = activeUser?.email || verifiedGuestEmail;
    if (!userEmail) {
      throw new Error("Weder authentifizierter Nutzer noch Gast-E-Mail übermittelt.");
    }

    let activeUserId = activeUser?.id;
    let magicLinkUrl: string | null = null;

    // Wenn Gast-Kauf vorliegt: Magic Link generieren & ggf. User in Supabase Auth anlegen
    if (!activeUserId && verifiedGuestEmail) {
      try {
        const { data: linkData, error: linkErr } = await supabaseClient.auth.admin.generateLink({
          type: 'magiclink',
          email: verifiedGuestEmail,
          options: {
            redirectTo: `https://flow-der-stille.de/danke?order_id=${encodeURIComponent(transaction_id || '')}&product_id=${encodeURIComponent(product_id || '')}&magic=sent`
          }
        });
        if (linkData?.user) {
          activeUserId = linkData.user.id;
          magicLinkUrl = linkData.properties?.action_link || null;
        }
      } catch (linkGenErr) {
        console.warn("Magic link admin generation warning:", linkGenErr);
      }
    }

    console.log(`Starte Security Check für Order ID: ${transaction_id}, User/Gast: ${userEmail}`);

    const paypalOrderId = transaction_id;

    // Einheitliches kaeufe-Schema für ALLE Kaufwege (PayPal, Google Play, Admin-Freischaltung):
    // user_id (Pflicht), produkt_id, order_id (eindeutig, Präfix zeigt die Quelle), preis, waehrung, email,
    // widerruf_verzicht_akzeptiert – ein Eintrag pro Nutzer & Produkt (onConflict: 'user_id,produkt_id').

    // Idempotenz-Sperre: Wurde genau diese PayPal-Bestellung schon gespeichert?
    const { data: existingKauf } = await supabaseClient
      .from('kaeufe')
      .select('id')
      .eq('order_id', paypalOrderId)
      .maybeSingle();

    const isAlreadyCompleted = !!existingKauf;

    // 1. Kauf speichern
    let dbError: any = null;
    if (!activeUserId) {
      dbError = { message: 'Kein Nutzerkonto für den Kauf ermittelt (user_id ist Pflicht).' };
    } else if (!isAlreadyCompleted) {
      const { error } = await supabaseClient
        .from('kaeufe')
        .upsert({
          user_id: activeUserId,
          produkt_id: product_id,
          order_id: paypalOrderId,
          preis: paidValue,
          waehrung: 'EUR',
          email: userEmail,
          widerruf_verzicht_akzeptiert: true
        }, { onConflict: 'user_id,produkt_id' });
      dbError = error;
    }

    log.user_id = activeUserId ?? null;
    log.email = userEmail;
    if (dbError) {
      console.error(`Kauf ${paypalOrderId} konnte NICHT in kaeufe gespeichert werden:`, dbError.message);
      log.status = 'fehler';
      log.fehler = `Kauf nicht gespeichert: ${dbError.message}`;
    } else {
      log.status = 'ok';
    }
    await protokolliereUndAlarmiere(logClient, log);

    // 2. Rollen Update (falls registrierter User)
    if (activeUserId) {
      const { error: roleError } = await supabaseClient
        .from('profiles')
        .update({ is_premium: true, updated_at: new Date().toISOString() }) // profiles hat keine Spalte user_role
        .eq('id', activeUserId);

      if (roleError) console.error("Non-fatal Error Rollen Update:", roleError.message);
    }

    // 3. Transaktionsmail via Resend (nur versenden, wenn die Bestellung nicht bereits verarbeitet war)
    const resendApiKey = Deno.env.get('RESEND_API_KEY');

    if (isAlreadyCompleted) {
      console.log(`[IDEMPOTENCY] Order ${paypalOrderId} war bereits als 'completed' markiert. Mailversand wird übersprungen.`);
    } else if (resendApiKey && userEmail) {
      const magicLinkSection = magicLinkUrl ? `
        <div style="margin: 25px 0; text-align: center;">
          <a href="${magicLinkUrl}" style="background-color: #3b5c3b; color: #ffffff; padding: 14px 28px; text-decoration: none; border-radius: 30px; font-weight: bold; display: inline-block; font-size: 15px;">
            ✦ Mit 1 Klick auf jedem Gerät öffnen &amp; anhören
          </a>
          <p style="font-size: 11px; color: #78716c; margin-top: 8px;">
            Kein Passwort nötig – dein persönlicher Magic Link loggt dich direkt ein.
          </p>
        </div>
      ` : `
        <p>Deine Inhalte stehen ab sofort direkt in der App und im Web-Player für dich bereit.</p>
      `;

      const emailHtml = `
        <div style="font-family: sans-serif; color: #3D3B35; background-color: #F7F6F2; padding: 30px; border-radius: 12px; max-width: 600px; margin: auto;">
          <h2 style="color: #3b5c3b; margin-top: 0; font-family: serif;">Vielen Dank für dein Vertrauen</h2>
          <p>Liebe/r ${guest_name || 'Hörer/in'},</p>
          <p>dein Einmalkauf von <strong>${product_name || 'Flow der Stille Audio'}</strong> war erfolgreich.</p>
          <div style="background: #FFFFFF; padding: 16px; border-radius: 12px; border: 1px solid #E3E1D9; margin: 20px 0;">
            <p style="margin: 4px 0;"><strong>Transaktions-ID:</strong> ${paypalOrderId}</p>
            <p style="margin: 4px 0;"><strong>Betrag:</strong> ${paidValue.toFixed(2).replace('.', ',')} EUR (Einmalkauf • Kein Abo)</p>
            <p style="margin: 4px 0;"><strong>Kauf-E-Mail:</strong> ${userEmail}</p>
          </div>
          ${magicLinkSection}
          <hr style="border: none; border-top: 1px solid #E3E1D9; margin: 25px 0;" />
          <p style="font-size: 12px; color: #78716c; line-height: 1.5;">
            Flow der Stille – Dein sicherer Raum für innere Ruhe.<br/>
            Bei Fragen antworte einfach auf diese E-Mail oder schreibe uns an <a href="mailto:info@flow-der-stille.de" style="color: #3b5c3b;">info@flow-der-stille.de</a>.
          </p>
        </div>
      `;

      try {
        let emailRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${resendApiKey}`
          },
          body: JSON.stringify({
            from: 'Flow der Stille <info@flow-der-stille.de>',
            to: [userEmail],
            subject: `Kaufbestätigung: ${product_name || 'Flow der Stille Premium'}`,
            html: emailHtml
          })
        });

        if (!emailRes.ok) {
          // Fallback to onboarding@resend.dev if custom domain is not verified yet
          await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${resendApiKey}`
            },
            body: JSON.stringify({
              from: 'Flow der Stille <onboarding@resend.dev>',
              to: [userEmail],
              subject: `Kaufbestätigung: ${product_name || 'Flow der Stille Premium'}`,
              html: emailHtml
            })
          });
        }
      } catch (mailErr: any) {
        console.error("Non-fatal Error E-Mail Versand:", mailErr.message);
      }
    }

    // Speichern fehlgeschlagen → Fehler melden (Frontend zeigt Hinweis, Admin schaltet manuell frei)
    if (dbError) {
      return new Response(
        JSON.stringify({ success: false, error: `Kauf nicht gespeichert: ${dbError.message}` }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
      )
    }

    return new Response(
      JSON.stringify({ success: true, message: "Kauf gesichert und verarbeitet." }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    )

  } catch (error: any) {
    console.error("Backend Fehler:", error.message);
    if (log.status !== 'unbekanntes_produkt') log.status = 'fehler';
    log.fehler = String(error?.message || error);
    await protokolliereUndAlarmiere(logClient, log);
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 } 
    )
  }
})
