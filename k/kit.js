// Brand kit page. Every brand gets its own page in k/<id>/ with its details encrypted inside it,
// because this repo is public. The key travels in the link after the # (browsers never send it
// to a server), so only someone with the link can read it.
// Built by tools/make-brand-kit.js. Numbers come from ../../numbers.json, so a refresh updates every kit.
(function () {
  var LIVE = location.hostname === 'onehemansu-dotcom.github.io';
  var PHONE = '+917676337153', PHONE_TEXT = '+91 76763 37153';
  var IMG = window.KIT_IMG || '../../images/';
  var root = document.getElementById('kit');

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function b64(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u;
  }
  var trim1 = function (n) { return n.toFixed(1).replace(/\.0$/, ''); };
  function shortK(n) { return n >= 1e6 ? trim1(n / 1e6) + 'M' : Math.round(n / 1e3) + 'K'; }
  function fromShort(t) { var m = t.match(/^([\d.]+)([KM])$/); return m ? parseFloat(m[1]) * (m[2] === 'M' ? 1e6 : 1e3) : NaN; }
  function inr(n) { return '₹' + Math.round(n).toLocaleString('en-IN'); }

  function load() {
    var el = document.getElementById('kit-data');
    var raw = el.textContent.trim();
    if (el.getAttribute('data-plain') === '1') return Promise.resolve(JSON.parse(raw));
    var key = location.hash.replace(/^#/, '');
    if (!key || !(window.crypto && crypto.subtle)) return Promise.reject(new Error('nokey'));
    var buf = b64(raw);
    return crypto.subtle.importKey('raw', b64(key), 'AES-GCM', false, ['decrypt']).then(function (k) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, k, buf.slice(12));
    }).then(function (pt) { return JSON.parse(new TextDecoder().decode(pt)); });
  }

  function fresh(fallback) {
    if (!LIVE || !window.fetch) return Promise.resolve(fallback);
    return fetch('../../numbers.json?v=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : fallback; })
      .then(function (n) { return n && n.median > 0 ? n : fallback; })
      .catch(function () { return fallback; });
  }

  function niceDate(iso) {
    var d = new Date(iso + 'T12:00:00+05:30');
    var m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return m[d.getUTCMonth()] + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear();
  }

  var PLAY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.8v14.4a.8.8 0 0 0 1.2.7l11.3-7.2a.8.8 0 0 0 0-1.4L8.2 4.1A.8.8 0 0 0 7 4.8Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
  function reelCode(href) { var m = String(href || '').match(/instagram\.com\/(?:[\w.]+\/)?reels?\/([\w-]+)/); return m ? m[1] : ''; }
  function reelsGrid(list, n, group) {
    return '<div class="reels-grid">' + list.map(function (w) {
      var views = w.views > 0 ? w.views : (w.label && n.mostLoved && n.mostLoved[w.label] > 0 ? n.mostLoved[w.label] : 0);
      return '<a data-label="' + group + ': ' + esc(w.title) + '" data-category="' + group + '" class="reel-tile"' + (reelCode(w.href) ? ' data-clip="' + esc(reelCode(w.href)) + '"' : '') + ' href="' + esc(w.href) + '" target="_blank" rel="noopener">' +
        '<img src="' + IMG + esc(w.img) + '" alt="' + esc(w.title) + '" />' +
        (w.badge ? '<img class="reel-badge" src="' + IMG + esc(w.badge) + '" alt="" />' : '') +
        (views ? '<span class="reel-views">' + PLAY_ICON + shortK(views) + '</span>' : '') + '</a>';
    }).join('') + '</div>';
  }
  // YouTube Shorts shelf: tall cards, title and views over the picture, like the Shorts row on YouTube.
  function shortsShelf(list) {
    return '<div class="shorts">' + list.map(function (v) {
      return '<a data-label="Short: ' + esc(v.title) + '" data-category="Short" class="short"' + (v.ig ? ' data-clip="' + esc(v.ig) + '"' : '') + ' href="https://www.youtube.com/shorts/' + esc(v.id) + '" target="_blank" rel="noopener">' +
        '<img src="' + IMG + esc(v.img) + '" alt="' + esc(v.title) + '" />' +
        '<span class="short-views">' + lakhViews(v.views) + '</span>' +
        (watched(v) ? '<span class="short-progress" aria-hidden="true"><i style="width:' + watched(v) + '%"></i></span>' : '') + '</a>';
    }).join('') + '</div>';
  }
  // Share of each Short watched on average (average view duration / length), drawn as the red bar
  function watched(v) {
    var sec = function (t) { var p = String(t || '').split(':'); return p.length === 2 ? (+p[0]) * 60 + (+p[1]) : 0; };
    var a = sec(v.avgView), l = sec(v.length);
    return a > 0 && l > 0 ? Math.min(100, Math.round(a / l * 100)) : 0;
  }
  function lakhViews(x) {
    x = Number(x);
    // Rounded down to one decimal, the way YouTube shows it (225,102 is 2.2L)
    var t = function (v) { return (Math.floor(v * 10) / 10).toFixed(1); };
    return (x >= 1e5 ? t(x / 1e5) + 'L' : x >= 1e3 ? t(x / 1e3) + 'K' : String(x)) + ' views';
  }

  function videos(list, n, group) {
    return '<div class="vids">' + list.map(function (w) {
      var views = w.views > 0 ? w.views : (w.label && n.mostLoved && n.mostLoved[w.label] > 0 ? n.mostLoved[w.label] : 0);
      return '<a data-label="' + group + ': ' + esc(w.title) + '" data-category="' + group + '" class="vid" href="' + esc(w.href) + '" target="_blank" rel="noopener">' +
        '<div class="thumb"><img src="' + IMG + esc(w.img) + '" alt="' + esc(w.title) + '" />' +
        (w.badge ? '<img class="badge" src="' + IMG + esc(w.badge) + '" alt="" />' : '') + '</div>' +
        '<div class="vid-meta">' + (views ? shortK(views) + ' views' : '&nbsp;') + '</div></a>';
    }).join('') + '</div>';
  }

  var UP_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="8" fill="currentColor"/><path d="M8 12V4.6M4.8 7.6 8 4.4l3.2 3.2" fill="none" stroke="var(--ground)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function ytRange(yt) {
    var m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var f = function (iso) { var d = new Date(iso + 'T12:00:00+05:30'); return d.getUTCDate() + ' ' + m[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); };
    return yt.from ? f(yt.from).replace(/ \d{4}$/, '') + ' to ' + f(yt.to) : 'last ' + (yt.days || 28) + ' days, as of ' + f(yt.to || yt.date);
  }

  function render(k, n) {
    // His YouTube handle is @Ogladkaa; kits made before Mon, 7 Dec 2026 saved it as "ogladka" (someone else's channel).
    if (!k.contact.youtube || /^ogladka$/i.test(k.contact.youtube)) k.contact.youtube = 'Ogladkaa';
    var medianText = shortK(n.median);
    var median = fromShort(medianText);
    var eng = Math.round(n.engagement * 10) / 1000;
    var price = k.reel.price;

    // YouTube numbers show only when the brand asked for something on YouTube (k.youtube, set by
    // tools/make-brand-kit.js). They come from his YouTube Studio media kit, saved in numbers.json.
    var yt = k.youtube ? (n.youtube || (k.numbers && k.numbers.youtube)) : null;
    if (yt && !(yt.views > 0)) yt = null;
    function lakh(x) {
      x = Number(x);
      var t = function (v) { return (Math.floor(v * 10) / 10).toFixed(1); };
      return x >= 1e7 ? t(x / 1e7) + 'Cr' : x >= 1e5 ? t(x / 1e5) + 'L' : x >= 1e3 ? t(x / 1e3) + 'K' : String(Math.round(x));
    }
    function up(t) { return '<span class="yt-up">' + UP_ICON + esc(t) + '</span>'; }

    // Top stats: Instagram only, or Instagram and YouTube together when the kit shows YouTube.
    // Non-followers and engagement are combined (weighted by views) once YouTube's figures are saved.
    var head = { views: n.views30, nf: n.nonFollowerPct, eng: eng * 100 };
    if (yt) {
      var all = n.views30 + yt.views;
      head.views = all;
      if (yt.nonSubscriberPct > 0) head.nf = (n.views30 * n.nonFollowerPct + yt.views * yt.nonSubscriberPct) / all;
      if (yt.engagementPct > 0) head.eng = (n.views30 * eng * 100 + yt.views * yt.engagementPct) / all;
    }
    // Instagram insights, laid out like Instagram's professional dashboard: shown when the kit
    // covers more than one platform (the top stats are combined), or when the spec asks for it.
    var showIg = !!(yt || k.igInsights);
    var aud = n.igAudience;
    var full = function (x) { return Math.round(x).toLocaleString('en-US'); };
    var igBar = function (label, pct) {
      return '<div class="igd-row"><span>' + label + '</span><b>' + Number(pct).toFixed(1) + '%</b></div><div class="igd-bar one"><i style="width:' + Number(pct) + '%"></i></div>';
    };
    var igSection = !showIg ? '' :
      '<section data-section="Instagram">' +
        '<div class="yt-head"><h2 class="h2-sm ins-title"><img class="ins-logo" src="' + IMG + 'logo-instagram.png" alt="" />Instagram insights</h2><span class="igd-chip">30 days</span></div>' +
        '<div class="yt-grid">' +
          '<div class="igd-card"><div class="igd-label">Views</div><div class="igd-num">' + full(n.views30) + '</div></div>' +
          '<div class="igd-card"><div class="igd-label">Viewers</div><div class="igd-num">' + full(n.reached30) + '</div></div>' +
          '<div class="igd-card"><div class="igd-label">Followers</div><div class="igd-num">' + full(n.followers) + '</div></div>' +
          '<div class="igd-card yt-wide"><div class="igd-label">Views from</div>' +
            '<div class="igd-bar"><i class="f" style="width:' + (100 - n.nonFollowerPct) + '%"></i><i class="nf" style="width:' + n.nonFollowerPct + '%"></i></div>' +
            '<div class="igd-legend"><span><em class="dot f"></em>Followers ' + (100 - n.nonFollowerPct).toFixed(1) + '%</span><span><em class="dot nf"></em>Non-followers ' + n.nonFollowerPct.toFixed(1) + '%</span></div>' +
            (aud ? '<div class="igd-aud"><div class="igd-label">Audience</div>' + igBar('Men', aud.men) + igBar('Age 18 to 24', aud.ages['18-24']) + igBar('Age 25 to 34', aud.ages['25-34']) + '</div>' : '') +
          '</div>' +
        '</div>' +
        '<p class="foot">From Instagram insights, as of ' + esc(niceDate(n.date)) + '</p>' +
      '</section>';

    var total = price, priced = false;
    var rows = k.items.map(function (it) {
      if (it.price > 0) { total += it.price; priced = true; }
      return '<div class="q-row" data-label="Collab: ' + esc(it.title) + '" data-category="Collab"><div><div class="row-title">' + esc(it.title) + '</div>' +
        (it.desc ? '<div class="row-desc">' + esc(it.desc) + '</div>' : '') + '</div>' +
        (it.price > 0 ? '<span class="q-amt">' + inr(it.price) + '</span>'
          : it.was > 0 ? '<span class="q-amt"><s class="q-was">' + inr(it.was) + '</s>' + esc(it.note || 'Complimentary') + '</span>'
          : '<span class="q-amt muted">' + esc(it.note || 'Included') + '</span>') + '</div>';
    }).join('') + (k.notOffered || []).map(function (it) {
      return '<div class="q-row" data-label="Collab: ' + esc(it.title) + '" data-category="Collab"><div class="row-title">' + esc(it.title) + '</div><span class="q-amt muted">Not offered</span></div>';
    }).join('');

    var contact = [
      ['Phone', '<a data-label="Contact: Call" data-category="Contact" href="tel:' + k.contact.phone.replace(/\s/g, '') + '">' + esc(k.contact.phone) + '</a>'],
      ['Email', '<span class="sel" data-label="Contact: Email" data-category="Contact">' + esc(k.contact.email) + '</span>']
    ].map(function (r) { return '<div class="c-row"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>'; }).join('');

    root.innerHTML =
      '<section data-section="Intro" class="ig">' +
        '<div class="ig-bar"><div class="ig-user">' + esc(k.contact.instagram) + VERIFIED + '</div>' +
          '<div class="ig-icons"><a data-label="Social: Instagram" data-category="Social" aria-label="Instagram" href="https://www.instagram.com/' + esc(k.contact.instagram) + '/" target="_blank" rel="noopener">' + IG_ICON + '</a>' +
          '<a data-label="Social: YouTube" data-category="Social" aria-label="YouTube" href="https://www.youtube.com/@' + esc(k.contact.youtube) + '" target="_blank" rel="noopener">' + YT_ICON + '</a></div></div>' +
        '<div class="ig-top"><img class="ig-avatar" src="' + IMG + 'avatar.webp" alt="' + esc(k.contact.name) + '" />' +
          '<div class="ig-right"><div class="ig-name">' + esc(k.contact.name) + '</div><div class="ig-stats">' +
            '<div><b>' + shortK(head.views) + '</b><span>' + (yt ? 'monthly views' : '30-day views') + '</span></div>' +
            '<div><b>' + head.nf.toFixed(1) + '%</b><span>non-followers</span></div>' +
            '<div><b class="good">' + head.eng.toFixed(1) + '%</b><span>engagement</span></div>' +
          '</div></div></div>' +
        '<div class="ig-bio">' + (k.pitch ? '<div class="ig-cat">The person behind OG Ladka, Bengaluru</div><p>' + esc(k.pitch) + '</p>' : '') + '<div class="ig-asof">Numbers as of ' + esc(niceDate(n.date)) + '</div></div>' +
      '</section>' +
      igSection +
      (k.partnerships && k.partnerships.length ?
        '<section data-section="Made For Brands"><h2 class="h2-sm">Made for similar brands recently</h2>' + reelsGrid(k.partnerships, n, 'Brand video') + '</section>' : '') +
      // Instagram favourites (only when the brand asked for best-performing content), as a Reels grid
      (k.favourites && k.originals && k.originals.length ?
        '<section data-section="Audience Favourites"><h2 class="h2-sm">Audience favourites</h2>' +
          (yt ? '<p class="sec-sub">Top Reels on Instagram</p>' : '') + reelsGrid(k.originals, n, 'Original') + '</section>' : '') +
      (yt ?
        '<section data-section="YouTube">' +
          '<div class="yt-head"><h2 class="h2-sm ins-title"><img class="ins-logo yt" src="' + IMG + 'logo-youtube.png" alt="" />YouTube insights</h2><span class="yt-chip">' + esc(yt.days || 28) + ' days</span></div>' +
          '<div class="yt-grid">' +
            '<div class="yt-card"><div class="yt-label">Views</div><div class="yt-num">' + lakh(yt.views) + '</div>' + (yt.viewsChange > 0 ? '<div class="yt-gain">' + up(lakh(yt.viewsChange)) + '</div>' : '') + '</div>' +
            '<div class="yt-card"><div class="yt-label">Audience</div><div class="yt-num">' + lakh(yt.monthlyAudience) + '</div><div class="yt-gain yt-note">monthly</div></div>' +
            '<div class="yt-card"><div class="yt-label">Subscribers</div><div class="yt-num">' + Number(yt.subscribers).toLocaleString('en-IN') + '</div>' +
              (yt.subscribersGained > 0 ? '<div class="yt-gain">' + up('+' + Number(yt.subscribersGained).toLocaleString('en-IN')) + '</div>' : '') + '</div>' +
            (yt.shortsStayedPct > 0 ?
              '<div class="yt-card yt-wide"><div class="yt-label">How viewers engaged with Shorts</div>' +
                '<div class="yt-bar"><i style="width:' + Number(yt.shortsStayedPct) + '%"></i></div>' +
                '<div class="yt-split"><div><b>' + Number(yt.shortsStayedPct).toFixed(1) + '%</b><span>Stayed to watch</span></div>' +
                '<div><b>' + (100 - yt.shortsStayedPct).toFixed(1) + '%</b><span>Swiped away</span></div></div></div>' : '') +
          '</div>' +
          '<p class="foot">From YouTube Studio, ' + esc(ytRange(yt)) + '</p>' +
        '</section>' +
        (yt.topShorts && yt.topShorts.length ?
          // with Instagram favourites above, this one is named for what it is
          '<section data-section="Top Shorts"><h2 class="h2-sm">' + (k.favourites && k.originals && k.originals.length ? 'Top Shorts' : 'Audience favourites') + '</h2>' +
            '<p class="sec-sub">Top Shorts, last ' + esc(yt.days || 28) + ' days</p>' + shortsShelf(yt.topShorts) + '</section>' : '') : '') +
      '<section data-section="Collaboration">' +
        '<h2 class="h2-sm">' + esc(k.dealTitle || 'This collaboration') + '</h2>' +
        '<div class="deal">' +
          '<div class="deal-main" data-label="Collab: Reel" data-category="Collab"><div class="deal-label">' + esc(k.reel.title) + '</div>' +
            '<div class="deal-price">' + inr(price) + '</div><div class="deal-desc">' + esc(k.reel.desc) + '</div></div>' +
          (rows ? '<div class="deal-sub">Add-ons</div><div class="deal-rows">' + rows + '</div>' : '') +
          (priced ? '<div class="q-row q-total"><div class="row-title">Total</div><span class="q-amt">' + inr(total) +
            (k.totalNote ? '<span class="q-plus">' + esc(k.totalNote) + '</span>' : '') + '</span></div>' : '') +
        '</div>' +
        (k.menu ? '' : '<p class="deal-note">Prices cover only what was asked for in your message or email. Anything added later is quoted separately.</p>') +
        (k.dealNotes || []).map(function (t) { return '<p class="deal-note">' + esc(t) + '</p>'; }).join('') +
      '</section>' +
      (k.card === 'rate' || !k.costBreakdown ? '' :
      '<section data-section="Value">' +
        '<h2 class="h2-sm">Cost breakdown</h2>' +
        '<div class="v-card">' +
          '<div class="v-four">' +
            '<div><b>' + medianText + '</b><span>views on a typical Reel</span></div>' +
            '<div><b>₹' + (price / median).toFixed(2) + '</b><span>cost per view</span></div>' +
            '<div><b>₹' + (price / (median * eng)).toFixed(2) + '</b><span>cost per like, comment or share</span></div>' +
            '<div><b>₹' + Math.round(price / median * 1000) + '</b><span>cost per 1,000 views</span></div>' +
          '</div>' +
        '</div>' +
      '</section>') +
      '<section data-section="Contact">' +
        '<h2 class="h2-sm">Contact details</h2>' +
        '<div class="c-rows">' + contact + '</div>' +
      '</section>' +
      '<footer class="kit-foot">' +
        (k.forName ? '<p class="kit-made">This ' + (k.card === 'rate' ? 'rate card' : 'custom media kit') + ' was made for ' + esc(String(k.forName).replace(/\.$/, '')) + '. Prices and numbers can change for other brands, depending on the latest performance and the deliverables.</p>' : '') +
        '<div class="kit-social">' +
        '<a data-label="Social: Instagram" data-category="Social" href="https://www.instagram.com/' + esc(k.contact.instagram) + '/" target="_blank" rel="noopener">' + IG_ICON + 'Instagram</a>' +
        '<a data-label="Social: YouTube" data-category="Social" href="https://www.youtube.com/@' + esc(k.contact.youtube) + '" target="_blank" rel="noopener">' + YT_ICON + 'YouTube</a>' +
        '</div>' +
      '</footer>';
    document.title = k.card === 'rate' ? 'OG Ladka rate card' : 'OG Ladka media kit';
  }

  var VERIFIED = '<svg class="ig-tick" viewBox="0 0 40 40" aria-label="Verified" role="img"><path fill="#0095F6" d="M19.998 3.094 14.638 0l-2.972 5.15H5.432v6.354L0 14.64 3.094 20 0 25.359l5.432 3.137v5.905h5.975L14.638 40l5.36-3.094L25.358 40l3.232-5.6h6.162v-6.01L40 25.359 36.905 20 40 14.641l-5.248-3.03v-6.46h-6.419L25.358 0l-5.36 3.094Zm7.415 11.225 2.254 2.287-11.43 11.5-6.835-6.93 2.244-2.258 4.587 4.581 9.18-9.18Z"/></svg>';
  var IG_ICON = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.8"/><circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none"/></svg>';
  var YT_ICON = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="4"/><path d="M10.2 9.4v5.2l4.4-2.6z" fill="currentColor"/></svg>';


  // Loading screen (same as the link-in-bio site): the page shows only once the photo, the video
  // covers and the fonts are ready, so a slow connection never sees half-built text.
  var revealed = false;
  function reveal() {
    if (revealed) return;
    function finish() {
      if (revealed) return;
      revealed = true;
      var l = document.getElementById('og-loader');
      if (l) { l.classList.add('done'); setTimeout(function () { if (l.parentNode) l.parentNode.removeChild(l); }, 450); }
      document.documentElement.classList.remove('is-loading');
      root.classList.add('kit-in');
    }
    function ready(img) {
      return new Promise(function (res) {
        var dec = function () { (img.decode ? img.decode() : Promise.resolve()).then(res, res); };
        if (img.complete && img.naturalWidth) { dec(); return; }
        img.addEventListener('load', dec, { once: true });
        img.addEventListener('error', res, { once: true });
      });
    }
    var imgs = Array.prototype.slice.call(root.querySelectorAll('img')).slice(0, 8);
    var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.all(imgs.map(ready).concat([fonts])).then(function () { requestAnimationFrame(finish); });
    setTimeout(finish, 6000);
  }

  function broken() {
    root.innerHTML = '<section class="kit-state"><h1 class="h2">This link looks incomplete.</h1>' +
      '<p>Part of the link may have been cut off when it was copied. Call us and we’ll send it again.</p>' +
      '<a class="btn btn-primary" href="tel:' + PHONE + '">Call ' + PHONE_TEXT + '</a></section>';
  }

  // Same tracker as the main kit (app.js), so visits land in the same sheet and the same emails.
  // Extra here: lines of the collaboration they tap show up under Clicked.
  function track(k) {
    if (!LIVE) return;
    var ENDPOINT = 'https://script.google.com/macros/s/AKfycbx9f7u2SH-1THYGTdrqR1QUgxoNfD6T_UKiLgssP8Zp3-HpH8KDJcEgOy8mATVKxyPc/exec';
    function get(x) { try { return localStorage.getItem(x); } catch (e) { return null; } }
    function set(x, v) { try { localStorage.setItem(x, v); } catch (e) {} }
    function tag(a, v) { try { if (typeof clarity === 'function') clarity('set', a, v); } catch (e) {} }
    function ga(label, url, cat) {
      if (typeof gtag === 'function') gtag('event', 'link_click', { click_label: label, link_url: url || '', click_category: cat || 'General' });
    }
    document.addEventListener('click', function (e) {
      var a = e.target.closest('[data-label]');
      if (a) ga(a.getAttribute('data-label'), a.getAttribute('href'), a.getAttribute('data-category'));
    });
    if (get('og_owner') === '1') { tag('owner', 'yes'); return; }
    var brand = String(k.slug || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 40);
    if (!brand) return;
    function rid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
    var vid = get('og_vid'); if (!vid) { vid = rid(); set('og_vid', vid); }
    var visit = rid();
    tag('brand', brand); tag('visit', visit); tag('kit', 'brand kit');
    var cu = '', cs = '';
    try { if (typeof clarity === 'function') clarity('metadata', function (m) { if (m) { cu = m.userId || ''; cs = m.sessionId || ''; } }, false, true); } catch (e) {}
    try { if (typeof clarity === 'function') clarity('upgrade', 'brand kit'); } catch (e) {}
    var ua = navigator.userAgent;
    var device = /iPhone|iPad|iPod/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Other';
    var app = /Instagram/.test(ua) ? 'Instagram' : /FBAN|FBAV/.test(ua) ? 'Facebook' : /LinkedInApp/.test(ua) ? 'LinkedIn' : /WhatsApp/.test(ua) ? 'WhatsApp' : 'Browser';
    var activeMs = 0, since = document.hidden ? 0 : Date.now(), seen = [], clicks = [], dwell = {}, current = '';
    function secs() { return Math.round((activeMs + (since ? Date.now() - since : 0)) / 1000); }
    var secEls = Array.prototype.slice.call(document.querySelectorAll('section[data-section]'));
    function sectionNow() {
      var line = window.innerHeight * 0.4, name = '';
      secEls.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top <= line && r.bottom > line) name = s.getAttribute('data-section'); });
      return name;
    }
    setInterval(function () {
      if (document.hidden) return;
      var name = sectionNow(); if (!name) return;
      current = name; dwell[name] = (dwell[name] || 0) + 1;
      if (seen.indexOf(name) === -1) seen.push(name);
    }, 1000);
    function journey() {
      var parts = seen.map(function (x) { return x + ' ' + (dwell[x] || 0) + 's'; });
      var tail = current ? ' | left at ' + current : '';
      var text = parts.join(', ') + tail;
      if (text.length > 195) text = parts.filter(function (p) { return !/ 0s$/.test(p); }).join(', ') + tail;
      return text.slice(0, 200);
    }
    function send(end) {
      var body = JSON.stringify({ brand: brand, visit: visit, vid: vid, device: device, app: app, secs: secs(),
        sections: journey(), clicks: clicks.join(', ').slice(0, 300), end: end === true ? 1 : 0, cu: cu, cs: cs });
      try { if (navigator.sendBeacon && navigator.sendBeacon(ENDPOINT, body)) return; } catch (e) {}
      try { fetch(ENDPOINT, { method: 'POST', body: body, mode: 'no-cors', keepalive: true }); } catch (e) {}
    }
    send();
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { if (since) { activeMs += Date.now() - since; since = 0; } send(true); } else { since = Date.now(); }
    });
    window.addEventListener('pagehide', function () { send(true); });
    var beats = 0, beat = setInterval(function () { if (document.hidden) return; if (++beats > 20) { clearInterval(beat); return; } send(beats === 20); }, 30000);
    document.addEventListener('click', function (e) {
      var a = e.target.closest('[data-label]'); if (!a) return;
      var label = a.getAttribute('data-label');
      if (clicks.indexOf(label) === -1) clicks.push(label);
      send();
    });
  }

  // Every kit is open for 30 days from the day it was made and first sent (k.date), India time.
  // This one rule covers every kit already sent, so changing OPEN_DAYS here changes them all.
  // An older kit with an earlier k.expires closes on that day instead.
  // After that the kit shows a note with a button that opens a ready email asking for a new one.
  // The page itself stays up until its kit-remove date (tools/make-brand-kit.js); after that the
  // site's 404.html shows the same note.
  var OPEN_DAYS = 30;
  function closesAt(k) {
    var t = new Date(k.date + 'T00:00:00+05:30').getTime() + OPEN_DAYS * 864e5;
    var old = k.expires ? new Date(k.expires + 'T00:00:00+05:30').getTime() : NaN;
    return old < t ? old : t;
  }
  function dmy(iso) {
    var d = new Date(iso + 'T12:00:00+05:30');
    var m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return d.getUTCDate() + ' ' + m[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
  }
  // Phones open their mail app (Gmail on most Android phones); laptops open Gmail in a new tab.
  function mailLink(to, subject, body) {
    var phone = /Android|iPhone|iPad|iPod/.test(navigator.userAgent);
    var href = phone
      ? 'mailto:' + to + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body)
      : 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(to) + '&su=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    return 'href="' + esc(href) + '"' + (phone ? '' : ' target="_blank" rel="noopener"');
  }
  function expired(k) {
    var what = k.card === 'rate' ? 'rate card' : 'media kit';
    var brand = String(k.forName || k.brand || '').replace(/\.$/, '');
    var subject = 'New ' + what + ' request' + (brand ? ': ' + brand : '');
    var body = 'Hi Hemansu,\n\nThe ' + what + ' you sent us on ' + dmy(k.date) + ' has expired. Could you send a new one with your latest numbers?\n\nThanks,\n';
    root.innerHTML = '<section class="kit-state kit-expired" data-section="Expired">' +
      '<h1 class="h2">This ' + what + ' has expired</h1>' +
      '<p>' + (what === 'rate card' ? 'Rate cards' : 'Media kits') + ' stay open for ' + OPEN_DAYS + ' days so the numbers are always fresh. Request a new one to get the latest.</p>' +
      '<a class="btn btn-primary" data-label="Request new kit" data-category="Request" ' + mailLink(k.contact.email, subject, body) + '>Request a new ' + what + '</a>' +
      '<div class="c-rows">' +
        '<div class="c-row"><span>Phone</span><b><a data-label="Contact: Phone" data-category="Contact" href="tel:' + k.contact.phone.replace(/\s/g, '') + '">' + esc(k.contact.phone) + '</a></b></div>' +
        '<div class="c-row"><span>Email</span><b class="sel">' + esc(k.contact.email) + '</b></div>' +
      '</div></section>';
    document.title = 'OG Ladka ' + what;
  }

  // Moving previews: when a video tile scrolls into view, the cover shows for a second, then a short
  // muted clip of that Reel plays inside it on loop: one clean shot (about 2 seconds) where he holds
  // the product or stands with the bike, cut from his own Instagram download. Two copies of each clip:
  // clips/<Instagram code>.mp4 (a small video, used first) and clips/<code>.webp (a moving picture, used
  // when the phone won't autoplay video, like an iPhone in Low Power Mode). On a slow connection the
  // clip starts loading before the tile is on screen and the cover stays until it is ready.
  // clips/index.json lists every clip as "start-end" seconds of the Reel; that also goes on the file
  // links, so a re-cut clip is never served from an old cache. Taps still open the Reel or Short.
  // Skipped only when the phone asks for reduced motion.
  var CLIPS = IMG.replace(/images\/$/, 'clips/');
  function motion() {
    var tiles = [].slice.call(document.querySelectorAll('[data-clip]'));
    if (!tiles.length || !LIVE || !('IntersectionObserver' in window) ||
      (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    fetch(CLIPS + 'index.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (have) {
      tiles = tiles.filter(function (t) { return have && have[t.getAttribute('data-clip')] !== undefined; });
      if (!tiles.length) return;
      var url = function (t, ext) { var c = t.getAttribute('data-clip'); return CLIPS + c + '.' + ext + '?s=' + have[c]; };
      var noVideo = false;   // set once a video was refused, so the rest go straight to moving pictures

      // starts loading 600px before the tile reaches the screen
      var near = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { prepare(en.target); near.unobserve(en.target); } });
      }, { rootMargin: '600px 0px' });
      // plays once the tile has been at least half on screen for a second
      var seen = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var t = en.target; t._visible = en.isIntersecting;
          if (en.isIntersecting) {
            if (!t._timer) t._timer = setTimeout(function () { t._timer = null; t._go = true; play(t); }, 1000);
          } else {
            clearTimeout(t._timer); t._timer = null; t._go = false;
            var v = t.querySelector('video.clip'); if (v) v.pause();
          }
        });
      }, { threshold: 0.5 });

      function prepare(t) {
        if (t._ready) return; t._ready = true;
        if (noVideo) return picture(t);
        var cover = t.querySelector('img');
        var v = document.createElement('video');
        v.className = 'clip';
        v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
        ['muted', 'playsinline', 'webkit-playsinline', 'loop', 'disableremoteplayback'].forEach(function (a) { v.setAttribute(a, ''); });
        v.setAttribute('aria-hidden', 'true');
        if (cover) v.poster = cover.currentSrc || cover.src;
        v.preload = 'auto';
        v.addEventListener('playing', function () { t.classList.add('is-live'); });
        v.addEventListener('canplay', function () { if (t._go && v.paused) play(t); });
        v.addEventListener('error', function () { v.remove(); picture(t); });
        v.src = url(t, 'mp4');
        t.insertBefore(v, t.firstChild.nextSibling);
      }
      function play(t) {
        prepare(t);
        if (t._pic) return showPic(t);
        var v = t.querySelector('video.clip');
        if (!v || !v.paused) return;
        var p = v.play();
        if (p && p.catch) p.catch(function (e) {
          // autoplay refused (Low Power Mode and similar): switch every tile to moving pictures
          if (e && e.name === 'NotAllowedError') { noVideo = true; tiles.forEach(function (x) { var y = x.querySelector('video.clip'); if (y) { y.remove(); picture(x); } }); }
        });
      }
      // loads the moving picture early; it goes on the tile only after the cover's one second
      function picture(t) {
        if (t._pic) return showPic(t);
        var im = t._pic = new Image();
        im.className = 'clip'; im.alt = ''; im.setAttribute('aria-hidden', 'true'); im.decoding = 'async';
        im.onload = function () { im._loaded = true; showPic(t); };
        im.src = url(t, 'webp');
      }
      function showPic(t) {
        var im = t._pic;
        if (!im || !im._loaded || !t._go || im.parentNode) return;
        im.src = im.src;   // restart from the first frame
        t.insertBefore(im, t.firstChild.nextSibling); t.classList.add('is-live');
      }
      tiles.forEach(function (t) { near.observe(t); seen.observe(t); });
    }).catch(function () {});
  }

  load().then(function (k) {
    if (Date.now() >= closesAt(k) && !window.KIT_IGNORE_EXPIRY) { expired(k); track(k); reveal(); return; }
    return fresh(k.numbers).then(function (n) { render(k, n); track(k); reveal(); if (k.motion) motion(); });
  }).catch(function () { broken(); reveal(); });
})();
