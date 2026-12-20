"""Builds bn/index.html (Bangla page) and sitemap.xml from index.html.
Run: python3 build.py   (after editing index.html)"""
import re, html, datetime, pathlib
root = pathlib.Path(__file__).parent
s = (root / 'index.html').read_text(encoding='utf-8')
today = datetime.date.today().isoformat()
# keep the "last updated" date that Google reads current
s2 = re.sub(r'"dateModified":"[\d-]+"', f'"dateModified":"{today}"', s, count=1)
if s2 != s:
    s = s2
    (root / 'index.html').write_text(s, encoding='utf-8')

def swap(m):
    tag, attrs, inner = m.group(1), m.group(2), m.group(3)
    bn = re.search(r'data-bn="([^"]*)"', attrs).group(1)
    return f'<{tag}{attrs}>{html.unescape(bn)}</{tag}>'

bn = s
# swap leaf elements that carry data-bn (no nested same tag)
for _ in range(3):
    bn = re.sub(r'<(a|span|p|h2|h3|h4|b|small|div|li|summary|button|strong)((?:\s[^>]*?)?\sdata-bn="[^"]*"[^>]*)>(.*?)</\1>', swap, bn, flags=re.S)
bn = bn.replace('<html lang="en">', '<html lang="bn">', 1)
bn = re.sub(r'<title>.*?</title>', '<title>মুস্তাকিম আকুঞ্জী (Mustakim Akunjee) | উদ্যোক্তা, ওয়েব ডেভেলপার ও মানবাধিকার কর্মী, খুলনা</title>', bn, count=1, flags=re.S)
bn = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="মুস্তাকিম আকুঞ্জী (Mustakim Akunjee) খুলনার একজন উদ্যোক্তা, ওয়েব ডেভেলপার ও মানবাধিকার কর্মী। Fanrmer Limited-এর প্রতিষ্ঠাতা ও সিইও, Blood Hood-এর প্রতিষ্ঠাতা ও কোঅর্ডিনেটর, খুলনা সেটআপের সিওও এবং সার্চ মানবাধিকার সোসাইটি বাংলাদেশের খুলনা আঞ্চলিক কমিটির সাধারণ সম্পাদক।">', bn, count=1)
bn = bn.replace('<link rel="canonical" href="https://mustakim.bro.bd/">', '<link rel="canonical" href="https://mustakim.bro.bd/bn/">', 1)
bn = bn.replace('<meta property="og:url" content="https://mustakim.bro.bd/">', '<meta property="og:url" content="https://mustakim.bro.bd/bn/">', 1)
bn = bn.replace('<meta property="og:locale" content="en_US"><meta property="og:locale:alternate" content="bn_BD">', '<meta property="og:locale" content="bn_BD"><meta property="og:locale:alternate" content="en_US">', 1)
bn = re.sub(r'<meta property="og:title" content="[^"]*">', '<meta property="og:title" content="মুস্তাকিম আকুঞ্জী (Mustakim Akunjee)">', bn, count=1)
bn = re.sub(r'<meta property="og:description" content="[^"]*">', '<meta property="og:description" content="Fanrmer Limited-এর প্রতিষ্ঠাতা ও সিইও, Blood Hood-এর প্রতিষ্ঠাতা, মানবাধিকার কর্মী ও যুব সংগঠক, খুলনা।">', bn, count=1)
bn = re.sub(r'<meta name="twitter:title" content="[^"]*">', '<meta name="twitter:title" content="মুস্তাকিম আকুঞ্জী (Mustakim Akunjee)">', bn, count=1)
bn = re.sub(r'<meta name="twitter:description" content="[^"]*">', '<meta name="twitter:description" content="খুলনার উদ্যোক্তা, ওয়েব ডেভেলপার ও মানবাধিকার কর্মী।">', bn, count=1)
bn = bn.replace('<meta property="og:image:alt" content="Mustakim Akunjee">', '<meta property="og:image:alt" content="মুস্তাকিম আকুঞ্জী (Mustakim Akunjee)">', 1)
bn = bn.replace('<b id="role">an Entrepreneur</b>', '<b id="role">উদ্যোক্তা</b>', 1)
bn = bn.replace('<button class="lang" type="button" aria-label="বাংলায় দেখুন">বাংলা</button>', '<button class="lang" type="button" aria-label="View in English">English</button>', 1)
bn = bn.replace('aria-label="Mustakim Akunjee, home"', 'aria-label="মুস্তাকিম আকুঞ্জী, হোম"')
bn = bn.replace('"@id":"https://mustakim.bro.bd/#profile","url":"https://mustakim.bro.bd/"', '"@id":"https://mustakim.bro.bd/bn/#profile","url":"https://mustakim.bro.bd/bn/"')
assert bn.count('data-bn=') == s.count('data-bn=')
(root / 'bn').mkdir(exist_ok=True)
(root / 'bn' / 'index.html').write_text(bn, encoding='utf-8')

imgs = sorted(set(re.findall(r'(/assets/img/[\w.-]+\.(?:webp|jpg))', s)))
imgs = [i for i in imgs if not re.search(r'-s\.webp$', i)]
img_xml = ''.join(f'<image:image><image:loc>https://mustakim.bro.bd{i}</image:loc></image:image>' for i in imgs)
alts = '<xhtml:link rel="alternate" hreflang="en" href="https://mustakim.bro.bd/"/><xhtml:link rel="alternate" hreflang="bn" href="https://mustakim.bro.bd/bn/"/><xhtml:link rel="alternate" hreflang="x-default" href="https://mustakim.bro.bd/"/>'
sm = f'''<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
<url><loc>https://mustakim.bro.bd/</loc><lastmod>{today}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority>{alts}{img_xml}</url>
<url><loc>https://mustakim.bro.bd/bn/</loc><lastmod>{today}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority>{alts}</url>
</urlset>
'''
(root / 'sitemap.xml').write_text(sm, encoding='utf-8')
print('bn page + sitemap built;', len(imgs), 'images')
