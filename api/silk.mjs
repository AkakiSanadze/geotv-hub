/* Silk guest-API proxy for old iOS/Safari.
 * Why: api-new.silkgo.ge's certificate chains to DigiCert TLS RSA4096 Root G5,
 * which iOS 15's trust store doesn't include, so WebKit fails the fetch and
 * every Silk-only channel looks offline on iOS 15 devices. Server-side fetch
 * uses the platform trust store; the signed .m3u8 it returns lives on
 * *.itdc.ge (GoGetSSL -> USERTrust -> AAA), which iOS 15 does trust.
 * Usage: GET /api/silk?slug=rustavi2hqnew -> { file: "https://...m3u8?token=..." }
 */
const SILK_API = 'https://api-new.silkgo.ge/api/v1';
const SLUG_RE = /^[A-Za-z0-9_-]{1,64}$/;

let tok = null; // { t, exp }

function fetchWithTimeout(url, opts, ms) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  return fetch(url, Object.assign({}, opts, { signal: ctl.signal })).finally(() => clearTimeout(timer));
}

async function getToken(force) {
  if (!force && tok && tok.exp > Date.now() + 3600e3) return tok.t;
  const r = await fetchWithTimeout(SILK_API + '/auth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ grant_type: 'client_implicit', client_id: 7 })
  }, 8000);
  if (!r.ok) throw new Error('token ' + r.status);
  const j = await r.json();
  if (!j.access_token) throw new Error('token empty');
  tok = { t: j.access_token, exp: Date.now() + (j.expires_in || 86400) * 1000 };
  return tok.t;
}

async function chunk(slug, token) {
  return fetchWithTimeout(SILK_API + '/channel/chunk/' + encodeURIComponent(slug), {
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' }
  }, 8000);
}

export const config = { regions: ['fra1'] };

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'method' });
    return;
  }
  const slug = String((req.query && req.query.slug) || '');
  if (!SLUG_RE.test(slug)) {
    res.status(400).json({ error: 'bad slug' });
    return;
  }
  try {
    let r = await chunk(slug, await getToken(false));
    if (r.status === 401 || r.status === 403) r = await chunk(slug, await getToken(true));
    if (!r.ok) {
      const body = await r.text().catch(() => '');
      res.status(502).json({ error: 'upstream ' + r.status, body: body.slice(0, 300) });
      return;
    }
    const j = await r.json();
    const file = j && j.data && j.data.attributes && j.data.attributes.file;
    if (!file) {
      res.status(502).json({ error: 'no file' });
      return;
    }
    res.status(200).json({ file });
  } catch (e) {
    res.status(502).json({ error: String((e && e.message) || e) });
  }
}
