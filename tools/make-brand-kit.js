// Builds one brand's own media kit page with the numbers, the brand's
// relevant partnerships and originals, what the Reel works out to, and only what they asked for.
// The page never says it was made for them. The repo is public, so the details are encrypted
// inside the page; the key goes in the link after the #, and only someone with the link can read it.
//
// Usage (from the repo root):
//   node tools/make-brand-kit.js spec.json                 new kit, prints the link to send
//   node tools/make-brand-kit.js spec.json --id X --key Y  rebuilds an existing kit at the same link
//   node tools/make-brand-kit.js spec.json --preview DIR   unencrypted, no tracking, for a preview only
//
// spec.json (never commit it: it holds the quote in plain text; keep it in the lead's Notion page):
// {
//   "brand": "Acme Lubes",              board name in Brand Leads; the tracking slug comes from it
//   "forName": "Acme Lubes",            named in the footer line (the agency's name if the brand isn't named)
//   "category": "care",                 care | insurance | auto (picks default videos and benchmarks)
//   "date": "2026-11-16",
//   "pitch": "...",                     optional bio under his name; left out, every kit uses the standard
//                                       bio (DEFAULT_BIO below). A rate card without "pitch" has no bio.
//   "partnerships": ["car101"],         optional, branded work that fits them ([] for none)
//   "originals": ["matte", "iridium", "wrap"],   optional, exactly 3 (shown only with "favourites": true)
//      Either list can also hold videos from the Reels Audit in Notion as objects:
//      {"title": "...", "href": "https://www.instagram.com/reel/<code>/", "img": "reel-<code>.webp", "views": 76620, "badge": "brand-car101.webp"}
//      (img must already be in images/).
//   "reel": 24999,                      reel price from the rate card
//   "reelDesc": "...",                  optional
//   "items": [ {"key": "story", "qty": 2}, {"key": "adrights"},           only what they asked for
//              {"title": "Amazon review", "note": "Product cost"}, {"title": "Other", "price": 4999} ],
//   "notOffered": [ {"title": "DM automation"} ],
//   Rate card (lean version, a quote for one deal): "card": "rate" drops Audience favourites and the cost
//   breakdown (and the bio when "pitch" is left out), "dealTitle" names the deal ("Castrol collaboration"), "totalNote" goes after the total
//   ("plus product cost"), and "dealNotes" adds lines under the price. An item can be given free with
//   "free": true and "was": 2999 (shows the old price struck through, then "Complimentary").
//
//   Only what the brand asked for (since Sun, 6 Dec 2026):
//   - YouTube insights and the Shorts row (Audience favourites) show when they asked for anything on
//     YouTube (an item with key "shorts" or "YouTube" in its title or reelDesc), or with "youtube": true.
//     The numbers come from numbers.json "youtube", updated from his YouTube Studio screenshots each time.
//     With YouTube shown, the top stats count Instagram and YouTube together and an Instagram insights
//     section (dashboard style) shows too; "igInsights": true shows it on an Instagram-only kit.
//   - "costBreakdown": true adds the Cost breakdown, "favourites": true adds Instagram Audience favourites.
//     Both are off unless the brand asked.
// }
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const SITE = 'https://onehemansu-dotcom.github.io/OgLadka_MediaKit/';

