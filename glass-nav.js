/* Glass navigation for the trainee portal.
 * Computer: floating glass sidebar (collapsed icons, expands to labels, remembers the choice).
 * Phone and tablet: floating glass tab bar with a raised bubble, plus a "More" sheet.
 * It only drives controls the portal already has, so removing this one script tag restores the old look.
 * Load it once, deferred, after motion.js.
 */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement, app = doc.getElementById('app');
  if (!app || app.__glass) return;
  app.__glass = true;
  var $ = function (id) { return doc.getElementById(id); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var KEY = 'serag-sidebar';

  /* ---------- icons (same 24px line style as the portal) ---------- */
  var I = {
    home: '<path d="M4 11 12 4l8 7v8.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19.5z"/><path d="M9.5 21v-6h5v6"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M9.5 17h5"/>',
    live: '<circle cx="12" cy="12" r="2.5"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5V5.5M8.5 7.5h7M8.5 11h5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    chat: '<path d="M4 19.5 5.3 15A8 8 0 1 1 9 18.7z"/><path d="M9 10.5h6M9 13.5h4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5v.01"/>',
    star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.25 4.1 1 5.8L12 16.8 6.75 19.6l1-5.8L3.5 9.7l5.9-.9z"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M14.5 8.5l2 2"/>',
    logout: '<path d="M15 4h3.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H15"/><path d="M10 16l-4-4 4-4M6 12h10"/>',
    more: '<circle cx="6.5" cy="6.5" r="2.7"/><circle cx="17.5" cy="6.5" r="2.7"/><circle cx="6.5" cy="17.5" r="2.7"/><circle cx="17.5" cy="17.5" r="2.7"/>',
    chev: '<path d="m9 6 6 6-6 6"/>'
  };
  var svg = function (k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + I[k] + '</svg>'; };
  var two = function (ar, en) { return '<span class="ar">' + ar + '</span><span class="en">' + en + '</span>'; };

  /* ---------- items: a section to scroll to (sel) or a portal control to press (press) ---------- */
  var ITEMS = {
    home:    { i: 'home',   ar: 'الرئيسية',        en: 'Home',           sel: '.welcome' },
    goals:   { i: 'trophy', ar: 'السلسلة والأهداف', en: 'Streak & goals', sel: '#game', arS: 'أهدافي', enS: 'Goals' },
    live:    { i: 'live',   ar: 'الجلسات المباشرة', en: 'Live sessions',  sel: '#liveWrap', arS: 'المباشر', enS: 'Live' },
    content: { i: 'book',   ar: 'محتوى الدبلومة',   en: 'Course content', sel: '#chapters', head: 1, arS: 'المحتوى', enS: 'Content' },
    search:  { i: 'search', ar: 'بحث',             en: 'Search',         run: function () { go('content'); $('q').focus({ preventScroll: true }); } },
    bell:    { i: 'bell',   ar: 'التنبيهات',        en: 'Updates',        press: 'bell' },
    support: { i: 'chat',   ar: 'الدعم عبر واتساب', en: 'WhatsApp support', press: 'support' },
    tour:    { i: 'info',   ar: 'جولة في البوابة',  en: 'Take the tour',  press: 'tourBtn' },
    rate:    { i: 'star',   ar: 'قيّمنا',           en: 'Rate us',        press: 'rateBtn' },
    pw:      { i: 'key',    ar: 'كلمة المرور',      en: 'Password',       press: 'chgPw' },
    out:     { i: 'logout', ar: 'خروج',            en: 'Sign out',       press: 'logout' }
  };
  var btn = function (k, short) {
    var d = ITEMS[k];
    return '<button type="button" class="gn-b" data-gn="' + k + '"><span class="gn-i">' + svg(d.i) + (k === 'bell' ? '<em class="gn-n" hidden></em>' : '') + '</span><span class="gn-l">' +
      two(short && d.arS || d.ar, short && d.enS || d.en) + '</span></button>';
  };
  var list = function (keys, short) { return keys.map(function (k) { return btn(k, short); }).join(''); };

  /* ---------- styles ---------- */
  var css = `
:root{--gn-glass:linear-gradient(160deg,rgba(255,255,255,.17),rgba(255,255,255,.055) 45%,rgba(0,201,167,.10));--gn-tint:rgba(16,34,76,.6);--gn-edge:rgba(255,255,255,.26);--gn-ink:rgba(236,243,255,.84);--gn-hover:rgba(255,255,255,.11);--gn-shadow:0 22px 50px rgba(0,0,0,.42),inset 0 1px 0 rgba(255,255,255,.22);--gn-bub:linear-gradient(145deg,#19DDBd,#0077E6)}
:root[data-theme="light"]{--gn-glass:linear-gradient(160deg,rgba(255,255,255,.86),rgba(255,255,255,.5) 50%,rgba(0,168,140,.12));--gn-tint:rgba(255,255,255,.66);--gn-edge:rgba(13,27,62,.15);--gn-ink:#33446A;--gn-hover:rgba(0,80,230,.08);--gn-shadow:0 18px 44px rgba(13,27,62,.17),inset 0 1px 0 #fff;--gn-bub:linear-gradient(145deg,#00957C,#0050E6)}
@media (prefers-color-scheme:light){:root:not([data-theme="dark"]){--gn-glass:linear-gradient(160deg,rgba(255,255,255,.86),rgba(255,255,255,.5) 50%,rgba(0,168,140,.12));--gn-tint:rgba(255,255,255,.66);--gn-edge:rgba(13,27,62,.15);--gn-ink:#33446A;--gn-hover:rgba(0,80,230,.08);--gn-shadow:0 18px 44px rgba(13,27,62,.17),inset 0 1px 0 #fff;--gn-bub:linear-gradient(145deg,#00957C,#0050E6)}}
.gn-b{border:0;background:none;padding:0;cursor:pointer;color:var(--gn-ink);font-weight:700;text-align:start;position:relative}
.gn-b[hidden]{display:none!important}
.gn-i{position:relative;display:grid;place-items:center;flex:none}
.gn-i svg,.gn-tg svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.gn-n{position:absolute;top:5px;inset-inline-end:4px;min-width:17px;height:17px;padding:0 4px;border-radius:99px;background:#E5484D;color:#fff;font:800 10.5px/17px var(--fs-num);text-align:center;direction:ltr}
#gnSide,#gnTabs,#gnSheet{display:none}

/* ===== computer: sidebar ===== */
@media (min-width:901px){
  .top #tourBtn,.top #rateBtn,.top #chgPw,.top #logout{display:none}
  #app{--gn-w:70px}
  #app.gn-open{--gn-w:226px}
  .top-in,main.wrap{transition:padding .35s cubic-bezier(.3,.9,.3,1)}
  main.wrap{padding-inline-start:max(24px,calc(var(--gn-w) + 40px - max(0px,(100vw - 1200px)/2)))}
  #gnSide{display:block;position:fixed;z-index:55;inset-inline-start:18px;top:calc(50% + 32px);transform:translateY(-50%);width:var(--gn-w);transition:width .35s cubic-bezier(.3,.9,.3,1)}
  .gn-pill{position:relative;display:flex;flex-direction:column;gap:3px;padding:16px 9px 9px;border-radius:35px;border:1px solid var(--gn-edge);background:var(--gn-glass),var(--gn-tint);-webkit-backdrop-filter:blur(20px) saturate(170%);backdrop-filter:blur(20px) saturate(170%);box-shadow:var(--gn-shadow)}
  #gnSide .gn-b{display:flex;align-items:center;width:100%;height:46px;border-radius:23px;transition:color .2s,background .2s}
  #gnSide .gn-i{width:50px;height:46px}
  #gnSide .gn-b:hover{background:var(--gn-hover);color:var(--ink)}
  #gnSide .gn-b:hover .gn-i svg{transform:scale(1.1)}
  #gnSide .gn-i svg{transition:transform .2s}
  #gnSide .gn-b.on{color:#fff}
  #gnSide .gn-b.on:hover{background:none}
  #gnSide .gn-l{font-size:14px;white-space:nowrap;opacity:0;visibility:hidden;transition:opacity .2s}
  .gn-open #gnSide .gn-l{opacity:1;visibility:visible;transition-delay:.12s}
  .gn-sep{height:1px;margin:7px 14px;background:var(--gn-edge)}
  .gn-glow{position:absolute;top:0;left:9px;right:9px;height:46px;border-radius:23px;background:var(--gn-bub);box-shadow:0 8px 22px rgba(0,150,210,.42),inset 0 1px 0 rgba(255,255,255,.45);transition:transform .45s cubic-bezier(.3,1.35,.5,1);pointer-events:none}
  .gn-tg{position:absolute;z-index:2;top:-9px;inset-inline-end:-9px;width:32px;height:32px;padding:0;border:0;border-radius:50%;background:#fff;color:#0D1B3E;box-shadow:0 6px 16px rgba(0,0,0,.3);cursor:pointer;display:grid;place-items:center}
  .gn-tg svg{width:16px;height:16px;stroke-width:2.4;transition:transform .35s}
  [dir="rtl"] .gn-tg svg{transform:scaleX(-1)}
  .gn-open .gn-tg svg{transform:scaleX(-1)}
  [dir="rtl"] .gn-open .gn-tg svg{transform:none}
  /* label bubble while collapsed */
  #app:not(.gn-open) #gnSide .gn-l{position:absolute;inset-inline-start:calc(100% + 16px);top:50%;transform:translateY(-50%);padding:6px 13px;border-radius:12px;background:var(--solid);color:var(--ink);border:1px solid var(--line-2);box-shadow:0 10px 26px rgba(0,0,0,.25);font-size:13px;pointer-events:none}
  #app:not(.gn-open) #gnSide .gn-b:hover .gn-l,#app:not(.gn-open) #gnSide .gn-b:focus-visible .gn-l{opacity:1;visibility:visible}
}
@media (min-width:901px) and (max-height:760px){
  #gnSide .gn-b,#gnSide .gn-i,.gn-glow{height:38px}.gn-pill{gap:1px;padding-top:14px}.gn-sep{margin-block:4px}
}

/* ===== phone and tablet: tab bar ===== */
@media (max-width:900px){
  .top #tourBtn,.top #rateBtn,.top #chgPw,.top #logout{display:none}
  .top .who{border:0;padding:0}
  #app{padding-bottom:calc(104px + env(safe-area-inset-bottom,0px))}
  #gnTabs{display:block;position:fixed;z-index:55;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom,0px));width:min(440px,calc(100vw - 28px));height:68px}
  .gn-bar{position:absolute;inset:0;background:var(--gn-glass),var(--gn-tint);-webkit-backdrop-filter:blur(18px) saturate(170%);backdrop-filter:blur(18px) saturate(170%)}
  .gn-line{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
  .gn-line path{fill:none;stroke:var(--gn-edge);stroke-width:1.2;filter:drop-shadow(0 10px 14px rgba(0,0,0,.5))}
  .gn-ball{position:absolute;top:-21px;left:-24px;width:48px;height:48px;border-radius:50%;background:var(--gn-bub);box-shadow:0 8px 20px rgba(0,150,210,.45),inset 0 1px 0 rgba(255,255,255,.5)}
  .gn-row{position:absolute;inset:0;padding:0 20px;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr)}
  #gnTabs .gn-b{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:68px;padding-bottom:9px;text-align:center}
  #gnTabs .gn-i{width:44px;height:34px;transition:transform .35s cubic-bezier(.3,1.35,.5,1)}
  #gnTabs .gn-l{font-size:11.5px;line-height:1.5;white-space:nowrap}
  #gnTabs .gn-b.on{color:var(--ink)}
  #gnTabs .gn-b.on .gn-i{transform:translateY(-28px);color:#fff}
  [data-serag-chat]{bottom:calc(98px + env(safe-area-inset-bottom,0px))!important}
  html.gn-chat #gnTabs{display:none}
  html.gn-more [data-serag-chat]{display:none!important}
  html.gn-chat [data-serag-chat]{bottom:calc(20px + env(safe-area-inset-bottom,0px))!important}
  .toast{bottom:calc(112px + env(safe-area-inset-bottom,0px));width:max-content;max-width:calc(100vw - 32px)}

  #gnSheet:not([hidden]){display:block;position:fixed;inset:0;z-index:65}
  .gn-dim{position:absolute;inset:0;background:rgba(6,12,28,.55);animation:gn-in .2s}
  .gn-card{position:absolute;left:0;right:0;margin-inline:auto;bottom:calc(14px + env(safe-area-inset-bottom,0px));width:min(440px,calc(100vw - 28px));padding:12px;border-radius:28px;border:1px solid var(--gn-edge);background:var(--gn-glass),var(--gn-tint);-webkit-backdrop-filter:blur(26px) saturate(170%);backdrop-filter:blur(26px) saturate(170%);box-shadow:var(--gn-shadow);animation:gn-up .28s cubic-bezier(.2,.9,.3,1)}
  .gn-me{padding:6px 12px 10px;font-weight:800;font-size:16px;color:var(--ink)}
  .gn-card .gn-b{display:flex;align-items:center;width:100%;height:50px;border-radius:16px;color:var(--ink);font-size:15px}
  .gn-card .gn-b:active{background:var(--gn-hover)}
  .gn-card .gn-i{width:48px;height:50px}
  @keyframes gn-in{from{opacity:0}}
  @keyframes gn-up{from{opacity:0;transform:translateY(26px)}}
}

/* the chat button used to cover the tour's Next button near the corner */
html:has(.tr-pop) [data-serag-chat]{display:none!important}

/* ===== loading screen ===== */
.boot{background:radial-gradient(circle at 50% 46%,rgba(0,201,167,.26),transparent 46%),radial-gradient(circle at 50% 46%,rgba(0,87,255,.24),transparent 68%),var(--bg)}
.boot .spin{display:none}
.gn-logo{width:84px;height:84px;overflow:visible;filter:drop-shadow(0 0 22px rgba(0,201,167,.5))}
.gn-logo line{stroke-dasharray:24;animation:gn-draw 1.8s ease-in-out infinite alternate}
.gn-logo circle{transform-box:fill-box;transform-origin:center;animation:gn-dot 1.8s ease-in-out infinite alternate}
@keyframes gn-draw{from{stroke-dashoffset:24}60%,to{stroke-dashoffset:0}}
@keyframes gn-dot{from{transform:scale(.55);opacity:.5}60%,to{transform:none;opacity:1}}
@media (prefers-reduced-transparency:reduce){.gn-pill,.gn-bar,.gn-card{background:var(--solid);-webkit-backdrop-filter:none;backdrop-filter:none}}
`;
  var st = doc.createElement('style'); st.textContent = css; doc.head.appendChild(st);

  /* ---------- markup ---------- */
  var side = doc.createElement('nav'); side.id = 'gnSide'; side.setAttribute('aria-label', 'Portal');
  side.innerHTML = '<button type="button" class="gn-tg" aria-label="Expand menu" aria-expanded="false">' + svg('chev') + '</button><div class="gn-pill"><span class="gn-glow"></span>' +
    list(['home', 'goals', 'live', 'content', 'search']) + '<div class="gn-sep"></div>' + list(['bell', 'support', 'tour', 'rate']) + '<div class="gn-sep"></div>' + list(['pw', 'out']) + '</div>';
  var tabs = doc.createElement('nav'); tabs.id = 'gnTabs'; tabs.setAttribute('aria-label', 'Portal');
  tabs.innerHTML = '<div class="gn-bar"></div><svg class="gn-line" aria-hidden="true"><path/></svg><span class="gn-ball"></span><div class="gn-row">' + list(['home', 'goals', 'live', 'content'], 1) +
    '<button type="button" class="gn-b" data-gn="more" aria-haspopup="dialog"><span class="gn-i">' + svg('more') + '</span><span class="gn-l">' + two('المزيد', 'More') + '</span></button></div>';
  var sheet = doc.createElement('div'); sheet.id = 'gnSheet'; sheet.hidden = true; sheet.setAttribute('data-nomotion', ''); sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-label', 'More');
  sheet.innerHTML = '<div class="gn-dim"></div><div class="gn-card"><div class="gn-me"></div>' + list(['search', 'tour', 'rate', 'support', 'pw', 'out']) + '</div>';
  app.append(side, tabs, sheet);

  var spin = doc.querySelector('.boot .spin');
  if (spin) spin.insertAdjacentHTML('afterend', '<svg class="gn-logo" viewBox="0 0 40 40" aria-hidden="true"><line x1="9" y1="30" x2="20" y2="12" stroke="#3AA0FF" stroke-width="3" stroke-linecap="round"/><line x1="20" y1="12" x2="31" y2="25" stroke="#00C9A7" stroke-width="3" stroke-linecap="round"/><circle cx="9" cy="30" r="5" fill="#3AA0FF"/><circle cx="20" cy="12" r="5" fill="#0057FF"/><circle cx="31" cy="25" r="5.5" fill="#00C9A7"/></svg>');

  /* ---------- actions ---------- */
  var active = 'home', lockUntil = 0;
  function target(k) { var d = ITEMS[k], el = doc.querySelector(d.sel); return d.head && el ? (el.previousElementSibling || el) : el; }
  function go(k) {
    var el = target(k); if (!el) return;
    var y = k === 'home' ? 0 : el.getBoundingClientRect().top + scrollY - 90;
    lockUntil = Date.now() + 900; mark(k);
    scrollTo({ top: Math.max(0, y), behavior: reduce ? 'auto' : 'smooth' });
  }
  function closeSheet(focus) { if (sheet.hidden) return; sheet.hidden = true; root.classList.remove('gn-more'); if (focus) tabs.querySelector('[data-gn="more"]').focus(); }
  app.addEventListener('click', function (e) {
    var b = e.target.closest('[data-gn]');
    if (!b) { if (e.target.closest('.gn-dim')) closeSheet(true); return; }
    var k = b.dataset.gn, d = ITEMS[k];
    if (k === 'more') { sheet.querySelector('.gn-me').textContent = $('whoName').textContent; sheet.hidden = false; root.classList.add('gn-more'); sheet.querySelector('.gn-b:not([hidden])').focus(); return; }
    closeSheet();
    if (d.press) { e.stopPropagation(); $(d.press).click(); } else if (d.run) d.run(); else go(k);
  });
  sheet.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeSheet(true); return; }
    if (e.key !== 'Tab') return;
    var f = [].slice.call(sheet.querySelectorAll('.gn-b:not([hidden])')), i = f.indexOf(doc.activeElement);
    e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
  });

  /* ---------- expand / collapse ---------- */
  var tg = side.querySelector('.gn-tg');
  function setOpen(o) { app.classList.toggle('gn-open', o); tg.setAttribute('aria-expanded', o); tg.setAttribute('aria-label', o ? 'Collapse menu' : 'Expand menu'); }
  var saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
  setOpen(saved === '1');
  tg.addEventListener('click', function () { var o = !app.classList.contains('gn-open'); setOpen(o); try { localStorage.setItem(KEY, o ? '1' : '0'); } catch (e) {} });

  /* ---------- active item: glow in the sidebar, bubble and notch in the tab bar ---------- */
  var glow = side.querySelector('.gn-glow'), bar = tabs.querySelector('.gn-bar'), line = tabs.querySelector('path'), ball = tabs.querySelector('.gn-ball');
  var pos = null, raf = 0;
  function shape(cx, w) {
    var h = 68, r = 28, n = 39, d = 31, l = Math.max(6, Math.min(r, cx - n)), q = Math.max(6, Math.min(r, w - cx - n));
    return 'M0 ' + r + 'A' + l + ' ' + r + ' 0 0 1 ' + l + ' 0L' + (cx - n) + ' 0C' + (cx - 27) + ' 0 ' + (cx - 29) + ' ' + d + ' ' + cx + ' ' + d + 'C' + (cx + 29) + ' ' + d + ' ' + (cx + 27) + ' 0 ' + (cx + n) + ' 0L' + (w - q) + ' 0A' + q + ' ' + r + ' 0 0 1 ' + w + ' ' + r +
      'L' + w + ' ' + (h - r) + 'A' + r + ' ' + r + ' 0 0 1 ' + (w - r) + ' ' + h + 'L' + r + ' ' + h + 'A' + r + ' ' + r + ' 0 0 1 0 ' + (h - r) + 'Z';
  }
  function draw(x) {
    pos = x; var p = shape(x, tabs.clientWidth);
    bar.style.clipPath = 'path("' + p + '")'; line.setAttribute('d', p); ball.style.transform = 'translateX(' + x + 'px)';
  }
  function place(jump) {
    var s = side.querySelector('.gn-b.on'); if (s && s.offsetParent) glow.style.transform = 'translateY(' + s.offsetTop + 'px)';
    var b = tabs.querySelector('.gn-b.on'); if (!b || !tabs.clientWidth) return;
    var to = b.offsetLeft + b.offsetWidth / 2, from = pos, t0 = performance.now();
    cancelAnimationFrame(raf);
    if (jump || reduce || from === null || Math.abs(to - from) < 1) { draw(to); return; }
    (function step(now) { var t = Math.min(1, Math.max(0, (now - t0) / 340)), k = 1 - Math.pow(1 - t, 3); draw(from + (to - from) * k); if (t < 1) raf = requestAnimationFrame(step); })(t0);
  }
  function mark(k) {
    active = k;
    [side, tabs].forEach(function (n) {
      n.querySelectorAll('.gn-b').forEach(function (b) { var on = b.dataset.gn === k; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    });
    place();
  }
  function spy() {
    if (app.hidden || Date.now() < lockUntil) return;
    var k = 'home', edge = innerHeight * 0.38;
    ['goals', 'live', 'content'].forEach(function (id) { var el = target(id); if (el && el.offsetHeight && el.getBoundingClientRect().top < edge) k = id; });
    if (scrollY < 40) k = 'home';
    if (k !== active) mark(k);
  }
  var tick = 0;
  addEventListener('scroll', function () { if (!tick) tick = requestAnimationFrame(function () { tick = 0; spy(); }); }, { passive: true });
  addEventListener('scrollend', function () { lockUntil = 0; });

  /* ---------- follow the portal: unread count, hidden controls, language, sign-in ---------- */
  function sync() {
    var n = $('bellN'), show = !n.hidden && n.textContent;
    app.querySelectorAll('.gn-n').forEach(function (e) { e.hidden = !show; if (show && e.textContent !== n.textContent) e.textContent = n.textContent; });
    app.querySelectorAll('[data-gn="rate"]').forEach(function (b) { b.hidden = $('rateBtn').hidden; });
    var noLive = !$('liveWrap').firstElementChild;
    app.querySelectorAll('[data-gn="live"]').forEach(function (b) { b.hidden = noLive; });
    if (app.hidden) closeSheet();
    if (!side.querySelector('.gn-b.on')) mark('home'); else place(true);
  }
  var mo = new MutationObserver(sync);
  mo.observe($('bellN'), { attributes: true, childList: true });
  mo.observe($('rateBtn'), { attributes: true, attributeFilter: ['hidden'] });
  mo.observe($('liveWrap'), { childList: true });
  mo.observe(app, { attributes: true, attributeFilter: ['hidden'] });
  mo.observe(root, { attributes: true, attributeFilter: ['dir'] });
  addEventListener('resize', function () { if (innerWidth > 900) closeSheet(); place(true); });

  /* the chat window needs the full height on phones, so the tab bar steps aside while it is open */
  function watchChat() {
    var host = doc.querySelector('[data-serag-chat]'), sr = host && host.shadowRoot, p = sr && sr.querySelector('.panel'); if (!p) return false;
    var f = function () { root.classList.toggle('gn-chat', !p.hidden && getComputedStyle(p).display !== 'none'); };
    new MutationObserver(f).observe(p, { attributes: true }); f(); return true;
  }
  var tries = 0, iv = setInterval(function () { if (watchChat() || ++tries > 20) clearInterval(iv); }, 500);

  mark('home'); sync();
})();
