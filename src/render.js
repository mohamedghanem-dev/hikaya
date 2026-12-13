// دوال بتبني HTML للهدايا (نصوص فقط — مفيش DOM هنا)
import { THEME_FONTS, DECOS, THEME_STYLES, VARIANTS } from './data.js';

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const hex = (v, d) => (/^#[0-9a-fA-F]{3,8}$/.test(v || '') ? v : d);
const pad = (n) => String(n).padStart(2, '0');

const loadedFonts = new Set();
// الخطوط بتتحمل وقت الحاجة بس، مش كلها مع أول صفحة
export function ensureFonts(...names) {
  if (typeof document === 'undefined') return;
  const need = names.filter((n) => THEME_FONTS.includes(n) && !loadedFonts.has(n));
  if (!need.length) return;
  need.forEach((n) => loadedFonts.add(n));
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?' + need.map((n) => 'family=' + n.replace(/ /g, '+') + ':wght@400;700').join('&') + '&display=swap';
  document.head.appendChild(l);
}

export function themeVars(t = {}) {
  ensureFonts(t.fontHead, t.fontBody);
  const font = (f) => (THEME_FONTS.includes(f) ? f : 'Cairo');
  const radius = Math.max(0, Math.min(40, Number(t.radius) || 20));
  return [
    `--bg:${hex(t.bg, '#ffe8ef')}`,
    `--bg2:${hex(t.bg2, '#fff7fa')}`,
    `--ink:${hex(t.ink, '#4a1531')}`,
    `--accent:${hex(t.accent, '#ec4c8a')}`,
    `--accent2:${hex(t.accent2, '#ffb3cd')}`,
    `--card:${hex(t.card, '#ffffff')}`,
    `--radius:${radius}px`,
    `--font-head:'${font(t.fontHead)}','Cairo',sans-serif`,
    `--font-body:'${font(t.fontBody)}','Cairo',sans-serif`,
  ].join(';');
}

export function resolveDate(v) {
  if (!v) return '';
  const s = String(v);
  if (s.startsWith('auto+')) {
    const days = parseInt(s.slice(5), 10) || 30;
    const d = new Date(Date.now() + days * 864e5);
    d.setHours(19, 0, 0, 0);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  return s;
}

export function parseDate(v) {
  const r = resolveDate(v);
  if (!r) return null;
  const d = new Date(r.length === 10 ? r + 'T00:00' : r);
  return Number.isNaN(d.getTime()) ? null : d;
}

const LOCALE = 'ar-EG-u-nu-latn';
const fmtDate = (d) => d.toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' });
const fmtDay = (d) => d.toLocaleDateString(LOCALE, { weekday: 'long' });
const fmtTime = (d) => d.toLocaleTimeString(LOCALE, { hour: 'numeric', minute: '2-digit' });

const heading = (p, d) => {
  const t = p.title ?? d;
  return t ? `<h2>${esc(t)}</h2>` : '';
};
const variant = (type, p) => (VARIANTS[type][p.variant] ? p.variant : Object.keys(VARIANTS[type])[0]);
const tick = (k, label) => `<div class="tick"><b data-k="${k}">0</b><span>${label}</span></div>`;
const clock = (attrs) => `<div class="clock" ${attrs}>${tick('d', 'يوم')}${tick('h', 'ساعة')}${tick('m', 'دقيقة')}${tick('s', 'ثانية')}</div>`;

// وضع التعديل المباشر: كل نص/صورة قابل للتعديل بيتعلّم بـ data-ed / data-img
const E = (ctx, k, ph = '') => (ctx && ctx.edit ? ` data-ed="${k}"${ph ? ` data-ph="${esc(ph)}"` : ''}` : '');
const IMG = (ctx, k) => (ctx && ctx.edit ? ` data-img="${k}"` : '');

const SECTIONS = {
  // قالب الرسالة: غلاف ظرف بيتفتح، وبعده الرسالة بس
  envelope(c, p, ctx) {
    if (ctx.edit || ctx.mini) return '';
    return `<div class="env-cover" data-envelope>
      <div class="env-stage">
        <p class="env-brand">صُنعت بحب من <b>Hikaya</b></p>
        <div class="env" role="button" tabindex="0" aria-label="افتح الرسالة">
          <div class="env-back"></div>
          <div class="env-front"></div>
          <div class="env-flap"></div>
          <div class="env-seal">ح</div>
        </div>
        <p class="env-cue">دوس على الظرف</p>
      </div></div>`;
  },

  cover(c, p, ctx) {
    if (ctx.edit || ctx.mini) return '';
    return `<div class="cover" data-cover><div class="cv-in"><div class="cv-ring"><span>🎁</span></div><h2>${esc(c.names || '')}</h2><p>${esc(c.coverText || 'فيه حاجة مستنياكم جوه')}</p><button type="button" class="gbtn yes" data-open>افتح الهدية</button></div></div>`;
  },

  rsvp(c, p, ctx) {
    if (ctx.edit) return `<section class="sec rsvp card"><h2${E(ctx, 'rsvpQuestion')}>${esc(c.rsvpQuestion || 'هتشرفونا؟')}</h2><p class="cap">أزرار تأكيد الحضور بتظهر هنا</p></section>`;
    return `<section class="sec rsvp card" data-rsvp data-thanks="${esc(c.rsvpThanks || 'شكراً ♥')}"><div class="big">💌</div><h2>${esc(c.rsvpQuestion || 'هتشرفونا؟')}</h2>
      <div class="game-btns"><button type="button" class="gbtn yes" data-r="1">${esc(c.rsvpYes || 'هحضر 🎉')}</button> <button type="button" class="gbtn no" data-r="0">${esc(c.rsvpNo || 'مش هقدر')}</button></div><p class="after" hidden></p></section>`;
  },

  poll(c, p, ctx) {
    const o = (c.pollOptions || []).filter(Boolean);
    if (!o.length) return '';
    return `<section class="sec poll card"${ctx.edit ? '' : ' data-poll'}><h2${E(ctx, 'pollQuestion')}>${esc(c.pollQuestion || 'صوّتوا')}</h2>
      <div class="opts">${o.map((t, i) => `<button type="button" class="opt" data-i="${i}"><i></i><span${E(ctx, `pollOptions.${i}`)}>${esc(t)}</span><b></b></button>`).join('')}</div></section>`;
  },

  lights(c, p, ctx) {
    return `<section class="sec lights card"><h2>${esc(p.title || 'نوّر الشجرة')}</h2><div class="bulbs"${ctx.edit ? '' : ' data-lights'}>${'<button type="button" class="bulb" aria-label="لمبة"></button>'.repeat(9)}</div><p class="cap">دوس على اللمبات 🎄</p></section>`;
  },

  giftbox(c, p, ctx) {
    const ph = (c.giftPhoto || ((c.photos || []).find((x) => x && x.path) || {}).path || '');
    const pic = ph ? `<img class="gb-photo" src="${esc(ctx.photoUrl(ph))}" alt="" />` : '';
    return `<section class="sec giftbox card"${ctx.edit ? '' : ' data-giftbox'}><h2>${esc(p.title || 'هدية صغيرة')}</h2>
      <button type="button" class="gb"><span class="gb-card">${pic}<span class="gb-in"${E(ctx, 'giftText')}>${esc(c.giftText || '')}</span></span><img class="gb-img" src="/brand/gift.png" alt="" /></button><p class="cap">${esc(c.giftHint || 'دوس على العلبة')}</p></section>`;
  },

  hero(c, p, ctx) {
    const av = c.avatarPhoto
      ? `<img src="${esc(ctx.photoUrl(c.avatarPhoto))}" alt="" />`
      : `<span>${esc(c.avatarEmoji || '💗')}</span>`;
    return `<header class="sec hero"><div class="avatar"${IMG(ctx, 'avatar')}>${av}</div>
      ${c.kicker || ctx.edit ? `<p class="kicker"${E(ctx, 'kicker', 'سطر صغير')}>${esc(c.kicker || '')}</p>` : ''}
      <h1${E(ctx, 'names', 'الاسم')}>${esc(c.names || '')}</h1>
      ${c.subtitle || ctx.edit ? `<p class="sub"${E(ctx, 'subtitle', 'سطر تحته')}>${esc(c.subtitle || '')}</p>` : ''}</header>`;
  },

  counter(c, p, ctx) {
    const d = parseDate(c.since);
    if (!d) return '';
    return `<section class="sec counter card">${heading(p, 'بدايتنا')}
      <p class="since">سوا من ${esc(fmtDate(d))}</p>
      ${clock(`data-since="${esc(resolveDate(c.since))}"`)}
      ${c.counterCaption || ctx.edit ? `<p class="cap"${E(ctx, 'counterCaption', 'جملة تحت العداد')}>${esc(c.counterCaption || '')}</p>` : ''}</section>`;
  },

  timeline(c, p, ctx) {
    const ev = (c.events || []).filter((e) => e && e.title);
    if (!ev.length) return '';
    const items = ev
      .map((e) => {
        const d = parseDate(e.date);
        const i = (c.events || []).indexOf(e);
        return `<li><span class="dot"></span><div><b${E(ctx, `events.${i}.title`)}>${esc(e.title)}</b>${d ? `<time>${esc(fmtDate(d))}</time>` : ''}</div></li>`;
      })
      .join('');
    return `<section class="sec timeline v-${variant('timeline', p)}">${heading(p, 'تواريخنا')}<ul>${items}</ul></section>`;
  },

  photos(c, p, ctx) {
    const ph = (c.photos || []).filter(Boolean);
    if (!ph.length) return '';
    const rot = [-3, 2, -1.5, 3, -2, 1.5];
    const items = ph
      .map((x, i) => {
        const inner = x.path
          ? `<img src="${esc(ctx.photoUrl(x.path))}" alt="${esc(x.caption || '')}" loading="lazy" />`
          : `<div class="ph-fake">${esc(x.emoji || '📷')}</div>`;
        return `<figure class="polaroid" style="--rot:${rot[i % rot.length]}deg"><div class="ph"${IMG(ctx, `photos.${i}`)}>${inner}</div>${x.caption || ctx.edit ? `<figcaption${E(ctx, `photos.${i}.caption`, 'كلمة')}>${esc(x.caption || '')}</figcaption>` : ''}</figure>`;
      })
      .join('');
    return `<section class="sec photos v-${variant('photos', p)}">${heading(p, 'صورنا')}<div class="polaroids">${items}</div>${variant('photos', p) === 'stack' && !ctx.edit && !ctx.mini ? '<p class="cap hint">اسحب الصورة عشان تشوف اللي بعدها ←</p>' : ''}</section>`;
  },

  message(c, p, ctx) {
    if (ctx.edit) return `<section class="sec message card">${variant('message', p) === 'words' ? '' : heading(p, 'رسالة')}<p class="typed" style="white-space:pre-wrap"${E(ctx, 'message', 'اكتب رسالتك هنا')}>${esc(c.message || '')}</p></section>`;
    if (!c.message) return '';
    if (variant('message', p) === 'words') {
      return `<section class="sec message card letter-words"><p class="msg-words" data-words="${esc(c.message)}"></p></section>`;
    }
    if (variant('message', p) === 'letter') {
      return `<section class="sec message letter"><button type="button" class="env" data-env><span>💌</span><small>دوس عشان تفتحه</small></button>
        <div class="paper card" hidden>${heading(p, 'رسالة')}<p class="typed" data-tw="${esc(c.message)}"></p></div></section>`;
    }
    return `<section class="sec message card">${heading(p, 'رسالة')}<p class="typed" data-typewriter="${esc(c.message)}"></p></section>`;
  },

  scratch(c, p, ctx) {
    if (!c.scratchText && !ctx.edit) return '';
    return `<section class="sec scratch card">${heading(p, 'مفاجأة')}<div class="sc-box"><div class="sc-under"${E(ctx, 'scratchText', 'الجملة اللي بتتكشط')}>${esc(c.scratchText || '')}</div>${ctx.edit ? '' : '<canvas class="sc-cv"></canvas>'}</div><p class="cap">امسح بصباعك ✨</p></section>`;
  },

  reasons(c, p, ctx) {
    const r = (c.reasons || []).filter(Boolean);
    if (!r.length) return '';
    return `<section class="sec reasons">${heading(p, 'أسباب')}<div class="flips">${r
      .map((t, i) => (ctx.edit
        ? `<div class="flip on" style="transform:none"><span class="fb" style="transform:none"${E(ctx, `reasons.${i}`)}>${esc(t)}</span></div>`
        : `<button type="button" class="flip"><span class="ff">💗<small>دوس</small></span><span class="fb">${esc(t)}</span></button>`))
      .join('')}</div></section>`;
  },

  chat(c, p, ctx) {
    const m = (c.chat || []).filter((x) => x && x.text);
    if (!m.length) return '';
    const name = c.chatName || 'محادثتنا';
    return `<section class="sec chat card"><div class="chat-h"><i>${esc([...name][0])}</i><div><b>${esc(name)}</b><small>online</small></div></div>
      <div class="chat-b" data-chat>${m.map((x) => `<p class="msg ${x.me ? 'me' : ''}${ctx.edit ? ' show' : ''}"${E(ctx, `chat.${(c.chat || []).indexOf(x)}.text`)}>${esc(x.text)}</p>`).join('')}</div></section>`;
  },

  candles(c, p) {
    return `<section class="sec candles card">${heading(p, 'اتمنى أمنية')}<div class="cakes"><div class="flames">${'<i>🕯️</i>'.repeat(5)}</div><div class="cake">🎂</div></div>
      <button type="button" class="gbtn yes" data-blow>انفخ الشمع 💨</button><p class="after" hidden>${esc(c.wishAfter || 'يارب كل أمنياتك تتحقق 🎉')}</p></section>`;
  },

  game(c, p, ctx) {
    if (ctx.edit) {
      return `<section class="sec game card"><div class="big">💜</div><h2${E(ctx, 'askQuestion', 'السؤال')}>${esc(c.askQuestion || 'بتحبيني؟')}</h2>
      <div class="game-btns"><span class="gbtn yes"${E(ctx, 'askYes')}>${esc(c.askYes || 'أكيد 💜')}</span> <span class="gbtn no"${E(ctx, 'askNo')}>${esc(c.askNo || 'لأ')}</span></div>
      <p class="after"${E(ctx, 'askAfter', 'الرد لما تدوس أيوه')}>${esc(c.askAfter || '')}</p></section>`;
    }
    return `<section class="sec game card" data-game data-after="${esc(c.askAfter || '')}">
      <div class="big">💜</div><h2>${esc(c.askQuestion || 'بتحبيني؟')}</h2>
      <div class="game-btns"><button type="button" class="gbtn yes" data-yes>${esc(c.askYes || 'أكيد 💜')}</button>
      <button type="button" class="gbtn no" data-no>${esc(c.askNo || 'لأ')}</button></div>
      <p class="after" hidden></p></section>`;
  },

  details(c, p) {
    const d = parseDate(c.eventDate);
    if (!d && !c.eventPlace) return '';
    const info = (icon, label, value, note) =>
      `<div class="info"><i>${icon}</i><small>${esc(label)}</small><b>${esc(value)}</b>${note ? `<em>${esc(note)}</em>` : ''}</div>`;
    const parts = [];
    if (c.eventPlace) parts.push(info('📍', 'المكان', c.eventPlace, c.eventPlaceNote));
    if (d) {
      parts.push(info('📅', fmtDay(d), fmtDate(d)));
      parts.push(info('🕒', 'الساعة', fmtTime(d)));
    }
    if (c.audience) parts.push(info('👥', 'الدعوة موجهة إلى', c.audience));
    const map = /^https?:\/\//i.test(c.mapUrl || '') ? `<a class="gbtn yes map" href="${esc(c.mapUrl)}" target="_blank" rel="noopener">📍 الاتجاهات</a>` : '';
    return `<section class="sec details card">${heading(p, '')}<div class="infos">${parts.join('')}</div>${map}</section>`;
  },

  countdown(c, p) {
    const d = parseDate(c.eventDate);
    if (!d) return '';
    return `<section class="sec countdown card">${heading(p, 'متبقي على موعدنا')}
      ${clock(`data-until="${esc(resolveDate(c.eventDate))}"`)}<p class="cap now" hidden>النهارده 🎉</p></section>`;
  },

  closing(c, p, ctx) {
    if (!c.closing && !ctx.edit) return '';
    const rp = variant('closing', p) === 'replay' && !ctx.edit && !ctx.mini ? '<button type="button" class="gbtn yes replay" data-replay>↻ اقرأها تاني</button>' : '';
    return `<footer class="sec closing"><p${E(ctx, 'closing', 'جملة الختام')}>${esc(c.closing || '')}</p>${rp}</footer>`;
  },
};

export function renderGift(template, content = {}, ctx = {}) {
  const t = template || {};
  const theme = { ...(t.theme || {}), ...((content && content.look) || {}) };
  const photoUrl = ctx.photoUrl || ((x) => x);
  const style = THEME_STYLES[theme.style] ? theme.style : 'soft';
  const deco = DECOS[theme.deco] ? theme.deco : 'none';
  const body = (t.sections || [])
    .filter((s) => s && s.enabled !== false && SECTIONS[s.type])
    .map((s) => SECTIONS[s.type](content || {}, s, { photoUrl, edit: !!ctx.edit, mini: !!ctx.mini }))
    .join('');
  return `<div class="gift st-${style}${ctx.mini || ctx.edit ? ' static' : ''}" data-deco="${deco}" style="${themeVars(theme)}">
    <div class="deco-layer" aria-hidden="true"></div>
    <main class="gift-main">${body}</main>
    ${ctx.mini || ctx.edit ? '' : '<p class="gift-brand">صُنعت بحب من <a href="/">Hikaya</a></p>'}</div>`;
}
