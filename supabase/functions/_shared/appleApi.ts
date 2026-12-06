// App Store Server API helpers (shared by store notification handling).
const APPLE_KEY_ID = Deno.env.get('APPLE_IAP_KEY_ID') ?? '';
const APPLE_ISSUER_ID = Deno.env.get('APPLE_IAP_ISSUER_ID') ?? '';
const APPLE_PRIVATE_KEY = Deno.env.get('APPLE_IAP_PRIVATE_KEY') ?? '';
export const BUNDLE_ID = 'app.flowderstille.de';

// App Store product IDs that differ from produkte.play_store_id (checked in App Store Connect 06.12.2026).
export const APPLE_PRODUKT_ALIAS: Record<string, string> = {
  'fds_selbsthypnose_fokus': 'selbsthypnose_fokus&konzentration',
};

const APPLE_API_PRODUCTION = 'https://api.storekit.itunes.apple.com';
const APPLE_API_SANDBOX = 'https://api.storekit-sandbox.itunes.apple.com';

const base64url = (bytes: Uint8Array | string): string => {
  const bin = typeof bytes === 'string' ? bytes : String.fromCharCode(...bytes);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

// Reads the payload of a JWS WITHOUT verifying it. Only use on data fetched from Apple over TLS,
// or to find an ID that is then re-fetched from Apple.
export const decodeJwsPayload = (jws: string): any => {
  const part = jws.split('.')[1] || '';
  const b64 = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=');
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))));
};

const createAppleApiToken = async (): Promise<string> => {
  if (!APPLE_KEY_ID || !APPLE_ISSUER_ID || !APPLE_PRIVATE_KEY) {
    throw new Error('Apple-Schlüssel fehlen (APPLE_IAP_KEY_ID, APPLE_IAP_ISSUER_ID, APPLE_IAP_PRIVATE_KEY).');
  }
  const pem = APPLE_PRIVATE_KEY
    .replace(/\\n/g, '\n')
    .replace(/-----(BEGIN|END) PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const keyData = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', keyData, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: 'ES256', kid: APPLE_KEY_ID, typ: 'JWT' }));
  const payload = base64url(JSON.stringify({
    iss: APPLE_ISSUER_ID, iat: now, exp: now + 20 * 60, aud: 'appstoreconnect-v1', bid: BUNDLE_ID,
  }));
  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(`${header}.${payload}`),
  );
  return `${header}.${payload}.${base64url(new Uint8Array(signature))}`;
};

// Fetch a transaction directly from Apple: production first, sandbox (TestFlight) on 404.
export const fetchAppleTransaction = async (transactionId: string): Promise<any> => {
  const token = await createAppleApiToken();
  for (const baseUrl of [APPLE_API_PRODUCTION, APPLE_API_SANDBOX]) {
    const res = await fetch(`${baseUrl}/inApps/v1/transactions/${encodeURIComponent(transactionId)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 404) continue;
    if (!res.ok) throw new Error(`App Store Server API antwortet mit ${res.status}: ${await res.text()}`);
    const { signedTransactionInfo } = await res.json();
    return decodeJwsPayload(signedTransactionInfo);
  }
  throw new Error('Transaktion bei Apple nicht gefunden.');
};
