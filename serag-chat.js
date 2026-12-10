/*!
 * Serag Diploma Assistant | embeddable chat widget (no dependencies)
 *
 * Add ONE line before </body> on any page:
 *   <script src="serag-chat.js" defer
 *           data-endpoint="https://script.google.com/macros/s/XXXX/exec"
 *           data-source="site"></script>
 *
 * data-source   site | crash | portal
 * Portal only (reads the signed-in name from the page, no portal code changes):
 *   data-user-selector="#whoName"  data-app-selector="#app"
 * Optional: data-side="right|left" (default follows the page direction)
 * Optional: data-wa="201550888810"  data-name="Pivot"  data-name-ar="بيفوت"  (the assistant's name)
 *
 * The widget follows the page language (html[data-lang] or html[lang]) and theme
 * (it reuses the site's CSS variables), and renders inside a Shadow DOM so it
 * never clashes with page styles.
 */
(function () {
  'use strict';
  if (window.__seragChat) return;
  window.__seragChat = true;

  var script = document.currentScript || document.querySelector('script[src*="serag-chat"]');
  var ds = (script && script.dataset) || {};
  var ENDPOINT = ds.endpoint || '';
  var SOURCE = ['site', 'crash', 'portal'].indexOf(ds.source) >= 0 ? ds.source : 'site';
  var WA = (ds.wa || '201550888810').replace(/\D/g, '');
  var USER_SEL = ds.userSelector || '';
  var APP_SEL = ds.appSelector || '';
  var SIDE = ds.side === 'left' ? 'left' : (ds.side === 'right' ? 'right' : '');
  var NAME_EN = (ds.name || 'Pivot').slice(0, 24);
  var NAME_AR = (ds.nameAr || 'بيفوت').slice(0, 24);

  if (!/^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)[:\/])/.test(ENDPOINT) || /__CHAT_API_URL__/.test(ENDPOINT)) {
    if (window.console) console.warn('[serag-chat] data-endpoint is not set; widget not shown.');
    return;
  }

  var root = document.documentElement;
  var MAX_USER_MSGS = 40;
  var STORE_KEY = 'serag-chat-v1';

  /* ---------------- strings ---------------- */
  var T = {
    ar: {
      title: NAME_AR + ' | مساعد الدبلومة', nm: NAME_AR, sub: 'اسأل عن محتوى الدبلومة', reset: 'محادثة جديدة', ideas: 'أسئلة مقترحة', ideasTitle: 'اختر سؤالًا', open: 'تحدث مع ' + NAME_AR, close: 'إغلاق',
      ph: 'اكتب سؤالك هنا...', send: 'إرسال',
      peek: function (n) { return n ? 'أهلًا ' + n + '! أنا ' + NAME_AR + ' 👋 صاحبك في عالم الداتا. محتاج إيد في محاضرة أو مفهوم؟ اسألني!' : 'أهلًا! أنا ' + NAME_AR + ' 👋 مساعدك الذكي في دبلومة تحليل البيانات وذكاء الأعمال. اسألني عن المنهج والشهادة، أو أي سؤال في Excel و Power BI.'; },
      hi: function (n) { return 'مرحبًا' + (n ? '، ' + n : '') + '. أنا ' + NAME_AR + '، المساعد الذكي لدبلومة تحليل البيانات وذكاء الأعمال. اسألني عن المنهج أو الفصول أو طريقة التعلم أو أي موضوع في Excel و Power BI و DAX. الأسئلة المتعلقة بالأسعار أو الإعدادات التقنية سأحوّلها مباشرة إلى الأستاذ محمود.'; },
      chipsSite: ['ماذا سأتعلم في الدبلومة؟', 'هل أحتاج خبرة سابقة؟', 'كيف يعمل التعلم المدمج؟', 'هل توجد شهادة؟'],
      chipsPortal: ['ما الفرق بين Measure و Calculated Column؟', 'متى أستخدم Power Query بدل DAX؟', 'كيف أستفيد من الجلسات المباشرة؟'],
      note: 'مساعد آلي وقد يخطئ. لا تشارك كلمات المرور أو بيانات حساسة. للأمور المهمة تواصل مع المدرب مباشرة.',
      esc: 'تم إبلاغ الأستاذ محمود وسيتواصل معك.', wa: 'تواصل عبر واتساب',
      leave: 'اترك بيانات التواصل ليصلك الرد', name: 'الاسم', contact: 'واتساب أو بريد إلكتروني', submit: 'إرسال البيانات',
      thanks: 'تم حفظ بياناتك. شكرًا لك.', badContact: 'يرجى كتابة رقم واتساب أو بريد إلكتروني صحيح.',
      net: 'تعذّر الاتصال بالخادم. تحقق من الإنترنت أو تواصل معنا عبر واتساب.',
      rate: 'أرسلت عددًا كبيرًا من الرسائل. حاول بعد قليل أو تواصل عبر واتساب.',
      busy: 'المساعد مشغول الآن. تواصل معنا عبر واتساب وسنرد عليك.',
      limit: 'وصلت إلى الحد الأقصى لهذه الجلسة. تواصل معنا عبر واتساب لمتابعة الحوار.',
      waText: function (q) { return 'مرحبًا أستاذ محمود، لدي سؤال: ' + q; }, waGeneric: 'مرحبًا أستاذ محمود، لدي سؤال بخصوص الدبلومة.'
    },
    en: {
      title: NAME_EN + ' | Diploma Assistant', nm: NAME_EN, sub: 'Ask about the course content', reset: 'New chat', ideas: 'Suggested questions', ideasTitle: 'Pick a question', open: 'Chat with ' + NAME_EN, close: 'Close',
      ph: 'Type your question...', send: 'Send',
      peek: function (n) { return n ? 'Hi ' + n + '! I am ' + NAME_EN + ' 👋 your data sidekick. Stuck on a lecture or a concept? Ask me!' : 'Hi! I am ' + NAME_EN + ' 👋 your data sidekick for the AI-Powered Data Analytics & BI Diploma. Ask me about the syllabus, the certificate, or any Excel and Power BI question.'; },
      hi: function (n) { return 'Hello' + (n ? ', ' + n : '') + '. I am ' + NAME_EN + ', the AI assistant for the AI-Powered Data Analytics & BI Diploma. Ask me about the syllabus, chapters, how learning works, or any Excel, Power BI or DAX topic. Questions about pricing or technical setup go straight to Mahmoud.'; },
      chipsSite: ['What will I learn in the diploma?', 'Do I need prior experience?', 'How does blended learning work?', 'Is there a certificate?'],
      chipsPortal: ['Measure vs Calculated Column?', 'When to use Power Query instead of DAX?', 'How do I make the most of live sessions?'],
      note: 'Automated assistant, it can make mistakes. Do not share passwords or sensitive data. For important matters contact the trainer directly.',
      esc: 'Mahmoud has been notified and will follow up with you.', wa: 'Contact on WhatsApp',
      leave: 'Leave your contact details so he can reply', name: 'Name', contact: 'WhatsApp or email', submit: 'Send details',
      thanks: 'Your details were saved. Thank you.', badContact: 'Please enter a valid WhatsApp number or email.',
      net: 'Could not reach the server. Check your connection or contact us on WhatsApp.',
      rate: 'You have sent many messages. Try again shortly or contact us on WhatsApp.',
      busy: 'The assistant is busy right now. Contact us on WhatsApp and we will reply.',
      limit: 'You reached the limit for this session. Contact us on WhatsApp to continue.',
      waText: function (q) { return 'Hello Mahmoud, I have a question: ' + q; }, waGeneric: 'Hello Mahmoud, I have a question about the diploma.'
    }
  };
  var curLang = '';
  function detectLang() {
    var l = root.dataset.lang || '';
    if (!l) {
      try { l = document.querySelector('div[lang="en"]') ? 'en' : (document.querySelector('div[lang="ar"]') ? 'ar' : ''); } catch (e) { l = ''; }
    }
    if (!l) l = root.lang || 'ar';
    return l.toLowerCase().indexOf('en') === 0 ? 'en' : 'ar';
  }
  function lang() { return curLang || (curLang = detectLang()); }
  function langChanged() { var n = detectLang(); if (n === curLang) return false; curLang = n; return true; }
  function t(k) { return T[lang()][k]; }

  /* ---------------- state ---------------- */
  var state = { sid: '', msgs: [], open: false, busy: false };
  try {
    var saved = JSON.parse(sessionStorage.getItem(STORE_KEY) || 'null');
    if (saved && saved.sid) { state.sid = saved.sid; state.msgs = (saved.msgs || []).slice(-60); }
  } catch (e) { /* storage unavailable */ }
  if (!state.sid) state.sid = 's' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  function persist() {
    try { sessionStorage.setItem(STORE_KEY, JSON.stringify({ sid: state.sid, msgs: state.msgs.slice(-60) })); } catch (e) { /* ignore */ }
  }

  function currentUser() {
    if (!USER_SEL) return null;
    var app = APP_SEL && document.querySelector(APP_SEL);
    if (app && app.hidden) return null;
    var el = document.querySelector(USER_SEL);
    var n = el && el.textContent && el.textContent.trim();
    return n ? { name: n.slice(0, 60) } : null;
  }
  function currentSource() { return SOURCE === 'portal' ? (currentUser() ? 'portal' : 'portal-login') : SOURCE; }

  /* ---------------- DOM ---------------- */
  var host = document.createElement('div');
  host.setAttribute('data-serag-chat', '');
  var sh = host.attachShadow({ mode: 'open' });
  if (SIDE) host.classList.add(SIDE === 'right' ? 'sr' : 'sl');

  var CSS = '\
:host{position:fixed;z-index:2147483000;inset-inline-end:20px;bottom:calc(20px + env(safe-area-inset-bottom,0px));display:block;font-family:var(--fs-body,"Cairo","Segoe UI",Tahoma,system-ui,sans-serif);font-size:14.5px;line-height:1.6;color:var(--ink,#F2F6FF);cursor:auto}\
:host([data-own]){--solid:#12244C;--ink:#F2F6FF;--ink-2:#D5DEF5;--ink-3:#A9B8D9;--surface:rgba(255,255,255,.07);--surface-2:rgba(255,255,255,.11);--line:rgba(255,255,255,.13);--line-2:rgba(255,255,255,.24);--teal:#00C9A7;--teal-2:#00E5C3;--gold:#FFB800;--grad-btn:linear-gradient(135deg,#00C9A7,#0057FF);--shadow:0 24px 60px rgba(0,0,0,.45)}\
:host(.sr){inset-inline-end:auto;right:20px;left:auto}\
:host(.sl){inset-inline-end:auto;left:20px;right:auto}\
*,*::before,*::after{box-sizing:border-box}\
button,textarea,input{font:inherit;color:inherit}\
button{cursor:pointer}\
[hidden]{display:none!important}\
.wrap{position:relative;width:64px;height:64px}\
.fab{position:relative;display:block;width:64px;height:64px;padding:0;border:0;border-radius:50%;background:transparent;filter:drop-shadow(0 10px 16px rgba(0,87,255,.38));transition:transform .25s cubic-bezier(.3,1.5,.5,1)}\
.fab:hover{transform:translateY(-3px) scale(1.08)}\
.fab:active{transform:scale(.95)}\
.bot{display:block;width:100%;height:100%;overflow:visible;animation:flt 3.4s ease-in-out infinite}\
@keyframes flt{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}\
.eyes{transition:transform .14s ease-out}\
.eye{transform-box:fill-box;transform-origin:center;animation:blink 5.2s infinite}\
@keyframes blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.08)}}\
.mouth{transform-box:fill-box;transform-origin:center;transition:transform .2s}\
.fab:hover .mouth,.wrap.hi .mouth{transform:scale(1.45,1.6)}\
.ant{transform-box:fill-box;transform-origin:center;animation:pls 2s ease-in-out infinite}\
@keyframes pls{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.4);opacity:.65}}\
.hand{opacity:0;transform-box:fill-box;transform-origin:20% 90%;transition:opacity .2s}\
.fab:hover .hand,.wrap.hi .hand{opacity:1;animation:wave .7s ease-in-out infinite}\
@keyframes wave{0%,100%{transform:rotate(-14deg)}50%{transform:rotate(24deg)}}\
.wrap.think .eyes{animation:scan .9s ease-in-out infinite}\
@keyframes scan{0%,100%{transform:translateX(-2.4px)}50%{transform:translateX(2.4px)}}\
.badge{position:absolute;top:-3px;inset-inline-end:-3px;min-width:21px;height:21px;padding:0 5px;border-radius:11px;background:#FF8A3D;color:#fff;font-size:11.5px;font-weight:800;line-height:1;display:grid;place-items:center;border:2px solid var(--solid,#12244C);animation:pop .3s ease-out;pointer-events:none}\
.hello{position:absolute;bottom:80px;inset-inline-end:0;width:max-content;max-width:min(260px,calc(100vw - 36px));padding:12px 14px;padding-inline-end:36px;border-radius:16px 16px 4px 16px;background:var(--solid,#12244C);border:1px solid var(--line-2,rgba(255,255,255,.18));box-shadow:var(--shadow,0 18px 40px rgba(0,0,0,.35));font-size:13.5px;line-height:1.55;text-align:start;cursor:pointer;animation:pop .25s ease-out}\
.wrap[dir="rtl"] .hello{border-radius:16px 16px 16px 4px}\
.hello b{display:block;margin-bottom:2px;font-size:12.5px;font-weight:800;color:var(--teal-2,#00E5C3)}\
.hx{position:absolute;top:6px;inset-inline-end:6px;width:24px;height:24px;border:0;border-radius:50%;background:none;color:var(--ink-3,#8C9CC0);display:grid;place-items:center}\
.hx:hover{background:var(--surface-2,rgba(255,255,255,.08))}\
.hx .ic{width:14px;height:14px}\
.fab:focus-visible,.x:focus-visible,.sg:focus-visible,.chip:focus-visible,.go:focus-visible,.wab:focus-visible,.sub:focus-visible,.hx:focus-visible{outline:2px solid var(--teal-2,#00E5C3);outline-offset:3px}\
.ic{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}\
.panel{position:absolute;bottom:80px;inset-inline-end:0;width:min(380px,calc(100vw - 24px));height:min(580px,calc(100dvh - 112px));display:flex;flex-direction:column;overflow:hidden;background:var(--solid,#12244C);border:1px solid var(--line-2,rgba(255,255,255,.18));border-radius:20px;box-shadow:var(--shadow,0 24px 60px rgba(0,0,0,.35));animation:pop .18s ease-out;transform-origin:bottom}\
@keyframes pop{from{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:none}}\
.hd{display:flex;align-items:center;gap:12px;padding:14px 16px;border-bottom:1px solid var(--line,rgba(255,255,255,.09));background:var(--surface,rgba(255,255,255,.045))}\
.av{width:38px;height:38px;border-radius:12px;background:var(--grad-btn,linear-gradient(135deg,#00C9A7,#0057FF));color:#fff;display:grid;place-items:center;flex:0 0 auto}\
.av .ic{width:20px;height:20px}\
.tt{flex:1;min-width:0}\
.tt b{display:block;font-size:15.5px;font-weight:800;line-height:1.3}\
.tt span{display:block;font-size:12px;color:var(--ink-3,#8C9CC0)}\
.x{width:34px;height:34px;border:0;background:none;border-radius:10px;color:var(--ink-3,#8C9CC0);display:grid;place-items:center}\
.x:hover{background:var(--surface-2,rgba(255,255,255,.08))}\
.x .ic,.sg .ic{width:18px;height:18px}\
.sg{width:42px;height:42px;border:1px solid var(--line-2,rgba(255,255,255,.18));border-radius:50%;flex:0 0 auto;background:none;color:var(--gold,#FFB800);display:grid;place-items:center;cursor:pointer}\
.sg:hover,.sg[aria-expanded="true"]{background:var(--surface-2,rgba(255,255,255,.11))}\
.tray{padding:10px 12px;border-top:1px solid var(--line,rgba(255,255,255,.09));background:var(--surface,rgba(255,255,255,.045));max-height:38%;overflow:auto}\
.tray[hidden]{display:none}\
.trh{font-size:12px;font-weight:700;color:var(--ink-3,#A9B8D9);margin-bottom:8px}\
.x .ic{width:18px;height:18px}\
.log{position:relative;flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px;}\
.m{max-width:88%;padding:10px 14px;border-radius:16px;word-wrap:break-word;overflow-wrap:anywhere;white-space:normal}\
.m p{margin:0}.m p+p,.m p+ul,.m ul+p{margin-top:6px}\
.m ul{margin:0;padding-inline-start:20px}\
.b{align-self:flex-start;background:var(--surface-2,rgba(255,255,255,.08));border:1px solid var(--line,rgba(255,255,255,.09));border-end-start-radius:4px}\
.u{align-self:flex-end;background:var(--grad-btn,linear-gradient(135deg,#00C9A7,#0057FF));color:#fff;border-end-end-radius:4px}\
.chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:2px}\
.chip{border:1px solid var(--line-2,rgba(255,255,255,.18));background:var(--chip-teal,rgba(0,201,167,.16));border-radius:999px;padding:6px 12px;font-size:13px;font-weight:600;text-align:start}\
.chip:hover{border-color:var(--teal,#00C9A7)}\
.card{align-self:stretch;border:1px solid var(--line-2,rgba(255,255,255,.18));border-inline-start:3px solid var(--gold,#FFB800);background:var(--surface,rgba(255,255,255,.045));border-radius:14px;padding:12px 14px;display:flex;flex-direction:column;gap:10px;font-size:13.5px}\
.card p{margin:0;font-weight:700}\
.wab{display:inline-flex;align-items:center;gap:8px;align-self:flex-start;height:36px;padding:0 14px;border-radius:999px;background:#25D366;color:#06301A;font-weight:800;font-size:13px;text-decoration:none}\
.wab .ic{width:16px;height:16px}\
.cf{display:flex;flex-direction:column;gap:8px}\
.cf label{font-size:12.5px;color:var(--ink-2,rgba(228,236,255,.76));font-weight:700}\
.cf input{height:38px;border-radius:10px;border:1px solid var(--line-2,rgba(255,255,255,.18));background:var(--solid,#12244C);padding:0 12px;cursor:text;width:100%}\
.cf input:focus{outline:none;border-color:var(--teal,#00C9A7);box-shadow:0 0 0 3px rgba(0,201,167,.18)}\
.sub{align-self:flex-start;height:36px;padding:0 16px;border:0;border-radius:999px;background:var(--grad-btn,linear-gradient(135deg,#00C9A7,#0057FF));color:#fff;font-weight:800;font-size:13px}\
.sub[disabled]{opacity:.6;cursor:progress}\
.err{color:var(--bad,#FF7A7A);font-size:12.5px;font-weight:600}\
.ok{color:var(--ok,#00E5C3);font-weight:700}\
.dots{align-self:flex-start;display:flex;gap:5px;padding:12px 14px;border-radius:16px;background:var(--surface-2,rgba(255,255,255,.08));border:1px solid var(--line,rgba(255,255,255,.09))}\
.dots i{width:7px;height:7px;border-radius:50%;background:var(--ink-3,#8C9CC0);animation:bl 1.1s infinite ease-in-out}\
.dots i:nth-child(2){animation-delay:.15s}.dots i:nth-child(3){animation-delay:.3s}\
@keyframes bl{0%,80%,100%{opacity:.25;transform:translateY(0)}40%{opacity:1;transform:translateY(-3px)}}\
.in{display:flex;align-items:flex-end;gap:8px;padding:10px 12px;border-top:1px solid var(--line,rgba(255,255,255,.09))}\
.in textarea{flex:1;resize:none;max-height:96px;min-height:42px;border-radius:14px;border:1px solid var(--line-2,rgba(255,255,255,.18));background:var(--surface,rgba(255,255,255,.045));padding:9px 12px;line-height:1.5;cursor:text}\
.in textarea:focus{outline:none;border-color:var(--teal,#00C9A7);box-shadow:0 0 0 3px rgba(0,201,167,.18)}\
.go{width:42px;height:42px;border:0;border-radius:50%;flex:0 0 auto;background:var(--grad-btn,linear-gradient(135deg,#00C9A7,#0057FF));color:#fff;display:grid;place-items:center}\
.go[disabled]{opacity:.5;cursor:not-allowed}\
.go .ic{width:19px;height:19px}\
.wrap[dir="rtl"] .go .ic{transform:scaleX(-1)}\
.ft{padding:0 14px 10px;font-size:11.5px;color:var(--ink-3,#8C9CC0);text-align:center}\
.wrap.s-r .panel,.wrap.s-r .hello{inset-inline-end:auto;right:0;left:auto}\
.wrap.s-l .panel,.wrap.s-l .hello{inset-inline-end:auto;left:0;right:auto}\
.wrap.s-r .badge{inset-inline-end:auto;right:-3px;left:auto}\
.wrap.s-l .badge{inset-inline-end:auto;left:-3px;right:auto}\
.wrap.s-r .hello{border-radius:16px 16px 4px 16px}\
.wrap.s-l .hello{border-radius:16px 16px 16px 4px}\
@media (max-width:520px){\
  :host{inset-inline-end:14px}\
  :host(.sr){right:14px}:host(.sl){left:14px}\
  .panel{position:fixed;inset:auto 0 0 0;width:auto;height:min(84dvh,640px);border-radius:20px 20px 0 0;border-bottom:0}\
}\
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}\
@media print{:host{display:none}}';

  var ICON = {
    chat: '<path d="M4 19.5 5.3 15A8 8 0 1 1 9 18.7z"/><path d="M9 10.5h6M9 13.5h4"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    reset: '<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v4.5h4.5"/>',
    idea: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.2 1.1 2.2h5c0-1 .4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',
    send: '<path d="M5 12h14M13 6l6 6-6 6"/>'
  };
  function svg(k) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + ICON[k] + '</svg>'; }
  function waSvg() { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19.5 5.3 15A8 8 0 1 1 9 18.7z"/><path d="M9 10.5h6M9 13.5h4"/></svg>'; }

  var ROBOT = '<svg class="bot" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="sg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#00C9A7"/><stop offset="1" stop-color="#0057FF"/></linearGradient></defs>' +
    '<circle cx="32" cy="32" r="31" fill="url(#sg)"/><circle cx="32" cy="32" r="29.6" fill="none" stroke="rgba(255,255,255,.38)" stroke-width="1.4"/>' +
    '<line x1="32" y1="17" x2="32" y2="8.5" stroke="#EAF2FF" stroke-width="2.4" stroke-linecap="round"/><circle class="ant" cx="32" cy="6.2" r="3.6" fill="#FFB800"/>' +
    '<rect x="9" y="29" width="5" height="10" rx="2.5" fill="#CFE0FF"/><rect x="50" y="29" width="5" height="10" rx="2.5" fill="#CFE0FF"/>' +
    '<rect x="13" y="17" width="38" height="31" rx="13" fill="#F4F8FF"/><rect x="17.5" y="22" width="29" height="21" rx="9" fill="#0B1B3F"/>' +
    '<g class="eyes" id="eyes"><ellipse class="eye" cx="26" cy="31" rx="3.1" ry="4" fill="#00E5C3"/><ellipse class="eye" cx="38" cy="31" rx="3.1" ry="4" fill="#00E5C3"/>' +
    '<path class="mouth" d="M28.5 37.6q3.5 2.6 7 0" fill="none" stroke="#00E5C3" stroke-width="1.8" stroke-linecap="round"/></g>' +
    '<g class="hand"><line x1="47" y1="53" x2="53" y2="46" stroke="#F4F8FF" stroke-width="4.2" stroke-linecap="round"/><circle cx="55.5" cy="43.5" r="5.4" fill="#F4F8FF" stroke="#0B1B3F" stroke-width="1.1"/><circle cx="51.2" cy="40.8" r="2.3" fill="#F4F8FF" stroke="#0B1B3F" stroke-width="1"/></g></svg>';

  sh.innerHTML = '<style>' + CSS + '</style>' +
    '<div class="wrap' + (SIDE ? (SIDE === 'right' ? ' s-r' : ' s-l') : '') + '" id="wrap">' +
    '<section class="panel" id="panel" role="dialog" aria-modal="false" hidden>' +
    '<header class="hd"><span class="av">' + svg('spark') + '</span><div class="tt"><b id="ttl"></b><span id="sub"></span></div>' +
    '<button class="x" id="reset" type="button">' + svg('reset') + '</button><button class="x" id="close" type="button">' + svg('x') + '</button></header>' +
    '<div class="log" id="log" role="log" aria-live="polite"></div>' +
    '<div class="tray" id="tray" hidden><div class="trh" id="trh"></div><div class="chips" id="trc"></div></div>' +
    '<form class="in" id="form" autocomplete="off"><button class="sg" id="ideas" type="button">' + svg('idea') + '</button><textarea id="box" rows="1" maxlength="1000"></textarea>' +
    '<button class="go" id="sendBtn" type="submit">' + svg('send') + '</button></form>' +
    '<div class="ft" id="note"></div></section>' +
    '<button class="fab" id="fab" type="button" aria-expanded="false">' + ROBOT + '</button></div>';

  function $(id) { return sh.getElementById(id); }
  var els = { wrap: $('wrap'), panel: $('panel'), fab: $('fab'), close: $('close'), reset: $('reset'), ideas: $('ideas'), tray: $('tray'), trh: $('trh'), trc: $('trc'), log: $('log'), form: $('form'), box: $('box'), send: $('sendBtn'), ttl: $('ttl'), sub: $('sub'), note: $('note') };

  /* ---------------- rendering ---------------- */
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }

  /* safe mini-markdown: **bold**, "- " bullets, paragraphs. Never uses innerHTML for model text. */
  function inline(parent, text) {
    var parts = String(text).split(/(\*\*[^*]+\*\*)/g);
    parts.forEach(function (p) {
      if (!p) return;
      if (/^\*\*[^*]+\*\*$/.test(p)) parent.appendChild(el('strong', null, p.slice(2, -2)));
      else parent.appendChild(document.createTextNode(p));
    });
  }
  function rich(target, text) {
    var lines = String(text).replace(/\r/g, '').split('\n');
    var ul = null;
    lines.forEach(function (ln) {
      var m = /^\s*[-•*]\s+(.*)$/.exec(ln);
      if (m) {
        if (!ul) { ul = el('ul'); target.appendChild(ul); }
        var li = el('li'); inline(li, m[1]); ul.appendChild(li);
      } else if (ln.trim()) {
        ul = null; var p = el('p'); inline(p, ln.trim()); target.appendChild(p);
      } else { ul = null; }
    });
  }

  function scrollDown() { els.log.scrollTop = els.log.scrollHeight; }

  function waLink(q) {
    var txt = q ? t('waText')(q.slice(0, 280)) : t('waGeneric');
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(txt);
  }

  function renderMsg(m) {
    if (m.r === 'u') { var u = el('div', 'm u'); rich(u, m.t); els.log.appendChild(u); return; }
    var b = el('div', 'm b'); rich(b, m.t); els.log.appendChild(b);
    if (m.esc) renderEsc(m);
    else if (m.wa) {
      var a = el('a', 'wab'); a.href = waLink(m.q); a.target = '_blank'; a.rel = 'noopener';
      a.innerHTML = waSvg(); a.appendChild(el('span', null, t('wa'))); els.log.appendChild(a);
    }
  }

  function renderEsc(m) {
    var c = el('div', 'card');
    c.appendChild(el('p', null, t('esc')));
    var a = el('a', 'wab'); a.href = waLink(m.esc.q); a.target = '_blank'; a.rel = 'noopener';
    a.innerHTML = waSvg(); a.appendChild(el('span', null, t('wa')));
    c.appendChild(a);
    if (m.esc.needContact && !m.esc.sent) c.appendChild(contactForm(m));
    else if (m.esc.sent) c.appendChild(el('span', 'ok', t('thanks')));
    els.log.appendChild(c);
  }

  function contactForm(m) {
    var f = el('form', 'cf'); f.setAttribute('novalidate', '');
    f.appendChild(el('label', null, t('leave')));
    var n = el('input'); n.type = 'text'; n.maxLength = 60; n.placeholder = t('name'); n.autocomplete = 'name'; n.setAttribute('aria-label', t('name'));
    var c = el('input'); c.type = 'text'; c.maxLength = 80; c.placeholder = t('contact'); c.autocomplete = 'off'; c.dir = 'ltr'; c.setAttribute('aria-label', t('contact'));
    var err = el('span', 'err'); err.hidden = true;
    var s = el('button', 'sub', t('submit')); s.type = 'submit';
    f.appendChild(n); f.appendChild(c); f.appendChild(err); f.appendChild(s);
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var cv = c.value.trim();
      if (cv.length < 5) { err.textContent = t('badContact'); err.hidden = false; return; }
      err.hidden = true; s.disabled = true;
      post({ action: 'contact', sessionId: state.sid, escalationId: m.esc.id, name: n.value.trim(), contact: cv }).then(function (r) {
        if (r && r.ok) { m.esc.sent = true; persist(); var ok = el('span', 'ok', t('thanks')); f.replaceWith(ok); }
        else { s.disabled = false; err.textContent = (r && r.code === 'bad_contact') ? t('badContact') : t('net'); err.hidden = false; }
      });
    });
    return f;
  }

  function renderAll() {
    els.log.textContent = '';
    var u = currentUser();
    var w = el('div', 'm b'); w.appendChild(el('p', null, t('hi')(u ? u.name.split(' ')[0] : '')));
    els.log.appendChild(w);
    state.msgs.forEach(renderMsg);
    if (!state.msgs.length) {
      var chips = el('div', 'chips');
      fillChips(chips);
      els.log.appendChild(chips);
    }
    buildTray();
    scrollDown();
  }
  function fillChips(box, afterClick) {
    var u = currentUser();
    (u ? t('chipsPortal') : t('chipsSite')).forEach(function (q) {
      var b = el('button', 'chip', q); b.type = 'button';
      b.addEventListener('click', function () { if (afterClick) afterClick(); submit(q); });
      box.appendChild(b);
    });
  }
  function closeTray() { els.tray.hidden = true; els.ideas.setAttribute('aria-expanded', 'false'); }
  function buildTray() {
    els.trc.textContent = ''; els.trh.textContent = t('ideasTitle');
    fillChips(els.trc, closeTray);
    els.ideas.setAttribute('aria-label', t('ideas')); els.ideas.title = t('ideas');
    els.reset.setAttribute('aria-label', t('reset')); els.reset.title = t('reset');
  }
  els.ideas.addEventListener('click', function () {
    var show = els.tray.hidden; els.tray.hidden = !show; els.ideas.setAttribute('aria-expanded', show ? 'true' : 'false');
  });
  /* start over: new session id, clear the track, ignore any reply still in flight */
  var gen = 0;
  function resetChat() {
    gen++; state.busy = false; els.send.disabled = false; typing(false); els.wrap.classList.remove('think');
    state.msgs = []; state.sid = 's' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    persist(); closeTray(); els.box.value = ''; autosize(); renderAll(); els.box.focus();
  }
  els.reset.addEventListener('click', resetChat);

  function applyLang() {
    var rtl = lang() === 'ar';
    els.wrap.dir = rtl ? 'rtl' : 'ltr';
    els.panel.setAttribute('aria-label', t('title'));
    els.ttl.textContent = t('title'); els.sub.textContent = t('sub');
    els.box.placeholder = t('ph'); els.box.setAttribute('aria-label', t('ph'));
    els.send.setAttribute('aria-label', t('send')); els.close.setAttribute('aria-label', t('close'));
    els.fab.setAttribute('aria-label', t('open')); els.fab.title = t('open');
    els.note.textContent = t('note');
    renderAll();
  }

  /* ---------------- network ---------------- */
  function post(body) {
    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 35000);
    return fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.json(); })
      .catch(function () { return { ok: false, code: 'network' }; })
      .then(function (r) { clearTimeout(timer); return r; });
  }

  function typing(on) {
    var d = sh.getElementById('typing');
    if (on && !d) { d = el('div', 'dots'); d.id = 'typing'; d.innerHTML = '<i></i><i></i><i></i>'; els.log.appendChild(d); scrollDown(); }
    if (!on && d) d.remove();
  }

  function addBot(text, esc, waOnly, q) {
    var m = { r: 'b', t: text, esc: esc || null, wa: !!waOnly, q: q || '' };
    var prev = els.log.lastElementChild;
    state.msgs.push(m); persist(); renderMsg(m);
    var first = prev ? prev.nextElementSibling : els.log.firstElementChild;
    /* long reply: show its beginning; short reply: stick to the bottom */
    if (first && els.log.scrollHeight - first.offsetTop > els.log.clientHeight - 16) els.log.scrollTop = Math.max(first.offsetTop - 12, 0);
    else scrollDown();
  }

  function submit(text) {
    text = String(text || '').trim().slice(0, 1000);
    if (!text || state.busy) return;
    var userCount = state.msgs.filter(function (m) { return m.r === 'u'; }).length;
    if (userCount >= MAX_USER_MSGS) { addBot(t('limit')); return; }

    closeTray();
    var chips = els.log.querySelector('.chips'); if (chips) chips.remove();
    var um = { r: 'u', t: text }; state.msgs.push(um); persist(); renderMsg(um);
    els.box.value = ''; autosize();
    state.busy = true; els.send.disabled = true; typing(true); els.wrap.classList.add('think');

    var myGen = gen;
    var history = state.msgs.slice(-10).map(function (m) { return { role: m.r === 'u' ? 'user' : 'assistant', text: m.t }; });
    var u = currentUser();
    post({ action: 'chat', sessionId: state.sid, source: currentSource(), lang: lang(), user: u ? { name: u.name } : null, messages: history })
      .then(function (r) {
        if (myGen !== gen) return;
        typing(false); state.busy = false; els.send.disabled = false; els.wrap.classList.remove('think');
        if (r && r.ok) {
          addBot(r.reply, r.escalated ? { id: r.escalationId, needContact: !!r.needContact, q: text, sent: false } : null);
        } else {
          var code = r && r.code;
          var msg = code === 'rate_limited' ? t('rate') : (code === 'busy' ? t('busy') : t('net'));
          addBot(msg, null, true, text);
        }
        els.box.focus();
      });
  }


  /* ---------------- mascot: greeting, badge, eyes ---------------- */
  var SEEN = 'serag-chat-seen', GREET = 'serag-chat-greet', helloEl = null, badgeEl = null, helloTimer = 0;
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { /* ignore */ } return null; }
  function firstName() { var u = currentUser(); return u && u.name ? u.name.split(/\s+/)[0] : ''; }
  function hideHello() { clearTimeout(helloTimer); if (helloEl) { helloEl.remove(); helloEl = null; } els.wrap.classList.remove('hi'); }
  function showHello() {
    if (state.open || helloEl || ss(GREET)) return;
    ss(GREET, '1');
    helloEl = el('div', 'hello');
    helloEl.appendChild(el('b', null, t('nm')));
    helloEl.appendChild(el('span', null, t('peek')(firstName())));
    var x = el('button', 'hx'); x.type = 'button'; x.innerHTML = svg('x'); x.setAttribute('aria-label', t('close'));
    x.addEventListener('click', function (e) { e.stopPropagation(); hideHello(); });
    helloEl.appendChild(x);
    helloEl.addEventListener('click', function () { setOpen(true); });
    els.wrap.insertBefore(helloEl, els.fab);
    els.wrap.classList.add('hi');
    setTimeout(function () { els.wrap.classList.remove('hi'); }, 2600);
    helloTimer = setTimeout(hideHello, 11000);
  }
  function showBadge() {
    if (ss(SEEN) || badgeEl) return;
    badgeEl = el('span', 'badge', '1'); els.wrap.appendChild(badgeEl);
  }
  function clearBadge() { ss(SEEN, '1'); if (badgeEl) { badgeEl.remove(); badgeEl = null; } }
  var eyesEl = sh.getElementById('eyes'), eyeRaf = 0;
  if (window.matchMedia && window.matchMedia('(pointer:fine)').matches && !window.matchMedia('(prefers-reduced-motion:reduce)').matches) {
    document.addEventListener('pointermove', function (e) {
      if (eyeRaf) return;
      var px = e.clientX, py = e.clientY;
      eyeRaf = requestAnimationFrame(function () {
        eyeRaf = 0;
        var r = els.fab.getBoundingClientRect(), dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height / 2);
        var d = Math.hypot(dx, dy) || 1, k = Math.min(d / 180, 1);
        eyesEl.style.transform = 'translate(' + (dx / d * 2.6 * k).toFixed(2) + 'px,' + (dy / d * 2 * k).toFixed(2) + 'px)';
      });
    }, { passive: true });
  }

  /* ---------------- events ---------------- */
  function autosize() { els.box.style.height = 'auto'; els.box.style.height = Math.min(els.box.scrollHeight, 96) + 'px'; }
  function setOpen(v) {
    state.open = v; els.panel.hidden = !v; els.fab.setAttribute('aria-expanded', String(v));
    if (v) { hideHello(); clearBadge(); }
    els.fab.hidden = v && window.matchMedia('(max-width:520px)').matches;
    if (v) { scrollDown(); setTimeout(function () { els.box.focus(); }, 30); } else { els.fab.focus(); }
  }
  els.fab.addEventListener('click', function () { setOpen(true); });
  els.close.addEventListener('click', function () { setOpen(false); });
  sh.addEventListener('keydown', function (e) { if (e.key === 'Escape' && state.open) { e.stopPropagation(); setOpen(false); } });
  els.form.addEventListener('submit', function (e) { e.preventDefault(); submit(els.box.value); });
  els.box.addEventListener('input', autosize);
  els.box.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); submit(els.box.value); }
  });

  /* follow page language and portal sign-in state */
  new MutationObserver(function () { if (langChanged()) applyLang(); }).observe(root, { attributes: true, attributeFilter: ['data-lang', 'lang'] });
  if (APP_SEL) {
    var appEl = document.querySelector(APP_SEL);
    if (appEl) new MutationObserver(function () { if (!state.msgs.length) renderAll(); }).observe(appEl, { attributes: true, attributeFilter: ['hidden'] });
  }

  function needsOwnTheme() {
    try { var cs = getComputedStyle(root); return !(cs.getPropertyValue('--solid').trim() && cs.getPropertyValue('--ink').trim() && cs.getPropertyValue('--line-2').trim()); } catch (e) { return true; }
  }
  function mount() {
    document.body.appendChild(host);
    if (needsOwnTheme()) host.setAttribute('data-own', '');
    var raf = 0;
    new MutationObserver(function () {
      if (raf) return;
      raf = requestAnimationFrame(function () { raf = 0; if (langChanged()) applyLang(); });
    }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['lang', 'data-lang'] });
    applyLang(); showBadge(); setTimeout(showHello, 3500);
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
