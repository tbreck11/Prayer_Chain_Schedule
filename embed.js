/*
 * Scheduled Content embed
 * Paste on a page:
 *   <div data-sched-slot="home-banner">Optional default content shown when nothing is scheduled</div>
 *   <script src="https://YOUR-USER.github.io/YOUR-REPO/embed.js"></script>
 *
 * Shows the newest entry for that slot whose go-live time has passed
 * (and whose end time, if any, hasn't). Rechecks every 30 seconds.
 */
(function () {
  if (window.__schedEmbed) { window.__schedEmbed.scan(); return; }

  var me = document.currentScript;
  var base = me && me.src ? me.src.replace(/[^\/]*(\?.*)?$/, '') : './';
  var SCHEDULE_URL = base + 'schedule.json';
  var data = null;

  function injectStyles() {
    if (document.getElementById('sched-embed-styles')) return;
    // Fonts and colors inherit from the site so it matches TheChurchCo theme.
    var css =
      '.sched-prayer{box-sizing:border-box;width:100%;max-width:820px;margin:0 auto;line-height:1.6;}' +
      '.sched-prayer .sched-verse{text-align:center;margin:0 auto 32px;max-width:720px;}' +
      '.sched-prayer .sched-ref{white-space:nowrap;}' +
      '.sched-prayer .sched-points{margin:0 auto;padding-left:1.5em;}' +
      '.sched-prayer .sched-points,.sched-prayer .sched-points li{text-align:left !important;}' +
      '.sched-prayer .sched-points > li{margin:0 0 28px;padding-left:.25em;list-style:decimal;}' +
      '.sched-prayer ul.sched-alpha{list-style:lower-alpha;}' +
      '.sched-prayer ul.sched-alpha > li{list-style:lower-alpha;}' +
      '.sched-prayer .sched-title{font-weight:700;text-decoration:underline;}' +
      '.sched-prayer .sched-title::after{content:"....";text-decoration:none;display:inline-block;}' +
      '.sched-prayer ul{margin:6px 0 0;padding-left:1.25em;list-style:disc;}' +
      '.sched-prayer ul li{margin:0 0 6px;}' +
      // Rich (any format) content
      '.sched-rich{box-sizing:border-box;width:100%;max-width:820px;margin:0 auto;line-height:1.6;}' +
      '.sched-rich,.sched-rich *{text-align:left !important;}' +
      '.sched-rich .sched-center,.sched-rich .sched-title{text-align:center !important;}' +
      // !important because the site theme styles h2/h3 very differently (tiny caps / huge display)
      '.sched-rich h2,.sched-rich h3,.sched-rich h4{line-height:1.3 !important;margin:36px 0 12px !important;text-transform:none !important;letter-spacing:normal !important;font-weight:700 !important;padding:0 !important;}' +
      '.sched-rich h2{font-size:1.5em !important;}.sched-rich h3{font-size:1.25em !important;}.sched-rich h4{font-size:1.05em !important;}' +
      '.sched-rich > :first-child{margin-top:0 !important;}' +
      '.sched-rich h2.sched-title{font-size:1.3em !important;margin-bottom:28px !important;}' +
      '.sched-rich p{margin:0 0 14px;}' +
      '.sched-rich ul,.sched-rich ol{margin:0 0 16px;padding-left:1.5em;}' +
      '.sched-rich ul > li{list-style:disc;}.sched-rich ol > li{list-style:decimal;}' +
      '.sched-rich li{margin:0 0 6px;}' +
      '.sched-rich .sched-quote{font-style:italic;}' +
      '.sched-rich .sched-pray,.sched-rich blockquote{margin:0 0 16px;padding:4px 0 4px 16px;border-left:3px solid currentColor;font-style:italic;}' +
      '.sched-rich hr{border:0;border-top:1px solid currentColor;opacity:.2;margin:28px 0;}';
    var s = document.createElement('style');
    s.id = 'sched-embed-styles';
    s.textContent = css;
    document.head.appendChild(s);
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function safeUrl(u) {
    u = String(u || '').trim();
    return /^(https?:|mailto:|tel:|\/|#)/i.test(u) ? u : '';
  }

  // ---------- Rich (any format) content ----------
  var ALLOWED = { P: 1, H2: 1, H3: 1, H4: 1, STRONG: 1, B: 1, EM: 1, I: 1, U: 1, UL: 1, OL: 1, LI: 1, BLOCKQUOTE: 1, BR: 1, A: 1, HR: 1 };
  var ALLOWED_CLASSES = { 'sched-pray': 1, 'sched-quote': 1, 'sched-center': 1, 'sched-title': 1 };

  // Keep only safe formatting tags; drop styles, scripts and Word junk.
  function sanitize(html) {
    var doc = new DOMParser().parseFromString('<div>' + (html || '') + '</div>', 'text/html');
    function clean(node) {
      var kids = Array.prototype.slice.call(node.childNodes);
      kids.forEach(function (n) {
        if (n.nodeType === 3) return;                       // text
        if (n.nodeType !== 1) { n.remove(); return; }       // comments etc.
        var tag = n.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'META' || tag === 'LINK' || tag === 'TITLE') { n.remove(); return; }
        if (tag === 'H1') { var h = doc.createElement('h2'); while (n.firstChild) h.appendChild(n.firstChild); n.replaceWith(h); n = h; tag = 'H2'; }
        if (tag === 'H5' || tag === 'H6') { var h4 = doc.createElement('h4'); while (n.firstChild) h4.appendChild(n.firstChild); n.replaceWith(h4); n = h4; tag = 'H4'; }
        clean(n);
        if (!ALLOWED[tag]) {                               // unwrap unknown tags (span, div, font…)
          if (tag === 'DIV') { var p = doc.createElement('p'); while (n.firstChild) p.appendChild(n.firstChild); n.replaceWith(p); n = p; }
          else { while (n.firstChild) n.parentNode.insertBefore(n.firstChild, n); n.remove(); return; }
        }
        var keepClass = (n.getAttribute('class') || '').split(/\s+/).filter(function (c) { return ALLOWED_CLASSES[c]; }).join(' ');
        var href = n.tagName === 'A' ? n.getAttribute('href') : null;
        while (n.attributes.length) n.removeAttribute(n.attributes[0].name);
        if (keepClass) n.setAttribute('class', keepClass);
        if (href && /^(https?:|mailto:|tel:)/i.test(href)) { n.setAttribute('href', href); n.setAttribute('target', '_blank'); n.setAttribute('rel', 'noopener'); }
      });
    }
    var root = doc.body.firstChild;
    clean(root);
    // remove empty paragraphs
    Array.prototype.forEach.call(root.querySelectorAll('p,li,h2,h3,h4'), function (el) {
      if (!el.textContent.trim() && !el.querySelector('br')) el.remove();
    });
    return root.innerHTML;
  }

  function renderEntry(e) {
    if (e.type === 'html') return e.html || '';
    if (e.type === 'rich') return '<div class="sched-rich">' + sanitize(e.html) + '</div>';
    // Default type: verse + numbered points with bullets
    var out = '<div class="sched-prayer">';
    if (e.verse) {
      var v = String(e.verse).trim().replace(/^["“]|["”]$/g, '');
      out += '<p class="sched-verse">“' + esc(v) + '”' +
        (e.reference ? ' <span class="sched-ref">- ' + esc(e.reference) + '</span>' : '') + '</p>';
    }
    if (e.sections && e.sections.length) {
      out += '<ol class="sched-points">';
      e.sections.forEach(function (s) {
        out += '<li><span class="sched-title">' + esc(s.title) + '</span>';
        // Split run-together lettered items ("a. … b. … c. …") and show them as an a/b/c list
        var b = [], lettered = false;
        (s.bullets || []).forEach(function (x) {
          x = String(x).trim();
          if (!x) return;
          if (/^[a-z][\.\)]\s/.test(x)) {
            lettered = true;
            x.split(/\s+(?=[a-z][\.\)]\s)/).forEach(function (part) {
              part = part.replace(/^[a-z][\.\)]\s+/, '').trim();
              if (part) b.push(part);
            });
          } else b.push(x);
        });
        if (b.length) {
          out += '<ul' + (lettered ? ' class="sched-alpha"' : '') + '>';
          b.forEach(function (x) { out += '<li>' + esc(x) + '</li>'; });
          out += '</ul>';
        }
        out += '</li>';
      });
      out += '</ol>';
    }
    return out + '</div>';
  }

  function pick(entries, slot, now) {
    var best = null;
    (entries || []).forEach(function (e) {
      if (e.slot !== slot) return;
      var start = Date.parse(e.start);
      if (isNaN(start) || start > now) return;
      if (e.end && Date.parse(e.end) <= now) return;
      if (!best || start > Date.parse(best.start)) best = e;
    });
    return best;
  }

  function scan() {
    var els = document.querySelectorAll('[data-sched-slot]');
    var now = Date.now();
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.__schedFallback === undefined) el.__schedFallback = el.innerHTML;
      if (!data) continue;
      var entry = pick(data.entries, el.getAttribute('data-sched-slot'), now);
      var key = entry ? entry.id + ':' + (entry.updated || '') : '__fallback';
      // Skip if already showing — unless the site's page builder wiped the content after we rendered.
      if (el.__schedShowing === key && !(entry && !el.firstChild)) continue;
      el.__schedShowing = key;
      el.innerHTML = entry ? renderEntry(entry) : el.__schedFallback;
      if (entry && entry.type === 'html') runScripts(el);
    }
  }

  // Scripts inserted with innerHTML don't run; re-create them so custom HTML embeds work.
  function runScripts(el) {
    var scripts = el.querySelectorAll('script');
    for (var i = 0; i < scripts.length; i++) {
      var old = scripts[i], s = document.createElement('script');
      for (var j = 0; j < old.attributes.length; j++) s.setAttribute(old.attributes[j].name, old.attributes[j].value);
      s.text = old.text;
      old.parentNode.replaceChild(s, old);
    }
  }

  function load() {
    return fetch(SCHEDULE_URL + '?t=' + Math.floor(Date.now() / 60000), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (json) { data = json; scan(); })
      .catch(function (err) { console.warn('[scheduled-content] could not load schedule:', err); });
  }

  window.__schedEmbed = { scan: scan, reload: load, _pick: pick, _render: renderEntry, _sanitize: sanitize };
  injectStyles();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan);
  // TheChurchCo renders blocks with JavaScript; re-check when the page re-renders.
  if (window.MutationObserver) {
    var pending = null;
    new MutationObserver(function () {
      if (pending) return;
      pending = setTimeout(function () { pending = null; scan(); }, 150);
    }).observe(document.documentElement, { childList: true, subtree: true });
  }
  load();
  setInterval(scan, 30 * 1000);       // swap content right on time if the page is left open
  setInterval(load, 5 * 60 * 1000);   // pick up newly saved schedules
})();
