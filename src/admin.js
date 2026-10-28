import './admin.css';
import { sb, mediaUrl, loadSettings } from './supabase.js';
import { CATEGORIES, SECTION_TYPES, THEME_FONTS, DECOS, THEME_STYLES, DEFAULT_SETTINGS, DEFAULT_TEMPLATES, DEFAULT_SONGS, VARIANTS, socialLink, whatsappLink } from './data.js';
import { esc, renderGift, resolveDate } from './render.js';
import { initGift } from './gift.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
const field = (label, input, hint = '') => `<label class="f"><span>${label}</span>${input}${hint ? `<small>${hint}</small>` : ''}</label>`;
const inp = (name, val = '', attrs = '') => `<input name="${name}" value="${esc(val)}" ${attrs}>`;
const opts = (obj, cur) => Object.entries(obj).map(([k, v]) => `<option value="${esc(k)}" ${k === cur ? 'selected' : ''}>${esc(v)}</option>`).join('');

let root;
let tabEl;

function toast(msg, bad) {
  const t = document.createElement('div');
  t.className = 'toast' + (bad ? ' bad' : '');
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3200);
}
const fail = (e) => toast((e && e.message) || 'حصلت مشكلة', true);
const copy = async (text) => {
  try { await navigator.clipboard.writeText(text); toast('اتنسخ'); } catch (_) { prompt('انسخ اللينك:', text); }
};

async function compressImage(file, maxSide = 1280, targetKB = 140) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  let q = 0.82;
  let blob = null;
  for (let i = 0; i < 6; i++) {
    blob = await new Promise((r) => c.toBlob(r, 'image/webp', q));
    if (!blob || blob.size <= targetKB * 1024) break;
    q -= 0.1;
  }
  if (!blob) blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.8));
  return blob;
}
const extOf = (blob) => (blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : 'jpg');

export async function mountAdmin(r) {
  root = r;
  document.title = 'لوحة التحكم | Hikaya';
  document.body.dataset.page = 'admin';
  document.body.style.background = '';
  let m = document.querySelector('meta[name="robots"]');
  if (!m) { m = document.createElement('meta'); m.name = 'robots'; document.head.appendChild(m); }
  m.content = 'noindex,nofollow';

  if (!sb) {
    root.innerHTML = '<div class="adm"><div class="panel"><h2>الربط مع Supabase ناقص</h2><p>ضيف VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY في Secrets على GitHub وارفع تاني.</p></div></div>';
    return;
  }
  const { data } = await sb.auth.getSession();
  if (!data.session) return renderLogin();
  const { data: ok } = await sb.rpc('is_admin');
  if (!ok) return renderLogin('الحساب ده مش أدمن.');
  renderShell();
}

function renderLogin(msg = '') {
  root.innerHTML = `<div class="adm login"><form class="panel" id="lf"><h2>لوحة تحكم حكاية</h2>
    ${msg ? `<p class="errmsg">${esc(msg)}</p>` : ''}
    ${field('الإيميل', inp('email', '', 'type="email" dir="ltr" required autocomplete="username"'))}
    ${field('الباسورد', inp('password', '', 'type="password" dir="ltr" required autocomplete="current-password"'))}
    <button class="abtn pri">دخول</button></form></div>`;
  $('#lf').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target.elements;
    const { error } = await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value });
    if (error) return toast('بيانات الدخول غلط', true);
    mountAdmin(root);
  });
}

const TABS = [['gifts', 'الهدايا'], ['songs', 'الأغاني'], ['templates', 'القوالب'], ['settings', 'الإعدادات']];

