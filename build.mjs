// Builds the site: Journey cards from data/journey.json into index.html,
// then bn/index.html (Bangla page) and sitemap.xml.
// Runs on every Vercel deploy (vercel.json buildCommand) and locally: node build.mjs
// The /admin page edits data/journey.json, so Journey cards are edited there or in that file,
// never by hand inside the journey:start / journey:end markers in index.html.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const rd = (p) => readFileSync(join(root, p), 'utf8');
const wr = (p, t) => writeFileSync(join(root, p), t, 'utf8');
const today = new Date().toISOString().slice(0, 10);

// Photos added as base64 text in assets/img-src/*.webp.b64 are decoded to
// real WebP files in assets/img/ on every build (same method as sjs.pro.bd).
{
  const srcDir = join(root, 'assets/img-src');
  if (existsSync(srcDir)) {
    mkdirSync(join(root, 'assets/img'), { recursive: true });
    for (const f of readdirSync(srcDir)) {
      if (!f.endsWith('.b64')) continue;
      const out = join(root, 'assets/img', f.slice(0, -4));
      writeFileSync(out, Buffer.from(readFileSync(join(srcDir, f), 'utf8').trim(), 'base64'));
    }
  }
}

// ---------- Journey cards ----------
const bnAttr = (o) => (o && o.bn ? ` data-bn="${o.bn}"` : '');
const ext = (p) => p.ext || 'webp';
export function renderJourney(data) {
  return data.cards.map((c) => {
    const paras = (c.paras || []).map((p) => `<p${bnAttr(p)}>${p.en}</p>`).join('');
    const link = c.link && c.link.url
      ? `<a class="go2" href="${c.link.url}" target="_blank" rel="noopener"><svg><use href="#i-${c.link.icon || 'web'}"/></svg><span>${c.link.label || c.title.en}</span></a>`
      : '';
    const photos = (c.photos || []).map((p) =>
      `          <button class="c${p.w || 3} r2${p.hide ? ' more' : ''}" data-full="/assets/img/${p.src}.${ext(p)}"><img src="/assets/img/${p.src}-s.${ext(p)}" alt="${p.alt || ''}" loading="lazy"></button>\n`).join('');
    return `      <article class="ev rv${c.hide ? ' ev-more' : ''}"${c.anchor ? ` id="${c.anchor}"` : ''} data-cat="${c.cat}"><span class="dot"></span><div class="gl">\n` +
      `        <div><span class="when"${bnAttr(c.when)}>${c.when.en}</span><h3${bnAttr(c.title)}>${c.title.en}</h3>${paras}${link}</div>\n` +
      `        <div class="mos">\n${photos}        </div>\n      </div></article>\n`;
  }).join('');
}

