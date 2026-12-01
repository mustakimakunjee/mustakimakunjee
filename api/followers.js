// Returns live Facebook Page follower counts for the website.
// Set these in Vercel → Project → Settings → Environment Variables:
//   FB_PAGE_TOKEN       Page access token for facebook.com/earki.momo
//   FB_BLOODHOOD_TOKEN  Page access token for facebook.com/bloodhoodBangladesh
// Without tokens it returns {} and the site keeps showing the numbers written in the HTML.
const PAGES = { page: 'FB_PAGE_TOKEN', bloodhood: 'FB_BLOODHOOD_TOKEN' };

async function count(token) {
  const r = await fetch(
    'https://graph.facebook.com/v21.0/me?fields=followers_count,fan_count&access_token=' + encodeURIComponent(token)
  );
  if (!r.ok) return null;
  const j = await r.json();
  return j.followers_count || j.fan_count || null;
}

export default async function handler(req, res) {
  const out = {};
  await Promise.all(
    Object.entries(PAGES).map(async ([key, env]) => {
      const token = process.env[env];
      if (!token) return;
      try {
        const n = await count(token);
        if (n) out[key] = n;
      } catch (e) {}
    })
  );
  // cache on Vercel's edge for 6 hours, serve stale for a day while refreshing
  res.setHeader('Cache-Control', 'public, s-maxage=21600, stale-while-revalidate=86400');
  res.status(200).json(out);
}
