// Shared purchase logging, product resolution and Telegram alerts for all purchase functions.
// Nothing in here may throw: logging and alerting must never break a purchase.

export type KaufVersuch = {
  plattform: 'apple' | 'google' | 'paypal';
  store_produkt_id?: string | null;
  db_produkt_id?: string | null;
  transaktion_id?: string | null;
  user_id?: string | null;
  email?: string | null;
  preis?: number | null;
  waehrung?: string | null;
  bezahlt: boolean;
  status: 'ok' | 'fehler' | 'unbekanntes_produkt' | 'erstattet' | 'nicht_freigeschaltet' | 'info';
  fehler?: string | null;
  umgebung?: string | null;
  quelle?: 'app' | 'store_meldung';
  meldung?: string | null;
};

const PLATTFORM_NAME: Record<string, string> = { apple: 'App Store', google: 'Google Play', paypal: 'PayPal' };

export async function protokolliereKauf(supabase: any, v: KaufVersuch): Promise<void> {
  try {
    const { error } = await supabase.from('kauf_versuche').insert(v);
    if (error) console.error('kauf_versuche insert failed:', error.message);
  } catch (e) {
    console.error('kauf_versuche insert failed:', e);
  }
}

export async function sendeTelegramAlarm(text: string): Promise<void> {
  try {
    const botToken = Deno.env.get('TELEGRAM_BOT_TOKEN');
    const chatId = Deno.env.get('TELEGRAM_CHAT_ID');
    if (!botToken || !chatId) {
      console.error('Telegram alert skipped: TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID missing');
      return;
    }
    // Plain text (no parse_mode) so product IDs with _ or & cannot break the message.
    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
    });
  } catch (e) {
    console.error('Telegram alert failed:', e);
  }
}

// Log the attempt and, if money was taken but nothing was unlocked, alert on Telegram.
export async function protokolliereUndAlarmiere(supabase: any, v: KaufVersuch): Promise<void> {
  await protokolliereKauf(supabase, v);
  if (v.bezahlt && v.status !== 'ok' && v.status !== 'erstattet' && v.status !== 'info') {
    const zeit = new Date().toLocaleString('de-DE', { timeZone: 'Europe/Berlin' });
    const betrag = v.preis != null ? `${v.preis} ${v.waehrung || ''}`.trim() : 'unbekannt';
    const text =
      `⚠️ Bezahlt, aber NICHT freigeschaltet\n\n` +
      `Weg: ${PLATTFORM_NAME[v.plattform] || v.plattform}\n` +
      `Zeit: ${zeit}\n` +
      `Store-Produkt: ${v.store_produkt_id || '?'}\n` +
      `DB-Produkt: ${v.db_produkt_id || 'nicht gefunden'}\n` +
      `Betrag: ${betrag}\n` +
      `Kunde: ${v.email || v.user_id || 'Gast'}\n` +
      `Transaktion: ${v.transaktion_id || '?'}\n` +
      `Fehler: ${v.fehler || v.status}\n` +
      `Quelle: ${v.quelle === 'store_meldung' ? 'Meldung vom Store' : 'App/Webseite'}\n\n` +
      `Details: Tabelle kauf_versuche`;
    await sendeTelegramAlarm(text);
  }
}

// Resolve a store product ID to the produkte.id. Order: produkte.id, produkte.play_store_id,
// then the legacy alias map. Returns null when the product is unknown.
export async function ermittleDbProdukt(
  supabase: any,
  storeProduktId: string,
  aliasMap: Record<string, string> = {}
): Promise<string | null> {
  const kandidaten = [storeProduktId, aliasMap[storeProduktId]].filter(Boolean) as string[];
  try {
    const { data: perId } = await supabase.from('produkte').select('id').in('id', kandidaten).limit(1);
    if (perId && perId.length > 0) return perId[0].id;
    const { data: perStore } = await supabase
      .from('produkte').select('id').eq('play_store_id', storeProduktId).limit(1);
    if (perStore && perStore.length > 0) return perStore[0].id;
  } catch (e) {
    console.error('produkte lookup failed:', e);
    // DB lookup failed: fall back to the alias map so a known product still unlocks.
    return aliasMap[storeProduktId] || null;
  }
  return null;
}

// Info message for refunds reported by a store (no alarm emoji, but worth knowing).
export async function meldeErstattung(v: KaufVersuch, geloescht: number): Promise<void> {
  const zeit = new Date().toLocaleString('de-DE', { timeZone: 'Europe/Berlin' });
  await sendeTelegramAlarm(
    `↩️ Erstattung gemeldet\n\n` +
    `Weg: ${PLATTFORM_NAME[v.plattform] || v.plattform}\n` +
    `Zeit: ${zeit}\n` +
    `Produkt: ${v.db_produkt_id || v.store_produkt_id || '?'}\n` +
    `Transaktion: ${v.transaktion_id || '?'}\n` +
    `Freischaltung entfernt: ${geloescht > 0 ? `ja (${geloescht})` : 'kein Eintrag gefunden'}`
  );
}

export const warte = (ms: number) => new Promise((r) => setTimeout(r, ms));
