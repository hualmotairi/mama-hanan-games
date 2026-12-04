/* worker/notify.js: Cloudflare Worker that sends "your turn" pushes through Firebase Cloud Messaging.
   Secret SA = the Firebase service account JSON. A request needs the family code, the same secret the site uses. */
const DB = 'https://mama-hanan-games-default-rtdb.europe-west1.firebasedatabase.app';
const SITE = 'https://hualmotairi.github.io/mama-hanan-games/';
const CORS = { 'access-control-allow-origin': 'https://hualmotairi.github.io', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST, OPTIONS' };
const b64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const enc = o => b64url(new TextEncoder().encode(JSON.stringify(o)));

let cached = null; // Google access token, reused until a minute before it expires
async function accessToken(sa) {
  if (cached && cached.exp > Date.now() + 60e3) return cached.token;
  const now = Math.floor(Date.now() / 1000);
  const unsigned = enc({ alg: 'RS256', typ: 'JWT' }) + '.' + enc({
    iss: sa.client_email, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
    scope: 'https://www.googleapis.com/auth/firebase.messaging https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email'
  });
  const der = Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----|\s/g, '')), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned)));
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + unsigned + '.' + b64url(sig)
  });
  const j = await r.json();
  if (!j.access_token) throw new Error('google token: ' + r.status);
  cached = { token: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return cached.token;
}

export default {
  async fetch(req, env) {
    const out = (body, status = 200) => Response.json(body, { status, headers: CORS });
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (req.method !== 'POST') return out({ error: 'POST only' }, 405);
    const { code, to, title, body, url, tag } = await req.json().catch(() => ({}));
    if (!/^[a-z0-9-]{4,40}$/.test(code || '') || typeof to !== 'string' || !to || to.length > 40) return out({ error: 'bad request' }, 400);
    const sa = JSON.parse(env.SA), auth = { authorization: 'Bearer ' + await accessToken(sa) };
    const fam = await (await fetch(`${DB}/f/${code}/family.json`, { headers: auth })).json();
    if (!Array.isArray(fam) || !fam.some(p => p && p.n === to)) return out({ error: 'unknown' }, 404);
    const path = `${DB}/f/${code}/push/${encodeURIComponent(to)}`;
    const tokens = await (await fetch(path + '.json', { headers: auth })).json() || {};
    const link = typeof url === 'string' && url.startsWith(SITE) ? url : SITE;
    let sent = 0;
    for (const [k, token] of Object.entries(tokens)) {
      const r = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
        method: 'POST', headers: { ...auth, 'content-type': 'application/json' },
        // data only: the site's service worker shows it, after closing the older note with the same tag (iPhones don't replace by tag)
        body: JSON.stringify({ message: { token, data: { title: String(title || '').slice(0, 80), body: String(body || '').slice(0, 200), link, tag: typeof tag === 'string' ? tag.slice(0, 60) : '' }, webpush: { headers: { Urgency: 'high' } } } })
      });
      if (r.ok) sent++;
      else if (r.status === 404) await fetch(`${path}/${encodeURIComponent(k)}.json`, { method: 'DELETE', headers: auth }); // phone unsubscribed or app removed
    }
    return out({ sent });
  }
};