let s = rd('index.html');
const START = '<!-- journey:start (made from data/journey.json by build.mjs: edit that file or use /admin) -->\n';
const END = '      <!-- journey:end -->';
const a = s.indexOf(START), b = s.indexOf(END);
if (a < 0 || b < a) throw new Error('journey markers missing in index.html');
s = s.slice(0, a + START.length) + renderJourney(JSON.parse(rd('data/journey.json'))) + s.slice(b);
// ---------- page content (texts, links, photos, gallery, typing roles, SEO) from data/content.json ----------
const content = JSON.parse(rd('data/content.json'));
{
  const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const T = Object.fromEntries(content.texts.map((x) => [x.k, x]));
  const AT = '(?:\\s+[\\w:-]+(?:="[^"]*")?)';
  s = s.replace(new RegExp(`<(a|span|p|h2|h3|h4|b|small|div|li|summary|button|strong)(${AT}*?\\s+data-t="([\\w-]+)"${AT}*)>([\\s\\S]*?)<\\/\\1>`, 'g'), (m, tag, attrs, k) => {
    const x = T[k]; if (!x) return m;
    if (x.bn) attrs = /\sdata-bn="/.test(attrs) ? attrs.replace(/\sdata-bn="[^"]*"/, () => ` data-bn="${x.bn}"`) : attrs.replace(` data-t="${k}"`, () => ` data-t="${k}" data-bn="${x.bn}"`);
    else attrs = attrs.replace(/\sdata-bn="[^"]*"/, '');
    return `<${tag}${attrs}>${String(x.en).replace('{year}','<b class="yr"></b>')}</${tag}>`;
  });
  const L = Object.fromEntries(content.links.map((x) => [x.k, x]));
  s = s.replace(/(<a\b[^>]*?\sdata-l="([\w-]+)"[^>]*?\shref=")[^"]*"/g, (m, pre, k) => (L[k] ? pre + esc(L[k].url) + '"' : m));
  const I = Object.fromEntries(content.images.map((x) => [x.k, x]));
  s = s.replace(/<img\b[^>]*?\sdata-i="([\w-]+)"[^>]*>/g, (m, k) => {
    const x = I[k]; if (!x) return m;
    let t = m.replace(/\ssrc="[^"]*"/, ` src="${x.src}"`).replace(/\swidth="\d+"/, ` width="${x.w}"`).replace(/\sheight="\d+"/, ` height="${x.h}"`).replace(/\salt="[^"]*"/, () => ` alt="${x.alt}"`);
    if (x.srcset) t = / srcset="/.test(t) ? t.replace(/\ssrcset="[^"]*"/, ` srcset="${x.srcset}"`) : t.replace(` src="`, ` srcset="${x.srcset}" src="`);
    else t = t.replace(/\ssrcset="[^"]*"/, '').replace(/\ssizes="[^"]*"/, '');
    return t;
  });
  s = s.replace(/(<button\b[^>]*?\sdata-if="([\w-]+)"[^>]*?\sdata-full=")[^"]*"/g, (m, pre, k) => (I[k] && I[k].full ? pre + I[k].full + '"' : m));
  if (I['img-hero']) s = s.replace(/<link rel="preload" as="image" href="[^"]*">/, `<link rel="preload" as="image" href="${I['img-hero'].src}">`);
  const dl = ['', ' d1', ' d2', ' d3'];
  const gal = content.gallery.map((g, i) => { const e = g.ext || 'webp'; return `      <button class="rv${dl[i % 4]}" data-full="/assets/img/${g.src}.${e}"><img src="/assets/img/${g.src}-s.${e}" width="540" height="720" alt="${g.alt || 'Mustakim Akunjee'}" loading="lazy"></button>\n`; }).join('');
  s = s.replace(/(<div class="mas">\n)[\s\S]*?(    <\/div>)/, (m, a, b) => a + gal + b);
  const ty = content.typed;
  s = s.replace(/var roles=\{[\s\S]*?\};/, () => 'var roles=' + JSON.stringify({ en: ty.en, bn: ty.bn }).replace(/</g, '\\u003c') + ';');
  s = s.replace(/<b id="role">[^<]*<\/b>/, `<b id="role">${esc(ty.en[0] || '')}</b>`);
  const E = content.seo.en;
  s = s.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(E.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(E.desc)}">`)
    .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(E.title)}">`)
    .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(E.share)}">`)
    .replace(/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${esc(E.share)}">`);
}
// ---------- site-wide info (contact, socials, numbers) from data/site.json ----------
const site = JSON.parse(rd('data/site.json'));
{
  const C = site.contact, N = site.numbers, A = site.about || {};
  const digits = (t) => String(t || '').replace(/\D/g, '');
  const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const fb = (site.social.find((x) => x.icon === 'fb') || {}).url || '';
  const href = { facebook: fb, fb_page: site.fb_page_url };
  const txt = {
    whatsapp: [C.whatsapp], phone: [C.phone], email: [C.email],
    fb_profile_k: [N.fb_profile + 'K+'],
    location: [A.location?.en, A.location?.bn], studies: [A.studies?.en, A.studies?.bn],
    faq_contact: [`WhatsApp: ${C.whatsapp}, call: ${C.phone}, email: ${C.email}. You can also send a message with the form at the bottom of this page.`,
      `WhatsApp: ${C.whatsapp}, কল: ${C.phone}, ইমেইল: ${C.email}। এই পেজের নিচের ফর্ম থেকেও সরাসরি বার্তা পাঠাতে পারেন।`],
  };
  // links that point at the WhatsApp number, the phone and the email, wherever they are (HTML, form script, schema)
  s = s.replace(/https:\/\/wa\.me\/\d+/g, 'https://wa.me/' + digits(C.whatsapp))
    .replace(/tel:\+?\d+/g, 'tel:+' + digits(C.phone))
    .replace(/mailto:[^'"?\s<]+@[^'"?\s<]+/g, 'mailto:' + C.email);
  // <x data-sh="key" href="...">  -> href from site.json
  s = s.replace(/(<a\b[^>]*?\sdata-sh="(\w+)"[^>]*?\shref=")[^"]*"/g, (m, pre, k) => pre + esc(href[k] ?? '') + '"');
  // <span class="cnt" data-sn="key" data-to="N">N</span>  -> number from site.json
  s = s.replace(/(<span\b[^>]*?\sdata-sn="(\w+)"[^>]*?\sdata-to=")\d+("[^>]*>)\d+</g, (m, pre, k, mid) => `${pre}${N[k]}${mid}${N[k]}<`);
  // <x data-st="key" [data-bn="..."]>text</x>  -> text (and Bangla) from site.json
  s = s.replace(/<(\w+)((?:\s+[\w:-]+(?:="[^"]*")?)*?\s+data-st="(\w+)"(?:\s+[\w:-]+(?:="[^"]*")?)*)>([^<]*)<\/\1>/g, (m, tag, attrs, k) => {
    const v = txt[k]; if (!v || v[0] == null) return m;
    if (v[1] != null) attrs = attrs.replace(/\sdata-bn="[^"]*"/, ` data-bn="${esc(v[1])}"`);
    return `<${tag}${attrs}>${esc(v[0])}</${tag}>`;
  });
  // social icon rows (About box: all; footer: the ones marked footer)
  const icons = (list, ind) => list.map((x) => `${ind}<a href="${esc(x.url)}" target="_blank" rel="noopener me" aria-label="Mustakim Akunjee on ${esc(x.name)}"><svg><use href="#i-${x.icon || 'web'}"/></svg></a>\n`).join('');
  s = s.replace(/(<div class="socials">\n)[\s\S]*?(\s*<\/div>)/, (m, a, b) => a + icons(site.social, '          ') + b.replace(/^\n/, ''));
  s = s.replace(/(<div class="socials ft-soc">\n)[\s\S]*?(\s*<\/div>)/, (m, a, b) => a + icons(site.social.filter((x) => x.footer), '          ') + b.replace(/^\n/, ''));
  // schema.org data
  s = s.replace(/(<script type="application\/ld\+json">\n)([\s\S]*?)(\n<\/script>)/, (m, a, j, b) => {
    const ld = JSON.parse(j);
    for (const x of ld['@graph'] || [ld]) {
      if (x['@type'] === 'Person') {
        x.email = 'mailto:' + C.email; x.telephone = '+' + digits(C.phone);
        x.sameAs = [...new Set([...site.social.map((y) => y.url), site.fb_page_url, ...(site.same_as_extra || [])].filter(Boolean))];
      }
      if (x['@type'] === 'FAQPage') for (const q of x.mainEntity || []) if (/contact/i.test(q.name)) q.acceptedAnswer.text = txt.faq_contact[0];
    }
    return a + JSON.stringify(ld) + b;
  });
}
// keep the "last updated" date that Google reads current
s = s.replace(/"dateModified":"[\d-]+"/, `"dateModified":"${today}"`);


// ---------- Bangla page ----------
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
const unescape = (t) => t.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) =>
  e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1)) : (ENT[e] ?? m));
