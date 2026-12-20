// GitHub sign-in for /admin, using GitHub's device flow (no client secret needed).
// The browser can't call github.com/login/* directly (no CORS), so this function forwards
// exactly two requests: start a sign-in, and check whether the user has approved it.
// The access token goes straight back to the admin page in the user's own browser; nothing is stored here.
const CLIENT_ID = process.env.GITHUB_CLIENT_ID || 'Ov23li5mwOQKSZnHQLrS';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const form = (o) => new URLSearchParams(o).toString();
  const opts = (o) => ({ method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: form(o) });
  try {
    let r;
    if (body.step === 'start') {
      r = await fetch('https://github.com/login/device/code', opts({ client_id: CLIENT_ID, scope: 'public_repo' }));
    } else if (body.step === 'poll' && typeof body.device_code === 'string') {
      r = await fetch('https://github.com/login/oauth/access_token', opts({ client_id: CLIENT_ID, device_code: body.device_code, grant_type: 'urn:ietf:params:oauth:grant-type:device_code' }));
    } else {
      return res.status(400).json({ error: 'bad_request' });
    }
    const j = await r.json();
    return res.status(200).json(j);
  } catch (e) {
    return res.status(502).json({ error: 'github_unreachable' });
  }
}