function renderShell(tab = 'gifts') {
  root.innerHTML = `<div class="adm"><header class="ahead"><b>حكاية · لوحة التحكم</b><button class="abtn sm" id="out">خروج</button></header>
    <nav class="tabs">${TABS.map(([k, l]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${l}</button>`).join('')}</nav>
    <div id="tab"></div></div>`;
  tabEl = $('#tab');
  $('#out').addEventListener('click', async () => { await sb.auth.signOut(); renderLogin(); });
  $$('.tabs button').forEach((b) => b.addEventListener('click', () => renderShell(b.dataset.tab)));
  ({ gifts: tabGifts, songs: tabSongs, templates: tabTemplates, settings: tabSettings })[tab](tabEl);
}

/* ============ الإعدادات ============ */
async function tabSettings(el) {
  const s = await loadSettings();
  el.innerHTML = `<form class="panel" id="sf"><h2>الإعدادات</h2>
    ${field('واتساب (رقم بكود الدولة أو لينك واتساب كامل)', inp('whatsapp', s.whatsapp, 'dir="ltr" placeholder="201012345678"'))}
    ${field('انستجرام (يوزر أو لينك)', inp('instagram', s.instagram, 'dir="ltr"'))}
    ${field('تيك توك (يوزر أو لينك)', inp('tiktok', s.tiktok, 'dir="ltr"'))}
    ${field('السعر الأساسي (جنيه)', inp('price', s.price, 'type="number" min="0"'))}
    ${field('سعر المخصص — يبدأ من (جنيه)', inp('custom_price', s.custom_price, 'type="number" min="0"'))}
    <div class="prevlinks" id="pl"></div>
    <button class="abtn pri">حفظ</button></form>`;
  const form = $('#sf');
  const prev = () => {
    const v = (n) => form.elements[n].value;
    const wa = whatsappLink(v('whatsapp'), '');
    $('#pl').innerHTML = [
      ['واتساب', wa || (v('whatsapp') ? '⚠️ الصيغة مش مفهومة: حط الرقم أو اللينك الكامل' : '— لسه فاضي')],
      ['انستجرام', socialLink('instagram', v('instagram')) || '—'],
      ['تيك توك', socialLink('tiktok', v('tiktok')) || '—'],
    ].map(([k, x]) => `<div><b>${k}:</b> <span dir="ltr">${esc(x)}</span></div>`).join('');
  };
  form.addEventListener('input', prev);
  prev();
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const rows = Object.keys(DEFAULT_SETTINGS).map((k) => ({ key: k, value: form.elements[k].value.trim() }));
    const { error } = await sb.from('settings').upsert(rows);
    error ? fail(error) : toast('اتحفظ ✓');
  });
}

/* ============ الأغاني ============ */
async function tabSongs(el) {
  el.innerHTML = `<div class="panel"><h2>مكتبة الأغاني</h2>
    <div id="lib"></div>
    <div class="dz" id="dz">اسحب ملفات MP3 هنا أو دوس للاختيار<small>أقصى حجم للملف 10 ميجا</small><input type="file" id="fi" accept="audio/mpeg,.mp3" multiple hidden></div>
    <div id="slist" class="list"></div></div>`;
  let player = null;
  const drawLib = (have) => {
    const miss = DEFAULT_SONGS.filter((x) => !have.some((h) => h.file_path === x.file));
    $('#lib').innerHTML = miss.length ? `<div class="bar2"><span>فيه ${miss.length} أغاني جاهزة لسه ما اتضافتش</span><button class="abtn pri sm" id="addlib">ضيفها للمكتبة</button></div>` : '';
    const b = $('#addlib');
    if (b) b.addEventListener('click', async () => {
      const { error: er } = await sb.from('songs').insert(miss.map((x) => ({ title: x.title, file_path: x.file, size_bytes: x.size })));
      er ? fail(er) : (toast('اتضافت ✓'), draw());
    });
  };
  const draw = async () => {
    const { data, error } = await sb.from('songs').select('*').order('created_at', { ascending: false });
    if (error) return fail(error);
    drawLib(data);
    $('#slist').innerHTML = data.length
      ? data.map((s) => `<div class="row" data-id="${s.id}" data-path="${esc(s.file_path)}">
          <button class="abtn sm play" title="تشغيل">▶</button>
          <input class="title" value="${esc(s.title)}" />
          <span class="muted">${(s.size_bytes / 1048576).toFixed(1)}MB</span>
          <button class="abtn sm danger del">حذف</button></div>`).join('')
      : '<p class="muted">مفيش أغاني لسه.</p>';
  };
  const upload = async (files) => {
    for (const f of files) {
      if (!/\.mp3$/i.test(f.name) && f.type !== 'audio/mpeg') { toast(`${f.name}: لازم MP3`, true); continue; }
      if (f.size > 10485760) { toast(`${f.name}: أكبر من 10 ميجا`, true); continue; }
      const path = uid() + '.mp3';
      const up = await sb.storage.from('music').upload(path, f, { contentType: 'audio/mpeg' });
      if (up.error) { fail(up.error); continue; }
      const ins = await sb.from('songs').insert({ title: f.name.replace(/\.mp3$/i, ''), file_path: path, size_bytes: f.size });
      if (ins.error) fail(ins.error);
    }
    toast('اتضافت ✓');
    draw();
  };
  const dz = $('#dz');
  const fi = $('#fi');
  dz.addEventListener('click', () => fi.click());
  fi.addEventListener('change', () => { upload([...fi.files]); fi.value = ''; });
  ['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove('over'); }));
  dz.addEventListener('drop', (e) => upload([...e.dataTransfer.files]));
  $('#slist').addEventListener('click', async (e) => {
    const row = e.target.closest('.row');
    if (!row) return;
    if (e.target.closest('.play')) {
      if (player) player.pause();
      player = new Audio(mediaUrl('music', row.dataset.path));
      player.play().catch(() => toast('مقدرتش أشغل الملف', true));
    }
    if (e.target.closest('.del')) {
      if (!confirm('تحذف الأغنية دي؟')) return;
      if (!row.dataset.path.startsWith('/')) await sb.storage.from('music').remove([row.dataset.path]);
      const { error } = await sb.from('songs').delete().eq('id', row.dataset.id);
      error ? fail(error) : draw();
    }
  });
  $('#slist').addEventListener('change', async (e) => {
    if (!e.target.classList.contains('title')) return;
    const row = e.target.closest('.row');
    const { error } = await sb.from('songs').update({ title: e.target.value.trim() || 'بدون اسم' }).eq('id', row.dataset.id);
    error ? fail(error) : toast('اتحفظ ✓');
  });
  draw();
}

/* ============ الهدايا ============ */
async function tabGifts(el) {
  el.innerHTML = '<div class="panel"><div class="spin"></div></div>';
  const { data, error } = await sb.from('gifts').select('id,slug,title,status,created_at,templates(name)').order('created_at', { ascending: false });
  if (error) return fail(error);
  el.innerHTML = `<div class="panel"><div class="bar2"><h2>الهدايا</h2><button class="abtn pri" id="new">+ هدية جديدة</button></div>
    <div class="list">${data.length ? data.map((g) => `<div class="row g" data-id="${g.id}" data-slug="${esc(g.slug)}">
      <div class="grow"><b>${esc(g.title || 'بدون عنوان')}</b><small class="muted">${esc((g.templates && g.templates.name) || '')} · /g/${esc(g.slug)}</small></div>
      <span class="pill ${g.status}">${g.status === 'published' ? 'منشورة' : 'مسودة'}</span>
      <button class="abtn sm edit">تعديل</button><button class="abtn sm cp">لينك</button><button class="abtn sm danger del">حذف</button></div>`).join('') : '<p class="muted">مفيش هدايا لسه.</p>'}</div></div>`;
  $('#new').addEventListener('click', () => giftEditor(el, null));
  $('.list', el).addEventListener('click', async (e) => {
    const row = e.target.closest('.row.g');
    if (!row) return;
    if (e.target.closest('.edit')) giftEditor(el, row.dataset.id);
    if (e.target.closest('.cp')) copy(`${location.origin}/g/${row.dataset.slug}`);
    if (e.target.closest('.del')) {
      if (!confirm('تحذف الهدية دي نهائي؟')) return;
      const { error: er } = await sb.from('gifts').delete().eq('id', row.dataset.id);
      er ? fail(er) : tabGifts(el);
    }
  });
}

const NEED = {
  counter: ['counter'], timeline: ['timeline'], photos: ['photos'], message: ['message'], game: ['game'],
  details: ['details'], countdown: ['countdown'], closing: ['closing'],
};

async function giftEditor(el, id) {
  const [tq, sq] = await Promise.all([
    sb.from('templates').select('id,key,name,category,sections,theme').order('sort'),
    sb.from('songs').select('id,title').order('title'),
  ]);
  if (tq.error) return fail(tq.error);
  const templates = tq.data;
  const songs = sq.data || [];
  let g = { title: '', slug: '', template_id: templates[0] && templates[0].id, song_id: null, status: 'draft', content: {}, passcode_hash: null };
  if (id) {
    const r = await sb.from('gifts').select('*').eq('id', id).single();
    if (r.error) return fail(r.error);
    g = r.data;
  }
  const c = g.content || {};
  const folder = g.id || uid();
  let photos = [...(c.photos || [])];
  let avatarPhoto = c.avatarPhoto || '';
  let events = [...(c.events || [])];
  const removed = [];

  el.innerHTML = `<form class="panel" id="gf"><div class="bar2"><h2>${id ? 'تعديل هدية' : 'هدية جديدة'}</h2><button type="button" class="abtn sm" id="back">رجوع</button></div>
    ${field('عنوان الهدية (بيظهر قبل ما يفتحوها)', inp('title', g.title))}
    ${field('القالب', `<select name="template_id">${templates.map((t) => `<option value="${t.id}" ${t.id === g.template_id ? 'selected' : ''}>${esc(t.name)} — ${esc((CATEGORIES.find((x) => x.key === t.category) || {}).label || '')}</option>`).join('')}</select>`)}
    ${field('اللينك (حروف إنجليزي وأرقام)', inp('slug', g.slug, 'dir="ltr" placeholder="ahmed-sara"'), 'فاضي = يتعمل لوحده')}
    ${field('الحالة', `<select name="status"><option value="draft" ${g.status === 'draft' ? 'selected' : ''}>مسودة</option><option value="published" ${g.status === 'published' ? 'selected' : ''}>منشورة</option></select>`)}
    <hr>
    ${field('الاسم / العنوان الكبير', inp('names', c.names))}
    ${field('سطر صغير فوقه', inp('kicker', c.kicker))}
    ${field('سطر تحته', inp('subtitle', c.subtitle))}
    ${field('إيموجي الأفاتار', inp('avatarEmoji', c.avatarEmoji, 'maxlength="4"'))}
    <div class="f"><span>صورة الأفاتار (اختياري)</span><div id="av"></div><input type="file" id="avf" accept="image/*" hidden><button type="button" class="abtn sm" id="avb">اختار صورة</button></div>
    <div data-need="counter"><hr>${field('تاريخ البداية', inp('since', c.since, 'type="date"'))}${field('جملة تحت العداد', inp('counterCaption', c.counterCaption))}</div>
    <div data-need="timeline"><hr><div class="f"><span>التواريخ المميزة</span><div id="evs"></div><button type="button" class="abtn sm" id="addev">+ تاريخ</button></div></div>
    <div data-need="message"><hr>${field('الرسالة', `<textarea name="message" rows="5">${esc(c.message || '')}</textarea>`)}</div>
    <div data-need="scratch"><hr>${field('الجملة اللي بتتكشط', inp('scratchText', c.scratchText))}</div>
    <div data-need="reasons"><hr>${field('كروت بتتقلب (كل سطر كارت)', `<textarea name="reasons" rows="5">${esc((c.reasons || []).join('\n'))}</textarea>`)}</div>
    <div data-need="chat"><hr>${field('اسم صاحب الشات', inp('chatName', c.chatName))}${field('الرسائل (كل سطر رسالة — ابدأ السطر بـ > لو رسالتك إنت)', `<textarea name="chat" rows="6">${esc((c.chat || []).map((m) => (m.me ? '> ' : '') + m.text).join('\n'))}</textarea>`)}</div>
    <div data-need="candles"><hr>${field('الجملة بعد نفخ الشمع', inp('wishAfter', c.wishAfter))}</div>
    <div data-need="game"><hr>${field('السؤال', inp('askQuestion', c.askQuestion, 'placeholder="بتحبيني؟"'))}${field('زرار "أيوه"', inp('askYes', c.askYes))}${field('زرار "لأ"', inp('askNo', c.askNo))}${field('الرد لما تدوس أيوه', inp('askAfter', c.askAfter))}</div>
    <div data-need="details countdown"><hr>${field('موعد المناسبة', inp('eventDate', resolveDate(c.eventDate), 'type="datetime-local"'))}</div>
    <div data-need="details"><hr>${field('المكان', inp('eventPlace', c.eventPlace))}${field('تفاصيل المكان', inp('eventPlaceNote', c.eventPlaceNote))}${field('الدعوة موجهة إلى', inp('audience', c.audience))}${field('لينك الخريطة (اختياري)', inp('mapUrl', c.mapUrl, 'dir="ltr" placeholder="https://maps.app.goo.gl/..."'))}</div>
    <div data-need="photos"><hr><div class="f"><span>الصور</span><div id="phs" class="phs"></div><input type="file" id="phf" accept="image/*" multiple hidden><button type="button" class="abtn sm" id="phb">+ ضيف صور</button><small>بتتصغّر لوحدها قبل الرفع (حوالي 100KB للصورة)</small></div></div>
    <div data-need="closing"><hr>${field('جملة الختام', inp('closing', c.closing))}</div>
    <hr>
    ${field('الأغنية', `<select name="song_id"><option value="">من غير أغنية</option>${songs.map((s) => `<option value="${s.id}" ${s.id === g.song_id ? 'selected' : ''}>${esc(s.title)}</option>`).join('')}</select>`)}
    ${field(g.passcode_hash ? 'باسورد جديد (فيه باسورد محفوظ — سيبه فاضي عشان مايتغيرش)' : 'باسورد للهدية (اختياري)', inp('passcode', '', 'autocomplete="off"'))}
    ${g.passcode_hash ? '<label class="chk"><input type="checkbox" name="rmpass"> شيل الباسورد</label>' : ''}
    <div class="acts"><button class="abtn pri">حفظ</button><button type="button" class="abtn" id="prev">معاينة</button></div>
    <div id="linkbox"></div></form>`;

  const form = $('#gf');
  const F = form.elements;
  const secs = () => ((templates.find((t) => t.id === F.template_id.value) || {}).sections || []).filter((s) => s.enabled !== false).map((s) => s.type);
  const applyNeeds = () => {
    const have = secs();
    $$('[data-need]', form).forEach((b) => { b.hidden = !b.dataset.need.split(' ').some((n) => have.includes(n)); });
  };
  F.template_id.addEventListener('change', applyNeeds);
  applyNeeds();

  const drawAv = () => { $('#av').innerHTML = avatarPhoto ? `<img class="thumb" src="${esc(mediaUrl('gift-media', avatarPhoto))}"> <button type="button" class="abtn sm danger" id="avx">شيل</button>` : ''; };
  drawAv();
  $('#avb').addEventListener('click', () => $('#avf').click());
  $('#avf').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const blob = await compressImage(f, 600, 80);
      const path = `${folder}/${uid()}.${extOf(blob)}`;
      const up = await sb.storage.from('gift-media').upload(path, blob, { contentType: blob.type });
      if (up.error) return fail(up.error);
      if (avatarPhoto) removed.push(avatarPhoto);
      avatarPhoto = path;
      drawAv();
    } catch (er) { fail(er); }
    e.target.value = '';
  });
  $('#av').addEventListener('click', (e) => { if (e.target.id === 'avx') { removed.push(avatarPhoto); avatarPhoto = ''; drawAv(); } });

  const drawEvs = () => {
    $('#evs').innerHTML = events.map((ev, i) => `<div class="evrow" data-i="${i}"><input class="evt" placeholder="العنوان" value="${esc(ev.title || '')}"><input class="evd" type="date" value="${esc(ev.date || '')}"><button type="button" class="abtn sm danger evx">✕</button></div>`).join('');
  };
  drawEvs();
  $('#addev').addEventListener('click', () => { events.push({ title: '', date: '' }); drawEvs(); });
  $('#evs').addEventListener('input', (e) => {
    const row = e.target.closest('.evrow');
    if (!row) return;
    events[+row.dataset.i] = { title: $('.evt', row).value, date: $('.evd', row).value };
  });
  $('#evs').addEventListener('click', (e) => {
    if (!e.target.classList.contains('evx')) return;
    events.splice(+e.target.closest('.evrow').dataset.i, 1);
    drawEvs();
  });

  const drawPhotos = () => {
    $('#phs').innerHTML = photos.map((p, i) => `<div class="ph" data-i="${i}"><img src="${esc(mediaUrl('gift-media', p.path))}"><input class="cap" placeholder="كلمة تحت الصورة" value="${esc(p.caption || '')}"><button type="button" class="abtn sm danger phx">✕</button></div>`).join('');
  };
  drawPhotos();
  $('#phb').addEventListener('click', () => $('#phf').click());
  $('#phf').addEventListener('change', async (e) => {
    for (const f of [...e.target.files]) {
      try {
        const blob = await compressImage(f);
        const path = `${folder}/${uid()}.${extOf(blob)}`;
        const up = await sb.storage.from('gift-media').upload(path, blob, { contentType: blob.type });
        if (up.error) { fail(up.error); continue; }
        photos.push({ path, caption: '' });
        drawPhotos();
      } catch (er) { fail(er); }
    }
    e.target.value = '';
  });
  $('#phs').addEventListener('input', (e) => {
    if (e.target.classList.contains('cap')) photos[+e.target.closest('.ph').dataset.i].caption = e.target.value;
  });
  $('#phs').addEventListener('click', (e) => {
    if (!e.target.classList.contains('phx')) return;
    const i = +e.target.closest('.ph').dataset.i;
    removed.push(photos[i].path);
    photos.splice(i, 1);
    drawPhotos();
  });

  const collect = () => {
    const v = (n) => (F[n] ? F[n].value.trim() : '');
    const content = {
      names: v('names'), kicker: v('kicker'), subtitle: v('subtitle'), avatarEmoji: v('avatarEmoji'), avatarPhoto,
      since: v('since'), counterCaption: v('counterCaption'),
      events: events.filter((x) => x.title),
      photos, message: v('message'),
      eventDate: v('eventDate'), eventPlace: v('eventPlace'), eventPlaceNote: v('eventPlaceNote'), audience: v('audience'),
      askQuestion: v('askQuestion'), askYes: v('askYes'), askNo: v('askNo'), askAfter: v('askAfter'),
      closing: v('closing'), scratchText: v('scratchText'), chatName: v('chatName'), wishAfter: v('wishAfter'), mapUrl: v('mapUrl'),
      reasons: v('reasons').split('\n').map((x) => x.trim()).filter(Boolean),
      chat: v('chat').split('\n').map((x) => x.trim()).filter(Boolean).map((x) => (x.startsWith('>') ? { me: true, text: x.slice(1).trim() } : { text: x })),
    };
    Object.keys(content).forEach((k) => { if (content[k] === '' || content[k] == null || (Array.isArray(content[k]) && !content[k].length)) delete content[k]; });
    return content;
  };

  $('#back').addEventListener('click', () => tabGifts(el));
  $('#prev').addEventListener('click', () => {
    const t = templates.find((x) => x.id === F.template_id.value);
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `<button class="abtn closem">إغلاق ✕</button><div class="mbody">${renderGift(t, collect(), { photoUrl: (p) => mediaUrl('gift-media', p) })}</div>`;
    document.body.appendChild(modal);
    const api = initGift(modal, {});
    $('.closem', modal).addEventListener('click', () => { api.destroy && api.destroy(); modal.remove(); });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const slug = (F.slug.value.trim().toLowerCase().replace(/[^a-z0-9-]/g, '')) || uid().replace(/-/g, '').slice(0, 7);
    const payload = {
      title: F.title.value.trim(), slug, template_id: F.template_id.value,
      song_id: F.song_id.value || null, status: F.status.value, content: collect(),
    };
    const res = id
      ? await sb.from('gifts').update(payload).eq('id', id).select().single()
      : await sb.from('gifts').insert(payload).select().single();
    if (res.error) return toast(res.error.code === '23505' ? 'اللينك ده مستخدم، غيّره' : res.error.message, true);
    const gid = res.data.id;
    const pass = F.passcode.value.trim();
    if (pass || (F.rmpass && F.rmpass.checked)) {
      const r2 = await sb.rpc('admin_set_passcode', { p_gift: gid, p_pass: F.rmpass && F.rmpass.checked ? '' : pass });
      if (r2.error) fail(r2.error);
    }
    if (removed.length) await sb.storage.from('gift-media').remove(removed.splice(0));
    toast('اتحفظت ✓');
    const link = `${location.origin}/g/${slug}`;
    $('#linkbox').innerHTML = `<div class="linkbox"><b>لينك الهدية${payload.status === 'draft' ? ' (مسودة — مش هيفتح قبل النشر)' : ''}:</b><span dir="ltr">${esc(link)}</span>
      <div class="acts"><button type="button" class="abtn sm" id="cpl">نسخ</button><a class="abtn sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(link)}">ابعته واتساب</a></div></div>`;
    $('#cpl').addEventListener('click', () => copy(link));
    id = gid;
  });
}

/* ============ القوالب ============ */
async function tabTemplates(el) {
  el.innerHTML = '<div class="panel"><div class="spin"></div></div>';
  const { data, error } = await sb.from('templates').select('*').order('sort');
  if (error) return fail(error);
  el.innerHTML = `<div class="panel"><div class="bar2"><h2>القوالب</h2><div><button class="abtn" id="impt">استيراد القوالب الجاهزة (${DEFAULT_TEMPLATES.length})</button> <button class="abtn pri" id="newt">+ قالب جديد</button></div></div>
    <div class="list">${data.map((t) => `<div class="row t" data-id="${t.id}"><div class="grow"><b>${esc(t.name)}</b><small class="muted">${esc((CATEGORIES.find((c) => c.key === t.category) || {}).label || t.category)} · ${esc(t.key)}</small></div>
      <span class="pill ${t.is_active ? 'published' : 'draft'}">${t.is_active ? 'ظاهر' : 'مخفي'}</span>
      <button class="abtn sm edit">تعديل</button><button class="abtn sm dup">نسخ</button><button class="abtn sm danger del">حذف</button></div>`).join('')}</div></div>`;
  $('#newt').addEventListener('click', () => templateEditor(el, null, false));
  $('#impt').addEventListener('click', async () => {
    if (!confirm('هيضيف القوالب الجاهزة، وأي قالب بنفس المفتاح هيتحدّث للنسخة الجاهزة (تعديلاتك عليه هتضيع). نكمل؟')) return;
    const rows = DEFAULT_TEMPLATES.map(({ key, name, category, badge, description, sort, theme, sections, sample }) => ({ key, name, category, badge, description, sort, theme, sections, sample }));
    const { error: er } = await sb.from('templates').upsert(rows, { onConflict: 'key' });
    er ? fail(er) : (toast('اتستوردت ✓'), tabTemplates(el));
  });
  $('.list', el).addEventListener('click', async (e) => {
    const row = e.target.closest('.row.t');
    if (!row) return;
    const t = data.find((x) => x.id === row.dataset.id);
    if (e.target.closest('.edit')) templateEditor(el, t, true);
    if (e.target.closest('.dup')) templateEditor(el, { ...t, id: null, key: t.key + '-copy', name: t.name + ' (نسخة)' }, false);
    if (e.target.closest('.del')) {
      if (!confirm('تحذف القالب ده؟')) return;
      const { error: er } = await sb.from('templates').delete().eq('id', t.id);
      er ? toast(er.code === '23503' ? 'فيه هدايا بتستخدم القالب ده' : er.message, true) : tabTemplates(el);
    }
  });
}

function templateEditor(el, t, editing) {
  const base = t || { key: '', name: '', category: 'love', badge: '', description: '', sort: 10, is_active: true, theme: { ...DEFAULT_TEMPLATES[0].theme }, sections: [{ type: 'hero', enabled: true }, { type: 'closing', enabled: true }], sample: { ...DEFAULT_TEMPLATES[0].sample } };
  let sections = (base.sections || []).map((s) => ({ ...s }));
  const th = base.theme || {};
  const color = (n, label) => field(label, `<input type="color" name="th_${n}" value="${/^#[0-9a-fA-F]{6}$/.test(th[n] || '') ? th[n] : '#ffffff'}">`);
  el.innerHTML = `<form class="panel" id="tf"><div class="bar2"><h2>${editing ? 'تعديل قالب' : 'قالب جديد'}</h2><button type="button" class="abtn sm" id="back">رجوع</button></div>
    ${field('الاسم', inp('name', base.name, 'required'))}
    ${field('المفتاح (إنجليزي — بيظهر في اللينك)', inp('key', base.key, `dir="ltr" required ${editing ? 'readonly' : ''}`))}
    ${field('القسم', `<select name="category">${CATEGORIES.map((c) => `<option value="${c.key}" ${c.key === base.category ? 'selected' : ''}>${c.label}</option>`).join('')}</select>`)}
    ${field('شارة صغيرة (اختياري)', inp('badge', base.badge))}
    ${field('وصف قصير', inp('description', base.description))}
    ${field('الترتيب', inp('sort', base.sort, 'type="number"'))}
    <label class="chk"><input type="checkbox" name="is_active" ${base.is_active !== false ? 'checked' : ''}> ظاهر في الموقع</label>
    <hr><h3>الشكل</h3>
    <div class="colors">${color('bg', 'الخلفية')}${color('bg2', 'الخلفية 2')}${color('ink', 'الكتابة')}${color('accent', 'اللون الرئيسي')}${color('accent2', 'لون فاتح')}${color('card', 'الكروت')}</div>
    ${field('خط العناوين', `<select name="th_fontHead">${THEME_FONTS.map((f) => `<option ${f === th.fontHead ? 'selected' : ''}>${f}</option>`).join('')}</select>`)}
    ${field('خط النص', `<select name="th_fontBody">${THEME_FONTS.map((f) => `<option ${f === th.fontBody ? 'selected' : ''}>${f}</option>`).join('')}</select>`)}
    ${field('الديكور الطايِر', `<select name="th_deco">${opts(DECOS, th.deco)}</select>`)}
    ${field('ستايل الكروت', `<select name="th_style">${opts(THEME_STYLES, th.style)}</select>`)}
    ${field('استدارة الأطراف', inp('th_radius', th.radius ?? 20, 'type="range" min="0" max="40"'))}
    <hr><h3>الأقسام (بالترتيب)</h3><div id="secs"></div>
    <div class="evrow"><select id="addtype">${opts(SECTION_TYPES)}</select><button type="button" class="abtn sm" id="addsec">+ قسم</button></div>
    <hr>${field('محتوى الديمو (JSON)', `<textarea name="sample" rows="8" dir="ltr" class="mono">${esc(JSON.stringify(base.sample || {}, null, 2))}</textarea>`, 'ده اللي بيظهر في الديمو والمعاينة')}
    <div class="acts"><button class="abtn pri">حفظ</button></div>
    <h3>معاينة</h3><div class="prevwrap"><div id="prev" class="prev"></div></div></form>`;

  const form = $('#tf');
  const F = form.elements;
  const drawSecs = () => {
    $('#secs').innerHTML = sections.map((s, i) => `<div class="evrow sec" data-i="${i}">
      <input type="checkbox" class="en" ${s.enabled !== false ? 'checked' : ''}>
      <b class="grow">${esc(SECTION_TYPES[s.type] || s.type)}</b>
      <input class="st" placeholder="عنوان القسم" value="${esc(s.title || '')}">
      ${VARIANTS[s.type] ? `<select class="sv">${opts(VARIANTS[s.type], s.variant || Object.keys(VARIANTS[s.type])[0])}</select>` : ''}
      <button type="button" class="abtn sm up">↑</button><button type="button" class="abtn sm dn">↓</button><button type="button" class="abtn sm danger rm">✕</button></div>`).join('');
  };
  const theme = () => ({
    bg: F.th_bg.value, bg2: F.th_bg2.value, ink: F.th_ink.value, accent: F.th_accent.value, accent2: F.th_accent2.value, card: F.th_card.value,
    fontHead: F.th_fontHead.value, fontBody: F.th_fontBody.value, deco: F.th_deco.value, style: F.th_style.value, radius: +F.th_radius.value,
  });
  let sample = base.sample || {};
  let api = null;
  let timer = null;
  const preview = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      try { sample = JSON.parse(F.sample.value || '{}'); } catch (_) { /* نسيب آخر نسخة سليمة */ }
      if (api && api.destroy) api.destroy();
      const box = $('#prev');
      box.innerHTML = renderGift({ theme: theme(), sections }, sample, { photoUrl: (p) => mediaUrl('gift-media', p) });
      api = initGift(box, {});
    }, 250);
  };
  drawSecs();
  preview();
  form.addEventListener('input', (e) => {
    const row = e.target.closest('.evrow.sec');
    if (row) {
      const s = sections[+row.dataset.i];
      if (e.target.classList.contains('en')) s.enabled = e.target.checked;
      if (e.target.classList.contains('st')) s.title = e.target.value;
      if (e.target.classList.contains('sv')) s.variant = e.target.value;
    }
    preview();
  });
  $('#secs').addEventListener('click', (e) => {
    const row = e.target.closest('.evrow.sec');
    if (!row) return;
    const i = +row.dataset.i;
    if (e.target.classList.contains('up') && i > 0) [sections[i - 1], sections[i]] = [sections[i], sections[i - 1]];
    else if (e.target.classList.contains('dn') && i < sections.length - 1) [sections[i + 1], sections[i]] = [sections[i], sections[i + 1]];
    else if (e.target.classList.contains('rm')) sections.splice(i, 1);
    else return;
    drawSecs();
    preview();
  });
  $('#addsec').addEventListener('click', () => { sections.push({ type: $('#addtype').value, enabled: true }); drawSecs(); preview(); });
  $('#back').addEventListener('click', () => tabTemplates(el));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    let samp;
    try { samp = JSON.parse(F.sample.value || '{}'); } catch (_) { return toast('محتوى الديمو مش JSON سليم', true); }
    const key = F.key.value.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (!key) return toast('المفتاح لازم يكون حروف إنجليزي', true);
    const payload = {
      key, name: F.name.value.trim(), category: F.category.value, badge: F.badge.value.trim(), description: F.description.value.trim(),
      sort: +F.sort.value || 0, is_active: F.is_active.checked, theme: theme(), sections, sample: samp,
    };
    const res = editing ? await sb.from('templates').update(payload).eq('id', t.id) : await sb.from('templates').insert(payload);
    if (res.error) return toast(res.error.code === '23505' ? 'المفتاح ده مستخدم' : res.error.message, true);
    toast('اتحفظ ✓');
    tabTemplates(el);
  });
}
