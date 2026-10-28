import { DEFAULT_TEMPLATES, DEFAULT_SONGS, orderLink } from './data.js';
import { esc, renderGift } from './render.js';
import { initGift } from './gift.js';
import { sb, mediaUrl, loadSettings, loadTemplates } from './supabase.js';

function noindex() {
  let m = document.querySelector('meta[name="robots"]');
  if (!m) { m = document.createElement('meta'); m.name = 'robots'; document.head.appendChild(m); }
  m.content = 'noindex,nofollow';
}

const screen = (inner) => `<div class="screen">${inner}</div>`;
const note = (msg) => screen(`<img class="gift3d" src="/brand/gift.png" alt="" /><p class="lead">${esc(msg)}</p><a class="btn ghost" href="/" data-link>الرئيسية</a>`);

function paint(theme) {
  document.body.style.background = theme.bg || '';
  const m = document.querySelector('meta[name="theme-color"]');
  if (m && theme.bg) m.content = theme.bg;
}

export async function mountGift(root, slug) {
  noindex();
  document.title = 'هدية | Hikaya';
  document.body.dataset.page = 'gift';
  if (!sb) { root.innerHTML = note('الموقع لسه متظبطش.'); return; }
  root.innerHTML = screen('<div class="spin"></div>');
  let pass = null;

  const load = async () => {
    const { data, error } = await sb.rpc('get_gift', { p_slug: slug.toLowerCase(), p_pass: pass });
    if (error) { root.innerHTML = note('حصلت مشكلة، جرب تاني.'); return; }
    if (!data) { root.innerHTML = note('مفيش هدية بالرابط ده.'); return; }
    if (data.locked) { lock(data.wrong); return; }
    intro(data);
  };

  const lock = (wrong) => {
    root.innerHTML = screen(`<img class="gift3d" src="/brand/gift.png" alt="" />
      <p class="lead">الهدية دي ليها باسورد 🔒</p>
      <form class="lockform"><input type="password" inputmode="text" placeholder="الباسورد" autocomplete="off" required />
      <button class="btn pri" type="submit">افتح</button></form>
      ${wrong ? '<p class="err">الباسورد غلط</p>' : ''}`);
    root.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      pass = root.querySelector('input').value;
      load();
    });
  };

  const intro = (data) => {
    const tpl = data.template || DEFAULT_TEMPLATES[0];
    paint(tpl.theme || {});
    root.innerHTML = screen(`<img class="gift3d big" src="/brand/gift.png" alt="" />
      <h1 class="lead">${esc(data.title || 'هدية ليك')}</h1>
      <button class="btn pri open" type="button">افتح الهدية 🎁</button>`);
    root.querySelector('.open').addEventListener('click', () => {
      root.innerHTML = renderGift(tpl, data.content || {}, { photoUrl: (p) => mediaUrl('gift-media', p) });
      const api = initGift(root, {
        songUrl: data.song ? mediaUrl('music', data.song.path) : '',
        songTitle: data.song && data.song.title,
      });
      api.startMusic && api.startMusic();
    });
  };

  load();
}

export async function mountDemo(root, key) {
  document.body.dataset.page = 'gift';
  const [templates, settings] = await Promise.all([loadTemplates(), loadSettings()]);
  const i = templates.findIndex((t) => t.key === key);
  const tpl = templates[i] || DEFAULT_TEMPLATES.find((t) => t.key === key);
  if (!tpl) { root.innerHTML = note('الديزاين ده مش موجود.'); return; }
  document.title = `ديمو ${tpl.name} | Hikaya`;
  paint(tpl.theme || {});
  const order = orderLink(settings, `أهلاً حكاية، عايز أطلب ديزاين ${tpl.name}`);
  const nav = (t, label) => (t ? `<a href="/demo/${encodeURIComponent(t.key)}" data-link aria-label="${label}">${label === 'السابق' ? '›' : '‹'}</a>` : '<span></span>');
  const song = DEFAULT_SONGS.find((x) => x.key === (tpl.sample || {}).song);
  root.innerHTML = `<div class="demo-bar"><a href="/" data-link>الرئيسية</a>
    <span class="dnav">${nav(templates[i - 1], 'السابق')}<b>${esc(tpl.name)}</b>${nav(templates[i + 1], 'التالي')}</span>
    <a class="btn yel sm" href="${esc(order)}" target="_blank" rel="noopener">اطلب</a></div>` +
    renderGift(tpl, tpl.sample || {}, { photoUrl: (p) => mediaUrl('gift-media', p) });
  initGift(root, { songUrl: song ? song.file : '', songTitle: song ? song.title : '', tapStart: true });
}