// Originals: made independently. Views come from numbers.json (label) on every refresh.
const ORIGINALS = {
  matte:     { label: 'Video: Matte Paint Care', title: 'Matte paint care', img: 'reel-matte.webp', href: 'https://www.instagram.com/ogladkaa/reel/DVObL38CSEV/' },
  iridium:   { label: 'Video: Iridium Spark Plug', title: 'Iridium spark plug?', img: 'reel-iridium.webp', href: 'https://www.instagram.com/ogladkaa/reel/Da3FWCEpRuM/' },
  gear:      { label: 'Video: Gear Shifting Guide', title: 'Gear shifting guide', img: 'reel-gear.webp', href: 'https://www.instagram.com/ogladkaa/reel/DWRpaDoNwxY/' },
  engine:    { label: 'Video: Engine Braking Explained', title: 'Engine braking explained', img: 'reel-engine-braking.webp', href: 'https://www.instagram.com/ogladkaa/reel/DUyRCN9Es59/' },
  insurance: { label: 'Video: Insurance Rejected', title: 'Insurance rejected', img: 'reel-insurance.webp', href: 'https://www.instagram.com/ogladkaa/reel/DcObLzBJJzY/' },
  wrap:      { label: 'Video: How to Legally Wrap a Bike', title: 'How to legally wrap a bike', img: 'reel-wrap.webp', href: 'https://www.instagram.com/ogladkaa/reel/DVlsLxeCf6Q/' }
};
// Brand partnerships. views: fill in when known (numbers.json "partnerViews" overrides by key).
const PARTNERSHIPS = {
  ktm:     { title: 'KTM', sub: '160 Duke and RC launch', img: 'collab-ktm.webp', badge: 'brand-ktm.webp', href: 'https://www.instagram.com/reel/DTuy4o8Cfy8/' },
  triumph: { title: 'Triumph', sub: '400cc range launch', img: 'collab-triumph.webp', badge: 'brand-triumph.webp', href: 'https://www.instagram.com/reel/DLb-AX2pDCp/' },
  re:      { title: 'Royal Enfield', sub: 'Guerrilla 450 first ride', img: 'collab-re.webp', badge: 'brand-royalenfield.webp', href: 'https://www.instagram.com/reel/DcgdTK8hUYI/' },
  car101:  { title: 'Car101', sub: 'Tyre polish', img: 'collab-car101.webp', badge: 'brand-car101.webp', href: 'https://www.instagram.com/reel/DdMNz_6pp-P/' }
};

// Priced as a share of this brand's Reel (Hemansu's rate card, Mon, 16 Nov 2026). Only what they ask for goes on the kit.
const ADDONS = {
  story:       { title: 'Instagram story', plural: 'Instagram stories', pct: 0.15 },
  adrights:    { title: 'Ad rights, 30 days', pct: 0.30 },
  partnership: { title: 'Partnership ads, 30 days', pct: 0.30 },
  usage:       { title: 'Usage rights, 30 days', pct: 0.25 },
  excl30:      { title: 'Exclusivity, 30 days', pct: 0.30 },
  excl90:      { title: 'Exclusivity, 90 days', pct: 0.50 },
  shorts:      { title: 'YouTube Shorts repost', pct: 0.15 },
  linkbio:     { title: 'Link in bio, 7 days', pct: 0.10 },
  rush:        { title: 'Rush delivery, under 48 hours', pct: 0.25 },
  revision:    { title: 'Extra edit round', flat: 5999 },
  eventHalf:   { title: 'Event coverage, half day', pct: 0.40, desc: 'Travel and stay outside Bangalore at actuals.' },
  eventFull:   { title: 'Event coverage, full day', pct: 0.75, desc: 'Travel and stay outside Bangalore at actuals.' }
};

// What a brand would otherwise pay, per 1,000 views. Sources (checked Mon, 16 Nov 2026):
//  creator rate: Kofluence 2025 report (micro creators about Rs 100-150 per 1,000 views), upGrowth 2026
//    (creators fair up to 1.5x paid video views at Rs 25-180), finance creators 60-120% more (upGrowth 2026)
//  ads: upGrowth 2026, Instagram Reels ads Rs 45-140 per 1,000, fintech Rs 200-400 per 1,000
//  production: Boss Wallah 2026, agency shoot day from Rs 40,000 plus edit from Rs 10,000
const GENERAL_NOTE = 'Typical creator rate: about ₹150 per 1,000 views in India (Kofluence 2025, upGrowth 2026). Doing it yourself: an agency shoot and edit from ₹50,000 (Boss Wallah 2026) plus Instagram Reels ads from ₹45 per 1,000 views (upGrowth 2026).';
const BENCH = {
  care:      { creatorPer1k: 150, adPer1k: 45, productionFrom: 50000, note: GENERAL_NOTE },
  auto:      { creatorPer1k: 150, adPer1k: 45, productionFrom: 50000, note: GENERAL_NOTE },
  insurance: { creatorPer1k: 240, adPer1k: 200, productionFrom: 50000,
    note: 'Typical creator rate: finance creators charge 60 to 120% more than the ₹150 per 1,000 views most Indian creators get (upGrowth 2026, Kofluence 2025). Doing it yourself: an agency shoot and edit from ₹50,000 (Boss Wallah 2026) plus fintech ads on Instagram from ₹200 per 1,000 views (upGrowth 2026).' }
};
const DEFAULTS = {
  // Brand videos only where there is a real collab in the same space: bike care (cleaning, polish, detailing: Car101)
  // and automobile (KTM, Triumph, Royal Enfield). Lubricants, accessories and insurance get none until a real collab exists.
  care:      { partnerships: [], originals: ['matte', 'iridium', 'wrap'] },
  auto:      { partnerships: ['ktm', 'triumph', 're'], originals: ['gear', 'engine', 'wrap'] },
  insurance: { partnerships: [], originals: ['insurance', 'wrap', 'engine'] }
};

