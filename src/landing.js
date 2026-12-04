import { CATEGORIES, orderLink, socialLink, faqItems } from './data.js';
import { esc, themeVars, renderGift } from './render.js';
import { loadSettings, loadTemplates, sb } from './supabase.js';
import { DEFAULT_SETTINGS, DEFAULT_TEMPLATES } from './data.js';

const ICON = {
  instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 4c.4 2.3 1.9 3.8 4.5 4"/></svg>',
  whatsapp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1.3-4.2A8 8 0 1 1 8.4 18.8L4 20z"/><path d="M9 9c0 3 3 6 6 6l1-1.5-2-1-1 .8c-1-.5-2-1.5-2.5-2.5l.8-1-1-2L9 9z"/></svg>',
};

const FEATURES = [
  ['⏱️', 'عداد من أول يوم', 'بيعد الأيام والساعات والثواني من يوم ما عرفتوا بعض.'],
  ['🗓️', 'تواريخكم المميزة', 'أول لقاء، أول خروجة، وكل لحظة تحبوا تفتكروها.'],
  ['📸', 'صور ملهاش عدد', 'كل صوركم في مكان واحد بشكل Polaroid.'],
  ['🎵', 'أغنيتكم', 'بتشتغل أول ما تفتحوا الهدية.'],
  ['🔒', 'باسورد ليكم بس', 'محدش يفتحها غيركم.'],
];
const STEPS = ['اختار ديزاين', 'ابعتلنا صوركم وحكايتكم', 'استلم الرابط جاهز'];

// معاينة حقيقية للقالب: الغلاف + أول قسم صور/عداد
const mini = (t) => {
  const secs = (t.sections || []).filter((x) => x.type === 'hero' || x.type === 'photos' || x.type === 'details').slice(0, 2);
  return `<div class="mini" style="${themeVars(t.theme)};background:linear-gradient(180deg,var(--bg),var(--bg2))">${renderGift({ theme: t.theme, sections: secs }, t.sample || {}, { mini: true })}</div>`;
};

function card(t, s) {
  const cat = CATEGORIES.find((c) => c.key === t.category);
  const order = orderLink(s, `أهلاً حكاية، عايز أطلب ديزاين ${t.name}`);
  return `<article class="dcard">
    <div class="dtop">${t.badge ? `<span class="dbadge">${esc(t.badge)}</span>` : ''}${mini(t)}</div>
    <div class="dbody">
      <span class="chip sm">${esc(cat ? cat.label : t.category)}</span>
      <h3>${esc(t.name)}</h3>
      <p>${esc(t.description || '')}</p>
      <div class="dbtns">
        <a class="btn pri sm" href="/demo/${encodeURIComponent(t.key)}" data-link>شوف الديمو</a>
        <a class="btn ghost sm" href="${esc(order)}" target="_blank" rel="noopener">اطلب</a>
      </div>
    </div></article>`;
}

function icons(s) {
  const list = [
    ['instagram', socialLink('instagram', s.instagram)],
    ['tiktok', socialLink('tiktok', s.tiktok)],
    ['whatsapp', orderLink({ ...s, instagram: '', tiktok: '' }, '')],
  ].filter(([, href]) => href && href !== '#');
  return list.map(([k, href]) => `<a class="ico" href="${esc(href)}" target="_blank" rel="noopener" aria-label="${k}">${ICON[k]}</a>`).join('');
}

