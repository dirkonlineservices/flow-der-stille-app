// Version: 1.2.1 - Nur von Google bestätigte Käufe, Käufer aus dem Login-Token
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import { ermittleDbProdukt, protokolliereUndAlarmiere, type KaufVersuch } from "../_shared/kaufProtokoll.ts"
import { google } from "https://esm.sh/googleapis@126.0.1"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''

// 🗺️ Exakte Zuordnung der Produkt-IDs (Play Store ID <-> Supabase DB ID)
const PLAY_TO_DB_MAP: Record<string, string> = {
  // Hörbücher
  'fds_mensch_sein': 'mensch_sein',
  'fds_schmetterling': 'hoerbuch_der_tag_an_dem_der_schmetterling_erwachte',
  'fds_seele_wind': 'wo_die_seele_den_wind_beruehrt',
  'fds_rauhnaechte': 'rauhnaechte',

  // Selbsthypnosen & Meditationen
  'fds_selbsthypnose_selbstbewusstsein': 'selbshypnose_mehr_selbsbewusstsein_&_inneres_vertrauen',
  'fds_hypnose_selbstbewusstsein': 'selbshypnose_mehr_selbsbewusstsein_&_inneres_vertrauen',
  'fds_herzoeffnung_meditation': 'meditation_zur_herzoeffnung',
  'fds_meditation_loslassen': 'meditation_loslassen',
  'fds_selbsthypnose_gesunde_ernaehrung': 'selbsthypnose_ernaehrung',
  'fds_hypnose_gesunde_ernaehrung': 'selbsthypnose_ernaehrung',
  'fds_selbsthypnose_fokus_absolute_konzentration': 'selbsthypnose_fokus&konzentration',
  'fds_hypnose_fokus': 'selbsthypnose_fokus&konzentration',
  'fds_herzkompass_meditation': 'meditation_herzkompass',
  'fds_meditation_inneres_kind': 'meditation_inneres_kind',
  'fds_meditation_innere_ruhe': 'meditation_innere_ruhe',
  'fds_pmr_basis': 'pmr_basis',
  'fds_gefuehrte_atemuebung': 'gefuehrte_atemuebung'
};

