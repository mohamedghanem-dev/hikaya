// دوال بتبني HTML للهدايا (نصوص فقط — مفيش DOM هنا)
import { THEME_FONTS, DECOS, THEME_STYLES, VARIANTS } from './data.js';

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const hex = (v, d) => (/^#[0-9a-fA-F]{3,8}$/.test(v || '') ? v : d);
const pad = (n) => String(n).padStart(2, '0');

export function themeVars(t = {}) {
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

const SECTIONS = {
  hero(c, p, ctx) {
    const av = c.avatarPhoto
      ? `<img src="${esc(ctx.photoUrl(c.avatarPhoto))}" alt="" />`
      : `<span>${esc(c.avatarEmoji || '💗')}</span>`;
    return `<header class="sec hero"><div class="avatar">${av}</div>
      ${c.kicker ? `<p class="kicker">${esc(c.kicker)}</p>` : ''}
      <h1>${esc(c.names || '')}</h1>
      ${c.subtitle ? `<p class="sub">${esc(c.subtitle)}</p>` : ''}</header>`;
  },

  counter(c, p) {
    const d = parseDate(c.since);
    if (!d) return '';
    return `<section class="sec counter card">${heading(p, 'بدايتنا')}
      <p class="since">سوا من ${esc(fmtDate(d))}</p>
      ${clock(`data-since="${esc(resolveDate(c.since))}"`)}
      ${c.counterCaption ? `<p class="cap">${esc(c.counterCaption)}</p>` : ''}</section>`;
  },

  timeline(c, p) {
    const ev = (c.events || []).filter((e) => e && e.title);
    if (!ev.length) return '';
    const items = ev
      .map((e) => {
        const d = parseDate(e.date);
        return `<li><span class="dot"></span><div><b>${esc(e.title)}</b>${d ? `<time>${esc(fmtDate(d))}</time>` : ''}</div></li>`;
      })
      .join('');
    return `<section class="sec timeline">${heading(p, 'تواريخنا')}<ul>${items}</ul></section>`;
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
        return `<figure class="polaroid" style="--rot:${rot[i % rot.length]}deg"><div class="ph">${inner}</div>${x.caption ? `<figcaption>${esc(x.caption)}</figcaption>` : ''}</figure>`;
      })
      .join('');
    return `<section class="sec photos v-${variant('photos', p)}">${heading(p, 'صورنا')}<div class="polaroids">${items}</div></section>`;
  },

  message(c, p) {
    if (!c.message) return '';
    if (variant('message', p) === 'letter') {
      return `<section class="sec message letter"><button type="button" class="env" data-env><span>💌</span><small>دوس عشان تفتحه</small></button>
        <div class="paper card" hidden>${heading(p, 'رسالة')}<p class="typed" data-tw="${esc(c.message)}"></p></div></section>`;
    }
    return `<section class="sec message card">${heading(p, 'رسالة')}<p class="typed" data-typewriter="${esc(c.message)}"></p></section>`;
  },

  scratch(c, p) {
    if (!c.scratchText) return '';
    return `<section class="sec scratch card">${heading(p, 'مفاجأة')}<div class="sc-box"><div class="sc-under">${esc(c.scratchText)}</div><canvas class="sc-cv"></canvas></div><p class="cap">امسح بصباعك ✨</p></section>`;
  },

  reasons(c, p) {
    const r = (c.reasons || []).filter(Boolean);
    if (!r.length) return '';
    return `<section class="sec reasons">${heading(p, 'أسباب')}<div class="flips">${r
      .map((t) => `<button type="button" class="flip"><span class="ff">💗<small>دوس</small></span><span class="fb">${esc(t)}</span></button>`)
      .join('')}</div></section>`;
  },

  chat(c) {
    const m = (c.chat || []).filter((x) => x && x.text);
    if (!m.length) return '';
    const name = c.chatName || 'محادثتنا';
    return `<section class="sec chat card"><div class="chat-h"><i>${esc([...name][0])}</i><div><b>${esc(name)}</b><small>online</small></div></div>
      <div class="chat-b" data-chat>${m.map((x) => `<p class="msg ${x.me ? 'me' : ''}">${esc(x.text)}</p>`).join('')}</div></section>`;
  },

  candles(c, p) {
    return `<section class="sec candles card">${heading(p, 'اتمنى أمنية')}<div class="cakes"><div class="flames">${'<i>🕯️</i>'.repeat(5)}</div><div class="cake">🎂</div></div>
      <button type="button" class="gbtn yes" data-blow>انفخ الشمع 💨</button><p class="after" hidden>${esc(c.wishAfter || 'يارب كل أمنياتك تتحقق 🎉')}</p></section>`;
  },

  game(c) {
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

  closing(c) {
    if (!c.closing) return '';
    return `<footer class="sec closing"><p>${esc(c.closing)}</p></footer>`;
  },
};

export function renderGift(template, content = {}, ctx = {}) {
  const t = template || {};
  const theme = t.theme || {};
  const photoUrl = ctx.photoUrl || ((x) => x);
  const style = THEME_STYLES[theme.style] ? theme.style : 'soft';
  const deco = DECOS[theme.deco] ? theme.deco : 'none';
  const body = (t.sections || [])
    .filter((s) => s && s.enabled !== false && SECTIONS[s.type])
    .map((s) => SECTIONS[s.type](content || {}, s, { photoUrl }))
    .join('');
  return `<div class="gift st-${style}${ctx.mini ? ' static' : ''}" data-deco="${deco}" style="${themeVars(theme)}">
    <div class="deco-layer" aria-hidden="true"></div>
    <main class="gift-main">${body}</main>
    ${ctx.mini ? '' : '<p class="gift-brand">صُنعت بحب من <a href="/">Hikaya</a></p>'}</div>`;
}
