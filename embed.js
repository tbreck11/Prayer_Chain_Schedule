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
      '.sched-prayer .sched-points{margin:0;padding-left:1.5em;}' +
      '.sched-prayer .sched-points > li{margin:0 0 28px;padding-left:.25em;}' +
      '.sched-prayer .sched-title{font-weight:700;text-decoration:underline;}' +
      '.sched-prayer .sched-title::after{content:"....";text-decoration:none;display:inline-block;}' +
      '.sched-prayer ul{margin:6px 0 0;padding-left:1.25em;list-style:disc;}' +
      '.sched-prayer ul li{margin:0 0 6px;}';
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

  function renderEntry(e) {
    if (e.type === 'html') return e.html || '';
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
        var b = (s.bullets || []).filter(function (x) { return String(x).trim(); });
        if (b.length) {
          out += '<ul>';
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
      if (el.__schedShowing === key) continue;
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

  window.__schedEmbed = { scan: scan, reload: load, _pick: pick, _render: renderEntry };
  injectStyles();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan);
  load();
  setInterval(scan, 30 * 1000);       // swap content right on time if the page is left open
  setInterval(load, 5 * 60 * 1000);   // pick up newly saved schedules
})();
 