function page(s, templates, cat) {
  const orderAny = orderLink(s, 'أهلاً حكاية، عايز أعمل موقع هدية');
  const cats = CATEGORIES.filter((c) => templates.some((t) => t.category === c.key));
  const shown = cat === 'all' ? templates : templates.filter((t) => t.category === cat);
  return `
  <header class="top"><a href="/" data-link class="logo"><img src="/brand/wordmark.png" alt="Hikaya" /></a><nav class="icons">${icons(s)}</nav></header>

  <section class="hero-l">
    <h1>هدية رقمية <span>بتفضل معاكم</span></h1>
    <p>موقع صغير فيه صوركم وأغانيكم ورسايلكم، بيوصلكم برابط.</p>
    <div class="hero-row"><img class="mascot hero-m" src="/brand/mascot/wave.svg" alt="" width="170" height="170" /><div class="hero-btns"><a class="btn wa" href="${esc(orderAny)}" target="_blank" rel="noopener">اطلب على واتساب</a><a class="btn pri" href="/designs" data-link>شوف الديزاينز</a></div></div>
    <p class="hero-price">من ${esc(s.price)} جنيه · اللينك في دقايق بعد التحويل</p>
  </section>

  <section class="promo"><p class="eyebrow">شوف بعينك</p><h2>هديتك بتبقى كده</h2>
    <div class="phone"><div class="notch"></div><div class="screen"><video id="promoV" poster="/brand/promo-v3.webp" preload="none" playsinline loop></video><button type="button" class="pplay" id="promoP" aria-label="شغّل الفيديو"><span></span></button></div></div>
  </section>

  <section class="inside">
    <p class="eyebrow">جوه الهدية</p><h2>إيه اللي هتلاقيه؟</h2>
    <div class="feats">${FEATURES.map(([i, t, d]) => `<div class="feat"><span>${i}</span><b>${t}</b><p>${d}</p></div>`).join('')}</div>
  </section>

  <section class="steps"><h2>إزاي بتتم؟</h2>
    <ol>${STEPS.map((t, i) => `<li><span class="num">${i + 1}</span>${t}</li>`).join('')}</ol>
    <p class="steps-faq">لسه عندك أسئلة؟ <a href="#faq">شوف الأسئلة الشائعة</a></p>
  </section>

  <section class="pricebox"><div class="tag">
    <small>ابتداءً من</small><div class="amount"><b>${esc(s.price)}</b> جنيه</div>
    <a class="btn yel" href="${esc(orderAny)}" target="_blank" rel="noopener">اطلبها دلوقتي</a>
    <p class="custom">ديزاين مخصوص؟ من ${esc(s.custom_price)} جنيه</p>
  </div></section>

  <section class="faq" id="faq">
    <p class="eyebrow">قبل ما تطلب</p><h2>الأسئلة الشائعة</h2>
    <p class="faq-sub">أكتر حاجات بتتسأل عن حكاية، إجاباتها هنا.</p>
    <div class="faq-list">${faqItems(s).map((it, i) => `<details class="qa">
      <summary><span class="qn">${i + 1}</span><span class="qt">${esc(it.q)}</span><span class="chev" aria-hidden="true"></span></summary>
      <div class="ans"><p>${esc(it.a)}</p></div>
    </details>`).join('')}</div>
    <p class="faq-more">لسه عندك سؤال تاني؟ <a href="${esc(orderAny)}" target="_blank" rel="noopener">كلمنا على واتساب</a></p>
  </section>

  <section class="leadform" id="order">
    <img class="mascot cta-m" src="/brand/mascot/point.svg" alt="" width="110" height="110" />
    <h2>سيب رقمك ونكلمك</h2>
    <form id="lead" autocomplete="off">
      <input name="name" placeholder="اسمك" required maxlength="60" />
      <input name="phone" type="tel" inputmode="tel" dir="ltr" placeholder="رقم الواتساب" required minlength="7" maxlength="20" />
      <select name="tpl"><option value="">مش محدد ديزاين</option>${templates.map((t) => `<option value="${esc(t.key)}">${esc(t.name)}</option>`).join('')}</select>
      <input name="website" class="hp" tabindex="-1" autocomplete="off" />
      <button class="btn pri" type="submit">ابعت</button>
      <p class="lead-msg" id="leadmsg" hidden></p>
    </form>
  </section>

  <section class="designs" id="designs">
    <h2>أشهر الديزاينز</h2>
    <div class="dgrid">${templates.map((t) => card(t, s)).join('')}</div>
    <p class="allwrap"><a class="btn pri" href="/designs" data-link>شوف كل الديزاينز (${templates.length})</a></p>
  </section>

  <footer class="foot"><img src="/brand/wordmark.png" alt="Hikaya" /><p>الهدية اللي معاكم دايمًا</p><p class="foot-links"><a href="#faq">الأسئلة الشائعة</a></p><p class="credit">موسيقى الكريسماس: Kevin MacLeod (incompetech.com) · CC BY 4.0</p><div class="icons">${icons(s)}</div></footer>`;
}