const DB_TO_PLAY_MAP: Record<string, string> = {
  // Hörbücher
  'mensch_sein': 'fds_mensch_sein',
  'hoerbuch_mensch_sein': 'fds_mensch_sein',
  'hoerbuch_der_tag_an_dem_der_schmetterling_erwachte': 'fds_schmetterling',
  'wo_die_seele_den_wind_beruehrt': 'fds_seele_wind',
  'hoerbuch_wo_die_seele_den_wind_beruehrt': 'fds_seele_wind',
  'rauhnaechte': 'fds_rauhnaechte',

  // Selbsthypnosen & Meditationen
  'selbshypnose_mehr_selbsbewusstsein_&_inneres_vertrauen': 'fds_selbsthypnose_selbstbewusstsein',
  'selbsthypnose_mehr_selbstbewusstsein_&_inneres_vertrauen': 'fds_selbsthypnose_selbstbewusstsein',
  'meditation_zur_herzoeffnung': 'fds_herzoeffnung_meditation',
  'meditation_loslassen': 'fds_meditation_loslassen',
  'selbsthypnose_ernaehrung': 'fds_selbsthypnose_gesunde_ernaehrung',
  'selbsthypnose_fokus&konzentration': 'fds_selbsthypnose_fokus_absolute_konzentration',
  'selbsthypnose_fokus_konzentration': 'fds_selbsthypnose_fokus_absolute_konzentration',
  'meditation_herzkompass': 'fds_herzkompass_meditation',
  'meditation_inneres_kind': 'fds_meditation_inneres_kind',
  'meditation_innere_ruhe': 'fds_meditation_innere_ruhe',
  'pmr_basis': 'fds_pmr_basis',
  'gefuehrte_atemuebung': 'fds_gefuehrte_atemuebung'
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey)
  // Collected step by step so the catch block can log as much as is known.
  const log: KaufVersuch = { plattform: 'google', bezahlt: false, status: 'fehler', waehrung: 'EUR' };

  try {
    const { productId, purchaseToken, price = 1.99 } = await req.json()
    log.store_produkt_id = productId ?? null;
    log.preis = price;

    if (!purchaseToken || !productId) {
      throw new Error('Fehlende Parameter: purchaseToken oder productId erforderlich.');
    }

    // Play Store ID from the request; the DB ID is resolved after Google confirmed the purchase
    const playProductId = DB_TO_PLAY_MAP[productId] || productId;
    log.store_produkt_id = playProductId;

    // Käufer nur aus dem Login-Token bestimmen, nie aus dem Request-Body
    let userId: string | null = null;
    const jwt = (req.headers.get('Authorization') || '').replace('Bearer ', '');
    if (jwt) {
      const { data: authData } = await supabase.auth.getUser(jwt);
      userId = authData?.user?.id ?? null;
    }
    log.user_id = userId;

    // 1. Google API Authentifizierung
    const rawCredentials = Deno.env.get('GOOGLE_SERVICE_ACCOUNT') || Deno.env.get('GOOGLE_PLAY_SERVICE_ACCOUNT') || '{}';
    const googleCredentials = JSON.parse(rawCredentials);

    if (!googleCredentials.client_email) {
      throw new Error('Google-Zugang fehlt (GOOGLE_SERVICE_ACCOUNT).');
    }

    const auth = new google.auth.GoogleAuth({
      credentials: googleCredentials,
      scopes: ['https://www.googleapis.com/auth/androidpublisher'],
    })
    const androidpublisher = google.androidpublisher({ version: 'v3', auth })

    // 2. Kauf bei Google validieren – ohne Bestätigung durch Google keine Freischaltung
    const purchase = await androidpublisher.purchases.products.get({
      packageName: 'app.flowderstille.de',
      productId: playProductId,
      token: purchaseToken,
    })

    // purchaseState: 0 = Gekauft, 1 = Storniert/Erstattet, 2 = Ausstehend
    if (purchase.data.purchaseState === 2) {
      throw new Error('Zahlung bei Google Play noch ausstehend.');
    }
    const isRefunded = purchase.data.purchaseState === 1;
    const isTestToken = purchase.data.purchaseType === 0; // Lizenztester-Kauf
    const googleOrderId = purchase.data.orderId || `GPA.${purchaseToken.substring(0, 16)}`;
    // Testkäufe kennzeichnen, damit die Telegram-Meldung sie als 🧪 ausweist
    const orderId = isTestToken ? `GPA.TEST-${googleOrderId}` : googleOrderId;
    // Google confirmed the purchase: from here on the customer has paid (test purchases cost nothing).
    log.bezahlt = !isRefunded && !isTestToken;
    log.transaktion_id = orderId;
    log.umgebung = isTestToken ? 'Test' : 'Production';

    const dbProductId = await ermittleDbProdukt(supabase, playProductId, PLAY_TO_DB_MAP);
    log.db_produkt_id = dbProductId;
    if (!dbProductId && !isRefunded) {
      log.status = 'unbekanntes_produkt';
      log.fehler = `Store-Produkt ${playProductId} ist in produkte nicht bekannt (weder id noch play_store_id).`;
      await protokolliereUndAlarmiere(supabase, log);
      return new Response(JSON.stringify({ success: false, error: 'Kauf erhalten, Freischaltung folgt. Bitte kontaktiere uns, falls sie fehlt.' }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    // Transaktion bei Google Play zwingend bestätigen (acknowledge)
    if (!isRefunded && purchase.data.acknowledgementState === 0) {
      try {
        await androidpublisher.purchases.products.acknowledge({
          packageName: 'app.flowderstille.de',
          productId: playProductId,
          token: purchaseToken,
          requestBody: { developerPayload: userId ?? 'guest' }
        });
      } catch (ackErr) {
        console.warn("Acknowledge Notice:", ackErr);
      }
    }

    // Wenn der Kauf bei Google erstattet wurde: Entferne ihn aus public.kaeufe!
    if (isRefunded) {
      if (userId) {
        await supabase
          .from('kaeufe')
          .delete()
          .eq('user_id', userId)
          .in('produkt_id', [dbProductId, playProductId, productId].filter(Boolean));
      }
      log.status = 'erstattet';
      await protokolliereUndAlarmiere(supabase, log);

      return new Response(JSON.stringify({ 
        success: false, 
        refunded: true, 
        error: "Dieser Kauf wurde bei Google Play erstattet." 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    // Ermittle User-ID (auch für Gäste ohne aktiven Account)
    let userEmail: string | undefined;
    const targetUserIds: string[] = [];

    const isGuest = !userId;

    if (isGuest) {
      // Automatischer Gast-Account für diese Google Play Bestellung
      const safeId = orderId ? orderId.toLowerCase().replace(/[^a-z0-9]/g, '') : `gplay_${Date.now()}`;
      const gastEmail = `gplay-gast-${safeId}@flow-der-stille.de`;

      try {
        const { data: usersData } = await supabase.auth.admin.listUsers();
        let gastUser = usersData?.users?.find((u: any) => u.email?.toLowerCase() === gastEmail);

        if (!gastUser) {
          const { data: newU, error: crErr } = await supabase.auth.admin.createUser({
            email: gastEmail,
            email_confirm: true,
            user_metadata: {
              is_guest: true,
              source: 'google_play_inapp',
              order_id: orderId
            }
          });
          if (newU?.user) {
            gastUser = newU.user;
            await supabase.from('profiles').upsert({
              id: gastUser.id,
              email: gastEmail,
              is_premium: true
            });
          }
        }

        if (gastUser) {
          targetUserIds.push(gastUser.id);
          userEmail = `Google Play Gast (${orderId})`;
        }
      } catch (gErr) {
        console.warn("Gast-User Erstellung fehlgeschlagen:", gErr);
      }
    } else {
      targetUserIds.push(userId!);
      try {
        const { data: userData } = await supabase.auth.admin.getUserById(userId!);
        userEmail = userData?.user?.email;

        if (userEmail) {
          const cleanEmail = userEmail.toLowerCase().trim();
          let aliasEmail: string | null = null;
          if (cleanEmail.endsWith('@gmail.com')) {
            aliasEmail = cleanEmail.replace('@gmail.com', '@googlemail.com');
          } else if (cleanEmail.endsWith('@googlemail.com')) {
            aliasEmail = cleanEmail.replace('@googlemail.com', '@gmail.com');
          }

          if (aliasEmail) {
            const { data: aliasProfiles } = await supabase
              .from('profiles')
              .select('id')
              .in('email', [cleanEmail, aliasEmail]);

            if (aliasProfiles && aliasProfiles.length > 0) {
              aliasProfiles.forEach((p: any) => {
                if (p.id && !targetUserIds.includes(p.id)) {
                  targetUserIds.push(p.id);
                }
              });
            }
          }
        }
      } catch (uErr) {
        console.warn("Could not fetch user email for alias matching:", uErr);
      }
    }

    // 🔒 Idempotenz-Sperre: Prüfe vorab, ob dieser Kauf bereits existiert
    const { data: existingKauf } = await supabase
      .from('kaeufe')
      .select('id')
      .in('user_id', targetUserIds)
      .in('produkt_id', [dbProductId, playProductId, productId])
      .limit(1)
      .maybeSingle();

    const isAlreadyPurchased = !!existingKauf;

    // 3. In der zentralen Datenbank-Tabelle public.kaeufe speichern mit Spalte 'preis' & onConflict: 'user_id,produkt_id'
    const purchasesToInsert = targetUserIds.map((uid, idx) => ({
      user_id: uid,
      produkt_id: dbProductId,
      preis: price,
      waehrung: 'EUR',
      // Gleiches Format wie der direkte App-Eintrag (googlePlayVerification.ts); weitere verknüpfte Konten mit Suffix
      order_id: idx === 0 ? `${orderId}_${dbProductId}` : `${orderId}_${dbProductId}_${idx}`,
      email: userEmail || null,
      created_at: new Date().toISOString(),
      widerruf_verzicht_akzeptiert: true
    }));

    const { error: dbError1 } = await supabase
      .from('kaeufe')
      .upsert(purchasesToInsert, { onConflict: 'user_id,produkt_id' });

    if (dbError1) {
      throw new Error(`Kauf konnte nicht gespeichert werden: ${dbError1.message}`);
    }

    // Profil-Status auf is_premium = true setzen für alle verknüpften Accounts
    await supabase
      .from('profiles')
      .update({ 
        is_premium: true, 
        updated_at: new Date().toISOString() 
      })
      .in('id', targetUserIds);

    log.status = 'ok';
    log.user_id = targetUserIds[0] ?? userId;
    log.email = userEmail ?? null;
    await protokolliereUndAlarmiere(supabase, log);

    // 📩 Kaufbestätigung per E-Mail versenden via Resend (NUR bei echten NEUKÄUFEN! Keine Test-Token, keine Duplikate!)
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    if (resendApiKey && userEmail && !isAlreadyPurchased && !isTestToken) {
      try {
        const emailHtml = `
          <div style="font-family: sans-serif; color: #3D3B35; background-color: #F7F6F2; padding: 30px; border-radius: 12px;">
            <h2 style="color: #8A9A8A; margin-top: 0;">Vielen Dank für dein Vertrauen</h2>
            <p>Dein Kauf über Google Play war erfolgreich.</p>
            <div style="background: #FFFFFF; padding: 15px; border-radius: 8px; border: 1px solid #E3E1D9; margin: 20px 0;">
              <p style="margin: 5px 0;"><strong>Bestell-ID:</strong> ${orderId}</p>
              <p style="margin: 5px 0;"><strong>Zahlungsmethode:</strong> Google Play</p>
              <p style="margin: 5px 0;"><strong>Betrag:</strong> ${price || '1.99'} EUR</p>
            </div>
            <p>Deine Inhalte stehen ab sofort sowohl in der App als auch auf der Webseite für dich bereit.</p>
            <hr style="border: none; border-top: 1px solid #E3E1D9; margin: 20px 0;" />
            <p style="font-size: 12px; color: #78716c;">Flow der Stille – Dein sicherer Raum für innere Ruhe.<br/>Kontakt: info@flow-der-stille.de</p>
          </div>
        `;

        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${resendApiKey}`
          },
          body: JSON.stringify({
            from: 'Flow der Stille <info@flow-der-stille.de>',
            to: [userEmail],
            subject: 'Kaufbestätigung: Flow der Stille Premium',
            html: emailHtml
          })
        });
      } catch (mErr) {
        console.warn("Non-fatal Resend email notice:", mErr);
      }
    } else if (isAlreadyPurchased) {
      console.log(`[IDEMPOTENCY] Product ${dbProductId} for user ${userId} was already purchased. Resend email skipped.`);
    } else if (isTestToken) {
      console.log(`[TEST_TOKEN] Test token processed. Resend email skipped.`);
    }

    return new Response(JSON.stringify({ 
      success: true, 
      orderId: orderId 
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    })

  } catch (error: any) {
    console.error('verify-google-play-purchase:', error);
    log.status = 'fehler';
    log.fehler = String(error?.message || error);
    await protokolliereUndAlarmiere(supabase, log);
    return new Response(JSON.stringify({ success: false, error: error.message || 'Verifizierungsfehler' }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    })
  }
})