const swapRe = /<(a|span|p|h2|h3|h4|b|small|div|li|summary|button|strong)((?:\s[^>]*?)?\sdata-bn="[^"]*"[^>]*)>([\s\S]*?)<\/\1>/g;
let bn = s;
for (let i = 0; i < 3; i++) bn = bn.replace(swapRe, (m, tag, attrs) => `<${tag}${attrs}>${unescape(/data-bn="([^"]*)"/.exec(attrs)[1]).replace('{year}','<b class="yr"></b>')}</${tag}>`);
const once = (re, to) => { bn = bn.replace(re, to); };
once('<html lang="en">', '<html lang="bn">');
const SB = content.seo.bn, escb = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
once(/<title>[\s\S]*?<\/title>/, () => `<title>${escb(SB.title)}</title>`);
once(/<meta name="description" content="[^"]*">/, () => `<meta name="description" content="${escb(SB.desc)}">`);
once('<link rel="canonical" href="https://mustakim.bro.bd/">', '<link rel="canonical" href="https://mustakim.bro.bd/bn/">');
once('<meta property="og:url" content="https://mustakim.bro.bd/">', '<meta property="og:url" content="https://mustakim.bro.bd/bn/">');
once('<meta property="og:locale" content="en_US"><meta property="og:locale:alternate" content="bn_BD">', '<meta property="og:locale" content="bn_BD"><meta property="og:locale:alternate" content="en_US">');
once(/<meta property="og:title" content="[^"]*">/, '<meta property="og:title" content="মুস্তাকিম আকুঞ্জী (Mustakim Akunjee)">');
once(/<meta property="og:description" content="[^"]*">/, () => `<meta property="og:description" content="${escb(SB.share)}">`);
once(/<meta name="twitter:title" content="[^"]*">/, '<meta name="twitter:title" content="মুস্তাকিম আকুঞ্জী (Mustakim Akunjee)">');
once(/<meta name="twitter:description" content="[^"]*">/, () => `<meta name="twitter:description" content="${escb(SB.share)}">`);
once('<meta property="og:image:alt" content="Mustakim Akunjee">', '<meta property="og:image:alt" content="মুস্তাকিম আকুঞ্জী (Mustakim Akunjee)">');
once(/<b id="role">[^<]*<\/b>/, () => `<b id="role">${escb(content.typed.bn[0] || '')}</b>`);
once('<button class="lang" type="button" aria-label="বাংলায় দেখুন">বাংলা</button>', '<button class="lang" type="button" aria-label="View in English">English</button>');
bn = bn.replaceAll('aria-label="Mustakim Akunjee, home"', 'aria-label="মুস্তাকিম আকুঞ্জী, হোম"');
bn = bn.replaceAll('"@id":"https://mustakim.bro.bd/#profile","url":"https://mustakim.bro.bd/"', '"@id":"https://mustakim.bro.bd/bn/#profile","url":"https://mustakim.bro.bd/bn/"');
const cnt = (t) => t.split('data-bn=').length;
if (cnt(bn) !== cnt(s)) throw new Error('data-bn count changed');
wr('index.html', s);
mkdirSync(join(root, 'bn'), { recursive: true });
wr('bn/index.html', bn);

// ---------- sitemap ----------
const imgs = [...new Set(s.match(/\/assets\/img\/[\w.-]+\.(?:webp|jpg)/g) || [])].filter((i) => !/-s\.(webp|jpg)$/.test(i)).sort();
const imgXml = imgs.map((i) => `<image:image><image:loc>https://mustakim.bro.bd${i}</image:loc></image:image>`).join('');
const alts = '<xhtml:link rel="alternate" hreflang="en" href="https://mustakim.bro.bd/"/><xhtml:link rel="alternate" hreflang="bn" href="https://mustakim.bro.bd/bn/"/><xhtml:link rel="alternate" hreflang="x-default" href="https://mustakim.bro.bd/"/>';
wr('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
<url><loc>https://mustakim.bro.bd/</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority>${alts}${imgXml}</url>
<url><loc>https://mustakim.bro.bd/bn/</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority>${alts}</url>
</urlset>
`);
console.log('journey', JSON.parse(rd('data/journey.json')).cards.length, 'cards; bn page + sitemap built;', imgs.length, 'images');
