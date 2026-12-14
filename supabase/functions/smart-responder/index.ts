import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders, status: 200 })
  }

  try {
    const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')
    
    if (!RESEND_API_KEY) {
      throw new Error('Missing Resend API Key')
    }

    const { name, email, message, honeypot } = await req.json()

    // Customer address as Reply-To on the notification, so "Antworten" in info@ reaches the customer
    const cleanEmail = String(email ?? '').trim()
    const replyTo = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(cleanEmail) ? cleanEmail : undefined

    if (honeypot) {
      return new Response(JSON.stringify({ success: true, note: 'bot_ignored' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      })
    }

    // Paralleler Versand beider Mails für optimale Performance
    const [userRes, adminRes] = await Promise.all([
      // 1. Autoresponder an den Nutzer
      fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${RESEND_API_KEY}`
        },
        body: JSON.stringify({
          from: 'Flow der Stille <info@flow-der-stille.de>', 
          to: email,
          subject: 'Deine Nachricht ist angekommen – Flow der Stille',
          text: `Hallo ${name},\n\nvielen Dank für deine Nachricht und dein Vertrauen.\n\nWir haben dein Anliegen erhalten. Wir schauen uns deine Rückmeldung in Ruhe an und melden uns so schnell wie möglich bei dir zurück.\n\nBis dahin wünschen wir dir einen entspannten Tag.\n\nHerzliche Grüße\nDas Team von Flow der Stille\n\n---\nFlow der Stille\nhttps://flow-der-stille.de`
        })
      }),
      // 2. Notification an deinen Posteingang
      fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${RESEND_API_KEY}`
        },
        body: JSON.stringify({
          from: 'System Flow der Stille <info@flow-der-stille.de>',
          to: 'info@flow-der-stille.de',
          ...(replyTo ? { reply_to: replyTo } : {}),
          subject: `Neue Kontaktanfrage von ${name}`,
          text: `Name: ${name}\nEmail: ${email}\n\nNachricht:\n${message}`
        })
      })
    ]);

    if (!userRes.ok || !adminRes.ok) {
        const errorText = await userRes.text() || await adminRes.text();
        throw new Error(`Resend API Error: ${errorText}`);
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })

  } catch (error) {
    console.error("Function error:", error.message)
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})