// Prices end in 9, like the rate card: 5,999.70 becomes 5,999.
const r9 = (x) => Math.max(99, Math.round(x / 50) * 50 - 1);

function stop(msg) { console.error('STOP: ' + msg); process.exit(2); }
function arg(name) { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : null; }
const b64url = (buf) => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const spec = JSON.parse(fs.readFileSync(process.argv[2] || stop('give the spec file'), 'utf8'));
const cat = DEFAULTS[spec.category] || stop('category must be care, insurance or auto');
// Standard bio under his name (Sun, 6 Dec 2026), built from his YouTube channel description.
const DEFAULT_BIO = 'Hinglish automotive content on riding, ownership and two-wheeler care, made for a high-intent rider community across India. Brand integrations stay native to the story, never a hard sell.';
if (!spec.brand || !spec.forName) stop('brand and forName are needed');
if (spec.pitch === undefined && spec.card !== 'rate') spec.pitch = DEFAULT_BIO;
if (!(spec.reel >= 1000)) stop('reel price missing');
if (!/^\d{4}-\d{2}-\d{2}$/.test(spec.date || '')) stop('date like 2026-11-16 needed');

const numbers = JSON.parse(fs.readFileSync(path.join(ROOT, 'numbers.json'), 'utf8'));
const slug = spec.brand.toLowerCase().replace(/[^a-z0-9]/g, '');

const items = (spec.items || []).map((it) => {
  if (it.key) {
    const a = ADDONS[it.key] || stop('unknown item key ' + it.key);
    const qty = it.qty > 1 ? it.qty : 1;
    const full = it.price > 0 ? it.price : (a.flat ? a.flat * qty : r9(spec.reel * a.pct * qty));
    const title = it.title || (qty > 1 ? qty + ' ' + (a.plural || a.title) : a.title);
    if (it.free) return { title: title, desc: it.desc || a.desc || '', price: 0, was: it.was || full, note: it.note || 'Complimentary' };
    return { title: title, desc: it.desc || a.desc || '', price: full };
  }
  if (!it.title) stop('every item needs a key or a title');
  return { title: it.title, desc: it.desc || '', price: it.price > 0 ? it.price : 0, note: it.note || '' };
});

const partnerViews = numbers.partnerViews || {};
function fromAudit(v) {
  if (!v.title || !v.href || !v.img) stop('a video object needs title, href and img');
  [v.img, v.badge].filter(Boolean).forEach((f) => fs.existsSync(path.join(ROOT, 'images', f)) || stop('missing image images/' + f));
  return { title: v.title, href: v.href, img: v.img, badge: v.badge || '', views: v.views || 0, yt: v.yt || '' };
}
const partnerships = (spec.partnerships || cat.partnerships).map((k) => {
  if (typeof k === 'object') return fromAudit(k);
  const p = PARTNERSHIPS[k] || stop('unknown partnership ' + k);
  return Object.assign({}, p, { views: (spec.previewViews && spec.previewViews[k]) || partnerViews[k] || 0 });
});
const rateCard = spec.card === 'rate';
const originals = (spec.originals || (rateCard ? [] : cat.originals)).map((k) => (typeof k === 'object' ? fromAudit(k) : (ORIGINALS[k] || stop('unknown original ' + k))));
if (!rateCard && originals.length !== 3) stop('pick exactly 3 originals');
if (rateCard && originals.length && originals.length !== 3) stop('a rate card takes 0 or 3 originals');
if (partnerships.length > 6) stop('6 partnerships at most (rows of 3)');
const work = partnerships.concat(originals);

// Open for 30 days from the day it's made and first sent (spec.date): from then on the page shows
// "This media kit has expired" with a button to request a new one (k/kit.js, OPEN_DAYS).
// The page stays up until REMOVE_DAYS so that note keeps working, then the daily workflow
// (.github/workflows/expire-kits.yml) deletes the folder and the site's 404.html shows the note instead.
// Proof of what was sent lives in Notion.
const KIT_DAYS = 30;
const REMOVE_DAYS = 90;
const addDays = (n) => new Date(new Date(spec.date + 'T12:00:00Z').getTime() + n * 864e5).toISOString().slice(0, 10);
const expires = addDays(KIT_DAYS);
const removeOn = addDays(REMOVE_DAYS);