export async function mountLanding(root) {
  document.title = 'Hikaya | حكاية — مواقع هدايا رقمية';
  document.body.style.background = '';
  document.body.dataset.page = 'landing';
  const tc = document.querySelector('meta[name="theme-color"]');
  if (tc) tc.content = '#fcd5de';
  let s = { ...DEFAULT_SETTINGS };
  let templates = DEFAULT_TEMPLATES;
  let cat = 'all';
  const draw = () => {
    root.innerHTML = `<div class="landing">${page(s, templates, cat)}</div>`;
    const pv = root.querySelector('#promoV'), pp = root.querySelector('#promoP');
    if (pv && pp) {
      const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { pv.src = '/brand/promo-v3.mp4'; io.disconnect(); } }, { rootMargin: '300px' });
      io.observe(pv);
      pp.addEventListener('click', () => { if (!pv.src) pv.src = '/brand/promo-v3.mp4'; pv.controls = true; pv.muted = false; pv.play(); pp.hidden = true; });
      pv.addEventListener('pause', () => { if (!pv.ended && pv.controls) return; });
    }
    root.querySelectorAll('[data-cat]').forEach((b) =>
      b.addEventListener('click', () => {
        cat = b.dataset.cat;
        const y = window.scrollY;
        draw();
        window.scrollTo(0, y);
      })
    );
  };
  draw();
  root.addEventListener('submit', async (e) => {
    if (e.target.id !== 'lead') return;
    e.preventDefault();
    const f = e.target.elements;
    const msg = root.querySelector('#leadmsg');
    msg.hidden = false;
    if (f.website.value || !sb) { msg.textContent = 'تمام ✓'; return; }
    const { error } = await sb.from('orders').insert({
      name: f.name.value.trim().slice(0, 60), phone: f.phone.value.trim().slice(0, 20),
      template_key: f.tpl.value, source: 'site',
    });
    msg.textContent = error ? 'حصلت مشكلة، ابعتلنا على واتساب.' : 'وصلنا طلبك، هنكلمك قريب ✓';
    if (!error) e.target.reset();
  });
  const [ns, nt] = await Promise.all([loadSettings(), loadTemplates()]);
  s = ns;
  templates = nt;
  draw();
}


// صفحة الديزاينز: كل القوالب مع فلتر التصنيف
export async function mountGallery(root) {
  document.title = 'كل الديزاينز | Hikaya';
  document.body.style.background = '';
  document.body.dataset.page = 'landing';
  let s = { ...DEFAULT_SETTINGS };
  let templates = DEFAULT_TEMPLATES;
  let cat = 'all';
  const draw = () => {
    const cats = CATEGORIES.filter((c) => templates.some((t) => t.category === c.key));
    const shown = cat === 'all' ? templates : templates.filter((t) => t.category === cat);
    root.innerHTML = `<div class="landing">
      <header class="top"><a href="/" data-link class="logo"><img src="/brand/wordmark.png" alt="Hikaya" /></a><nav class="icons">${icons(s)}</nav></header>
      <section class="designs gallery">
        <h2>كل الديزاينز (${shown.length})</h2>
        <div class="chips"><button class="chip ${cat === 'all' ? 'on' : ''}" data-cat="all">الكل</button>${cats.map((c) => `<button class="chip ${cat === c.key ? 'on' : ''}" data-cat="${c.key}">${c.label}</button>`).join('')}</div>
        ${cat === 'all' ? cats.map((c) => `<h3 class="rowh">${c.label}</h3><div class="dgrid">${templates.filter((t) => t.category === c.key).map((t) => card(t, s)).join('')}</div>`).join('') : `<div class="dgrid">${shown.map((t) => card(t, s)).join('')}</div>`}
        <p class="allwrap"><a class="btn ghost" href="/" data-link>الرئيسية</a></p>
      </section></div>`;
    root.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => { cat = b.dataset.cat; draw(); window.scrollTo(0, 0); }));
  };
  draw();
  const [ns, nt] = await Promise.all([loadSettings(), loadTemplates()]);
  s = ns; templates = nt;
  draw();
}