const payload = {
  v: 2,
  expires: expires,
  slug: slug,
  forName: spec.forName,
  category: spec.category,
  date: spec.date,
  pitch: spec.pitch || '',
  partnerships: partnerships,
  originals: originals,
  reel: { title: 'Integrated Reel', desc: spec.reelDesc || 'Collab post on Instagram, up to 60 seconds.', price: spec.reel },
  items: items,
  notOffered: spec.notOffered || [],
  card: rateCard ? 'rate' : 'kit',
  // Only what the brand asked for: Audience favourites and Cost breakdown are off unless the spec
  // turns them on ("favourites": true, "costBreakdown": true).
  favourites: !!spec.favourites,
  costBreakdown: !!spec.costBreakdown,
  // Instagram insights section: shown automatically when YouTube is shown, or with "igInsights": true.
  igInsights: !!spec.igInsights,
  // Moving previews (muted YouTube copies in the video tiles). Demo only for now: "motion": true.
  motion: !!spec.motion,
  // YouTube numbers only when they asked for something on YouTube (a Shorts repost, a video...).
  // "youtube": true or false in the spec decides it by hand.
  youtube: spec.youtube !== undefined ? !!spec.youtube
    : (spec.items || []).concat(spec.notOffered || []).some((it) => it.key === 'shorts' || /youtube/i.test(it.title || '')) || /youtube/i.test(spec.reelDesc || ''),
  dealTitle: spec.dealTitle || '',
  totalNote: spec.totalNote || '',
  dealNotes: spec.dealNotes || [],
  // Rate card for an agency with no brand named yet ("menu": true): add-ons shown as a share of the Reel,
  // without the "only what was asked for" line.
  menu: !!spec.menu,
  bench: BENCH[spec.category],
  contact: JSON.parse(fs.readFileSync(path.join(__dirname, 'contact.json'), 'utf8')),
  numbers: numbers
};


// Plain text of the kit exactly as the brand sees it, for the quote's record in Notion (Quotes Sent).
function textCopy(p) {
  const n = p.numbers;
  const t1 = (x) => x.toFixed(1).replace(/\.0$/, '');
  const sk = (x) => (x >= 1e6 ? t1(x / 1e6) + 'M' : Math.round(x / 1e3) + 'K');
  const inr = (x) => '₹' + Math.round(x).toLocaleString('en-IN');
  const medianText = sk(n.median), median = parseFloat(medianText) * (medianText.endsWith('M') ? 1e6 : 1e3);
  const eng = Math.round(n.engagement * 10) / 1000;
  const views = (w) => w.views || (w.label && n.mostLoved && n.mostLoved[w.label]) || 0;
  const vid = (w) => w.title + (views(w) ? ', ' + sk(views(w)) + ' views' : '');
  const priced = p.items.filter((it) => it.price > 0);
  const line = (it) => it.title + ' ' + (it.price > 0 ? inr(it.price) : (it.was ? (it.note || 'Complimentary') + ' (was ' + inr(it.was) + ')' : (it.note || 'Included')));
  const total = p.reel.price + priced.reduce((s, it) => s + it.price, 0);
  const out = [
    'Profile header: ogladkaa (verified), ' + p.contact.name + '. ' + (p.youtube && n.youtube ? sk(n.views30 + n.youtube.views) + ' monthly views (Instagram and YouTube together), ' : sk(n.views30) + ' views in 30 days, ') + n.nonFollowerPct.toFixed(1) + '% non-follower views, ' + (eng * 100).toFixed(1) + '% engagement (numbers as of ' + n.date + ').',
    p.pitch ? 'Bio: The person behind OG Ladka, Bengaluru. ' + p.pitch : '',
    p.partnerships.length ? 'Made for similar brands recently: ' + p.partnerships.map(vid).join('; ') + '.' : '',
    p.favourites && p.originals.length ? 'Audience favourites: ' + p.originals.map(vid).join('; ') + '.' : '',
    (p.youtube || p.igInsights) ? 'Instagram insights (30 days, as of ' + n.date + '): views ' + n.views30 + ', viewers ' + n.reached30 + ', followers ' + n.followers + ', views from non-followers ' + n.nonFollowerPct + '%' + (n.igAudience ? ', audience men ' + n.igAudience.men + '%, age 18 to 24 ' + n.igAudience.ages['18-24'] + '%, age 25 to 34 ' + n.igAudience.ages['25-34'] + '%' : '') + '.' : '',
    p.youtube && n.youtube ? 'YouTube insights (from YouTube Studio, ' + n.youtube.from + ' to ' + n.youtube.to + '): views ' + n.youtube.views + (n.youtube.viewsChange ? ' (up ' + n.youtube.viewsChange + ')' : '') + ', monthly audience ' + n.youtube.monthlyAudience + ', subscribers ' + n.youtube.subscribers + ' (+' + n.youtube.subscribersGained + '), Shorts stayed to watch ' + n.youtube.shortsStayedPct + '%.' : '',
    p.youtube && n.youtube && (n.youtube.topShorts || []).length ? 'Audience favourites (top Shorts, last ' + (n.youtube.days || 28) + ' days): ' + n.youtube.topShorts.map((v) => v.title + ', ' + v.views + ' views').join('; ') + '.' : '',
    (p.dealTitle || 'This collaboration') + ': ' + p.reel.title + ' ' + inr(p.reel.price) + ' (' + p.reel.desc.replace(/\.$/, '') + ').' +
      (p.items.length ? ' Add-ons: ' + p.items.map(line).join('; ') + '.' : '') +
      (p.notOffered.length ? ' Not offered: ' + p.notOffered.map((it) => it.title).join('; ') + '.' : '') +
      (priced.length ? ' Total ' + inr(total) + (p.totalNote ? ' ' + p.totalNote : '') + '.' : ''),
    p.menu ? '' : 'Prices cover only what was asked for in your message or email. Anything added later is quoted separately.',
    ...(p.dealNotes || []),
    p.card === 'rate' || !p.costBreakdown ? '' : 'Cost breakdown: ' + medianText + ' views on a typical Reel, ₹' + (p.reel.price / median).toFixed(2) + ' cost per view, ₹' + (p.reel.price / (median * eng)).toFixed(2) + ' cost per like, comment or share, ₹' + Math.round(p.reel.price / median * 1000) + ' cost per 1,000 views.',
    'Contact details: phone and email.',
    'Footer: This ' + (p.card === 'rate' ? 'rate card' : 'custom media kit') + ' was made for ' + p.forName.replace(/\.$/, '') + '. Prices and numbers can change for other brands, depending on the latest performance and the deliverables. Instagram and YouTube links.',
    'Open 30 days, closes on ' + p.expires + '.'
  ].filter(Boolean);
  return { text: out.join('\n'), total: total, addons: p.items.map(line).join('; ') };
}

function shell(opts) {
  const analytics = opts.preview ? '' : `<script async src="https://www.googletagmanager.com/gtag/js?id=G-GYS2RWZJ4T"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-GYS2RWZJ4T', { send_page_view: true, content_group: 'Brand Kit', page_location: location.origin + location.pathname });
</script>
<script>
  (function(c,l,a,r,i,t,y){
    c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
    t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
    y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
  })(window,document,"clarity","script","xbnj8ij4lf");
  clarity("set", "site_section", "Brand Kit");
</script>
`;
  const css = opts.preview
    ? '<style>\n' + fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8') + '\n' + fs.readFileSync(path.join(ROOT, 'k', 'kit.css'), 'utf8') + '\n</style>'
    : '<link rel="stylesheet" href="../../style.css" />\n<link rel="stylesheet" href="../kit.css" />';
  const js = opts.preview
    ? '<script>window.KIT_IMG = "images/";</script>\n<script>\n' + fs.readFileSync(path.join(ROOT, 'k', 'kit.js'), 'utf8') + '\n</script>'
    : '<script src="../kit.js"></script>';
  const icons = opts.preview ? '' : '<link rel="icon" href="../../favicon.ico" sizes="any" />\n<link rel="icon" href="../../favicon.svg" type="image/svg+xml" />\n<link rel="apple-touch-icon" href="../../apple-touch-icon.png" />\n';
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="robots" content="noindex, nofollow" />
<meta name="kit-expires" content="${expires}" />
<meta name="kit-remove" content="${removeOn}" />
<meta name="referrer" content="no-referrer" />
<title>${rateCard ? 'OG Ladka rate card' : 'OG Ladka media kit'}</title>
<meta name="theme-color" content="#F4F4F4" media="(prefers-color-scheme: light)" />
<meta name="theme-color" content="#000000" media="(prefers-color-scheme: dark)" />
<meta name="color-scheme" content="light dark" />
<meta property="og:type" content="website" />
<meta property="og:title" content="${rateCard ? 'OG Ladka rate card' : 'OG Ladka media kit'}" />
<meta property="og:description" content="Numbers, brand partnerships, originals and commercials." />
<meta property="og:image" content="${SITE}og-image.jpg" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Anton&family=Geist:wght@300;400;500;600&display=swap" rel="stylesheet" />
<style id="loader-critical">
  html.is-loading,html.is-loading body{overflow:hidden}
  #og-loader{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;align-content:center;gap:14px;background:#F4F4F4;color:#141414;transition:opacity .35s ease,visibility .35s ease}
  @media (prefers-color-scheme:dark){#og-loader{background:#000;color:#F2F2F2}}
  #og-loader.done{opacity:0;visibility:hidden}
  .ogl-mark{font-family:'Anton',Impact,'Arial Narrow Bold',sans-serif;font-size:48px;line-height:1;letter-spacing:.02em}
  .ogl-bar{width:72px;height:3px;border-radius:3px;background:rgba(127,127,127,.2);overflow:hidden}
  .ogl-bar span{display:block;width:40%;height:100%;border-radius:inherit;background:currentColor;animation:oglSlide 1s ease-in-out infinite}
  @keyframes oglSlide{from{transform:translateX(-100%)}to{transform:translateX(250%)}}
  @media (prefers-reduced-motion:reduce){.ogl-bar span{animation:none;width:100%}}
</style>
${icons}${css}
${analytics}</head>
<body>
<div id="og-loader" aria-hidden="true"><div class="ogl-mark">OG</div><div class="ogl-bar"><span></span></div></div>
<script>document.documentElement.classList.add('is-loading');setTimeout(function(){var l=document.getElementById('og-loader');if(l){l.classList.add('done');document.documentElement.classList.remove('is-loading');}},7000);</script>
<main id="kit" class="single kit">
  
</main>
<noscript><p style="padding:24px">This page needs JavaScript. Call +91 76763 37153.</p></noscript>
<script id="kit-data" type="application/octet-stream"${opts.preview ? ' data-plain="1"' : ''}>${opts.data}</script>
${js}
</body>
</html>
`;
}

const previewDir = arg('--preview');
if (previewDir) {
  fs.mkdirSync(path.join(previewDir, 'images'), { recursive: true });
  work.forEach((w) => [w.img, w.badge].filter(Boolean).forEach((f) => fs.copyFileSync(path.join(ROOT, 'images', f), path.join(previewDir, 'images', f))));
  ['logo-instagram.png', 'logo-youtube.png'].forEach((f) => fs.copyFileSync(path.join(ROOT, 'images', f), path.join(previewDir, 'images', f)));
  if (payload.youtube && numbers.youtube) (numbers.youtube.topShorts || []).forEach((v) => fs.copyFileSync(path.join(ROOT, 'images', v.img), path.join(previewDir, 'images', v.img)));
  const data = JSON.stringify(payload).replace(/</g, '\\u003c');
  fs.writeFileSync(path.join(previewDir, 'index.html'), shell({ preview: true, data: data }));
  console.log('Preview written to ' + path.join(previewDir, 'index.html') + ' (not encrypted, no tracking).');
  console.log('\n--- Text copy ---\n' + textCopy(payload).text);
  process.exit(0);
}

const id = arg('--id') || crypto.randomBytes(6).toString('hex').slice(0, 10);
if (!/^[a-z0-9]{6,16}$/.test(id)) stop('bad --id');
const keyText = arg('--key') || b64url(crypto.randomBytes(16));
const key = Buffer.from(keyText.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
if (key.length !== 16) stop('bad --key');
const iv = crypto.randomBytes(12);
const cipher = crypto.createCipheriv('aes-128-gcm', key, iv);
const ct = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final(), cipher.getAuthTag()]);
const data = b64url(Buffer.concat([iv, ct]));
const dir = path.join(ROOT, 'k', id);
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'index.html'), shell({ preview: false, data: data }));

const copy = textCopy(payload);
console.log('Kit for ' + spec.brand + ' (slug ' + slug + ')');
console.log('Link: ' + SITE + 'k/' + id + '/#' + keyText);
console.log('id ' + id + '  key ' + keyText + '  open until ' + expires + ' (closes that day)  removed ' + removeOn);
console.log('Reel ' + spec.reel + '  Add-ons: ' + (copy.addons || 'none') + '  Total ' + copy.total);
console.log('\n--- Text copy for Notion (Quotes Sent) ---\n' + copy.text);
