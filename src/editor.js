// محرر الهدية: تعديل مباشر على المعاينة (لمس/قلم/كيبورد) + ألوان + صور + أغنية + تفاصيل
// بيتستخدم في صفحة العميل (/g/<slug>/admin) وفي لوحة الأدمن
import './editor.css';
import { THEME_FONTS, DECOS, THEME_STYLES } from './data.js';
import { esc, renderGift, resolveDate } from './render.js';
import { initGift } from './gift.js';
import { toWebp, kb } from './media.js';
import { cropImage } from './crop.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export const PALETTES = [
  { n: 'وردي', bg: '#ffe8ef', bg2: '#fff7fa', ink: '#4a1531', accent: '#ec4c8a', accent2: '#ffb3cd', card: '#ffffff' },
  { n: 'ليلي', bg: '#1b1636', bg2: '#2b2252', ink: '#f4efff', accent: '#9b7bff', accent2: '#5a47b8', card: '#2a2350' },
  { n: 'دهبي', bg: '#fff4d6', bg2: '#fffaf0', ink: '#4a3200', accent: '#e0a100', accent2: '#ffd978', card: '#ffffff' },
  { n: 'أخضر', bg: '#e6f6ec', bg2: '#f6fcf8', ink: '#123d24', accent: '#2f9e5b', accent2: '#a6e3bd', card: '#ffffff' },
  { n: 'سماوي', bg: '#e4f1ff', bg2: '#f5faff', ink: '#0f2a4a', accent: '#2b7de9', accent2: '#a9cdfa', card: '#ffffff' },
  { n: 'أحمر', bg: '#ffe3e3', bg2: '#fff5f5', ink: '#4a0d0d', accent: '#d62828', accent2: '#ffa6a6', card: '#ffffff' },
  { n: 'موف', bg: '#f1e6ff', bg2: '#faf5ff', ink: '#2e1456', accent: '#8a3ffc', accent2: '#cfb0ff', card: '#ffffff' },
  { n: 'أسود', bg: '#121212', bg2: '#1e1e1e', ink: '#f5f5f5', accent: '#ff5d8f', accent2: '#7a2d46', card: '#232323' },
];

const hexOk = (v) => /^#[0-9a-fA-F]{6}$/.test(v || '');

function setPath(obj, path, val) {
  const ks = path.split('.');
  let o = obj;
  for (let i = 0; i < ks.length - 1; i++) {
    const k = /^\d+$/.test(ks[i]) ? +ks[i] : ks[i];
    if (o[k] == null) o[k] = /^\d+$/.test(ks[i + 1]) ? [] : {};
    o = o[k];
  }
  const last = /^\d+$/.test(ks[ks.length - 1]) ? +ks[ks.length - 1] : ks[ks.length - 1];
  o[last] = val;
}

function clean(content) {
  const c = JSON.parse(JSON.stringify(content));
  Object.keys(c).forEach((k) => {
    const v = c[k];
    if (v === '' || v == null || (Array.isArray(v) && !v.length) || (v && typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length)) delete c[k];
  });
  return c;
}

// o: { template, content, title, songId, songs, mediaUrl(bucket,path), uploadImage(blob)->path, uploadSong(file)->song|null (null = مش مسموح),
//      onSave({title,content,song_id}), onExit(), slug, publicUrl, mode }
export function mountEditor(box, o) {
  const tpl = o.template;
  let content = JSON.parse(JSON.stringify(o.content || {}));
  let title = o.title || '';
  let songId = o.songId || null;
  let songs = [...(o.songs || [])];
  let passcode = o.passcode || '';
  let editing = true;
  let dirty = false;
  let tab = '';
  let preview = null;
  const secTypes = (tpl.sections || []).filter((s) => s.enabled !== false).map((s) => s.type);
  const has = (...t) => t.some((x) => secTypes.includes(x));
  const photoUrl = (p) => o.mediaUrl('gift-media', p);
  // قالب الرسالة: لوحة العميل بتفتح على كتابة الرسالة بس — بس تابات المحتوى بتختفي،
  // و«عام» بتفضل موجودة لأن فيها باسورد الهدية ولينكها (من غيرها العميل مش يقدر يغيّر الباسورد)
  const onlyMessage = secTypes.includes('envelope');
  const ED_TABS = onlyMessage
    ? [['gen', '⚙️', 'عام']]
    : [['look', '🎨', 'الشكل'], ['photos', '🖼️', 'الصور'], ['song', '🎵', 'الأغنية'], ['details', '📅', 'تفاصيل'], ['gen', '⚙️', 'عام']];

  box.innerHTML = `<div class="ed">
    <header class="ed-top"><button class="eb" id="ex" aria-label="خروج">✕</button>
      <div class="ed-ttl"><b id="ettl"></b><small id="est">محفوظ</small></div>
      <button class="eb" id="epv">▶ معاينة</button><button class="eb pri" id="esv">حفظ</button></header>
    <div class="ed-stage" id="stage"><div class="ed-phone" id="ph"></div></div>
    <button class="ed-pencil on" id="pen" aria-label="تعديل بالقلم">✏️<span>تعديل</span></button>
    <div class="ed-sheet" id="sheet" hidden><div class="ed-sh-h"><b id="shh"></b><button class="eb" id="shx">✕</button></div><div class="ed-sh-b" id="shb"></div></div>
    <nav class="ed-tabs">${ED_TABS.map(([t, e, l]) => `<button data-t="${t}">${e}<span>${l}</span></button>`).join('')}</nav>
    <div class="ed-toast" id="etoast" hidden></div></div>`;
  const stage = $('#stage', box);
  const ph = $('#ph', box);
  const toast = (m, bad) => {
    const t = $('#etoast', box);
    t.textContent = m;
    t.className = 'ed-toast' + (bad ? ' bad' : '');
    t.hidden = false;
    clearTimeout(toast.t);
    toast.t = setTimeout(() => (t.hidden = true), 2800);
  };
  const markDirty = () => { dirty = true; $('#est', box).textContent = 'فيه تعديلات لسه ما اتحفظتش'; $('#esv', box).classList.add('hot'); };
  const refreshTitle = () => { $('#ettl', box).textContent = title || content.names || 'هديتي'; };

  // ---------- المعاينة القابلة للتعديل ----------
  let api = null;
  const render = () => {
    const keep = stage.scrollTop;
    if (api && api.destroy) api.destroy();
    ph.innerHTML = renderGift(tpl, content, { photoUrl, edit: true });
    api = initGift(ph, {});
    ph.classList.toggle('editing', editing);
    $$('[data-ed]', ph).forEach((el) => {
      el.setAttribute('contenteditable', editing ? 'plaintext-only' : 'false');
      el.setAttribute('spellcheck', 'false');
      if (el.contentEditable !== 'plaintext-only' && editing) el.setAttribute('contenteditable', 'true');
    });
    $$('[data-img]', ph).forEach((el) => { el.classList.toggle('imgedit', editing); });
    stage.scrollTop = keep;
  };
  ph.addEventListener('input', (e) => {
    const el = e.target.closest('[data-ed]');
    if (!el) return;
    const multi = el.dataset.ed === 'message';
    setPath(content, el.dataset.ed, (multi ? el.innerText : el.textContent).replace(/\u00a0/g, ' '));
    markDirty();
    refreshTitle();
  });
  ph.addEventListener('keydown', (e) => {
    const el = e.target.closest('[data-ed]');
    if (el && e.key === 'Enter' && el.dataset.ed !== 'message') { e.preventDefault(); el.blur(); }
  });
  ph.addEventListener('paste', (e) => {
    const el = e.target.closest('[data-ed]');
    if (!el) return;
    e.preventDefault();
    const txt = (e.clipboardData || window.clipboardData).getData('text/plain');
    document.execCommand('insertText', false, el.dataset.ed === 'message' ? txt : txt.replace(/\s*\n\s*/g, ' '));
  });
  const pick = (accept) => new Promise((res) => {
    const f = document.createElement('input');
    f.type = 'file';
    f.accept = accept;
    f.multiple = false;
    f.onchange = () => res(f.files[0] || null);
    f.click();
  });
  const upImg = async (file, opts, cropOpts = {}) => {
    const r = await cropImage(file, cropOpts);
    if (r === null) return null; // المستخدم لغى
    toast('بجهّز الصورة…');
    const blob = await toWebp(r === 'original' ? file : r.blob, opts);
    const path = await o.uploadImage(blob);
    toast(`اترفعت ✓ (${kb(blob.size)})`);
    return path;
  };
  ph.addEventListener('click', async (e) => {
    if (!editing) return;
    const im = e.target.closest('[data-img]');
    if (!im) return;
    const f = await pick('image/*');
    if (!f) return;
    try {
      const key = im.dataset.img;
      if (key === 'avatar') {
        const p = await upImg(f, { maxSide: 480, targetKB: 25, minSide: 240 }, { title: 'قص صورة الأفاتار', aspect: 1 });
        if (p) content.avatarPhoto = p;
      } else {
        const i = +key.split('.')[1];
        const p = await upImg(f, {}, { title: 'قص الصورة' });
        if (p) { content.photos[i].path = p; delete content.photos[i].emoji; }
      }
      markDirty();
      render();
    } catch (er) { toast(er.message || 'حصلت مشكلة في الصورة', true); }
  });
  $('#pen', box).addEventListener('click', () => {
    editing = !editing;
    $('#pen', box).classList.toggle('on', editing);
    $('#pen', box).querySelector('span').textContent = editing ? 'تعديل' : 'مشاهدة';
    render();
  });

  // ---------- الأدراج ----------
  const sheet = $('#sheet', box);
  const open = (t) => {
    tab = t;
    $$('.ed-tabs button', box).forEach((b) => b.classList.toggle('on', b.dataset.t === t));
    if (!t) { sheet.hidden = true; box.querySelector('.ed').classList.remove('sh'); return; }
    sheet.hidden = false;
    box.querySelector('.ed').classList.add('sh');
    const titles = { look: 'الشكل والألوان', photos: 'الصور', song: 'الأغنية', details: 'التواريخ والمكان', gen: 'عام' };
    $('#shh', box).textContent = titles[t];
    TABS[t]($('#shb', box));
  };
  $$('.ed-tabs button', box).forEach((b) => b.addEventListener('click', () => open(tab === b.dataset.t ? '' : b.dataset.t)));
  $('#shx', box).addEventListener('click', () => open(''));

  const look = () => ({ ...(tpl.theme || {}), ...(content.look || {}) });
  const setLook = (patch) => { content.look = { ...(content.look || {}), ...patch }; markDirty(); render(); };

  const TABS = {
    look(el) {
      const l = look();
      const colorRow = (k, label) => `<label class="cr"><input type="color" data-c="${k}" value="${hexOk(l[k]) ? l[k] : '#ffffff'}"><span>${label}</span></label>`;
      el.innerHTML = `<p class="hint">اختار ألوان جاهزة أو عدّل كل لون لوحده</p>
        <div class="pal">${PALETTES.map((p, i) => `<button class="sw" data-p="${i}" title="${p.n}" style="background:linear-gradient(135deg,${p.bg} 50%,${p.accent} 50%)"><span>${p.n}</span></button>`).join('')}</div>
        <div class="crs">${colorRow('bg', 'الخلفية')}${colorRow('bg2', 'الخلفية 2')}${colorRow('ink', 'الكتابة')}${colorRow('accent', 'اللون الرئيسي')}${colorRow('accent2', 'لون فاتح')}${colorRow('card', 'الكروت')}</div>
        <label class="fl"><span>خط العناوين</span><select data-f="fontHead">${THEME_FONTS.map((f) => `<option ${f === l.fontHead ? 'selected' : ''}>${f}</option>`).join('')}</select></label>
        <label class="fl"><span>خط النص</span><select data-f="fontBody">${THEME_FONTS.map((f) => `<option ${f === l.fontBody ? 'selected' : ''}>${f}</option>`).join('')}</select></label>
        <label class="fl"><span>الديكور الطايِر</span><select data-f="deco">${Object.entries(DECOS).map(([k, v]) => `<option value="${k}" ${k === l.deco ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label class="fl"><span>شكل الكروت</span><select data-f="style">${Object.entries(THEME_STYLES).map(([k, v]) => `<option value="${k}" ${k === l.style ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label class="fl"><span>استدارة الأطراف</span><input type="range" min="0" max="40" data-f="radius" value="${l.radius ?? 20}"></label>
        <button class="eb" id="lreset">↺ رجوع للشكل الأصلي</button>`;
      el.onclick = (e) => {
        const b = e.target.closest('[data-p]');
        if (b) { const { n, ...p } = PALETTES[+b.dataset.p]; setLook(p); TABS.look(el); }
        if (e.target.id === 'lreset') { delete content.look; markDirty(); render(); TABS.look(el); }
      };
      el.oninput = (e) => {
        if (e.target.dataset.c) setLook({ [e.target.dataset.c]: e.target.value });
      };
      el.onchange = (e) => {
        if (e.target.dataset.f) setLook({ [e.target.dataset.f]: e.target.dataset.f === 'radius' ? +e.target.value : e.target.value });
      };
    },

    photos(el) {
      const list = content.photos || [];
      el.innerHTML = `${has('photos') ? '' : '<p class="hint warn">القالب ده مفيهوش قسم صور، الصور اللي تضيفها مش هتظهر فيه.</p>'}
        <div class="avrow"><div class="avp">${content.avatarPhoto ? `<img src="${esc(photoUrl(content.avatarPhoto))}" alt="">` : `<span>${esc(content.avatarEmoji || '💗')}</span>`}</div>
        <div><b>صورة الغلاف الدايرية</b><div class="btns"><button class="eb" id="avset">اختار صورة</button>${content.avatarPhoto ? '<button class="eb dng" id="avdel">شيل</button>' : ''}</div></div></div>
        <div class="phgrid">${list.map((p, i) => `<div class="pcard" data-i="${i}">
          ${p.path ? `<img src="${esc(photoUrl(p.path))}" alt="">` : `<div class="pe">${esc(p.emoji || '📷')}</div>`}
          <input class="pcap" placeholder="كلمة تحت الصورة" value="${esc(p.caption || '')}">
          <div class="btns"><button class="eb sm" data-a="l" ${i === 0 ? 'disabled' : ''}>→</button><button class="eb sm" data-a="r" ${i === list.length - 1 ? 'disabled' : ''}>←</button><button class="eb sm dng" data-a="x">حذف</button></div></div>`).join('')}</div>
        <button class="eb pri wide" id="phadd">+ ضيف صور</button><p class="hint">كل صورة بتتصغّر لوحدها لـ webp حجمها بضع كيلوبايتس.</p>`;
      el.onclick = async (e) => {
        if (e.target.id === 'avset') {
          const f = await pick('image/*'); if (!f) return;
          try { const p = await upImg(f, { maxSide: 480, targetKB: 25, minSide: 240 }, { title: 'قص صورة الأفاتار', aspect: 1 }); if (p) { content.avatarPhoto = p; markDirty(); render(); TABS.photos(el); } } catch (er) { toast(er.message, true); }
        }
        if (e.target.id === 'avdel') { delete content.avatarPhoto; markDirty(); render(); TABS.photos(el); }
        if (e.target.id === 'phadd') {
          const f = document.createElement('input');
          f.type = 'file'; f.accept = 'image/*'; f.multiple = true;
          f.onchange = async () => {
            content.photos = content.photos || [];
            const files = [...f.files];
            for (let i = 0; i < files.length; i++) {
              try {
                const p = await upImg(files[i], {}, { title: 'قص الصورة', index: i + 1, count: files.length });
                if (p === null) break; // إلغاء = وقف الباقي
                content.photos.push({ path: p, caption: '' });
                markDirty(); render(); TABS.photos(el);
              } catch (er) { toast(er.message || 'صورة فشلت', true); }
            }
          };
          f.click();
        }
        const a = e.target.dataset.a;
        if (a) {
          const i = +e.target.closest('.pcard').dataset.i;
          if (a === 'x') list.splice(i, 1);
          if (a === 'l') [list[i - 1], list[i]] = [list[i], list[i - 1]];
          if (a === 'r') [list[i + 1], list[i]] = [list[i], list[i + 1]];
          markDirty(); render(); TABS.photos(el);
        }
      };
      el.oninput = (e) => {
        if (!e.target.classList.contains('pcap')) return;
        list[+e.target.closest('.pcard').dataset.i].caption = e.target.value;
        markDirty();
        const f = $$('[data-ed^="photos."]', ph).find((x) => x.dataset.ed === `photos.${e.target.closest('.pcard').dataset.i}.caption`);
        if (f) f.textContent = e.target.value;
      };
    },

    song(el) {
      const canUp = !!o.uploadSong;
      el.innerHTML = `<div class="slist"><label class="srow"><input type="radio" name="sg" value="" ${!songId ? 'checked' : ''}><span class="sn">من غير أغنية</span></label>
        ${songs.map((s) => `<div class="srow" data-id="${s.id}"><input type="radio" name="sg" value="${s.id}" ${s.id === songId ? 'checked' : ''}>
          <span class="sn">${esc(s.title)}${s.mine ? ' <em>(بتاعتك)</em>' : ''}</span><button class="eb sm pl" data-path="${esc(s.path)}">▶</button></div>`).join('')}</div>
        ${canUp ? `<button class="eb pri wide" id="supl">⬆ ارفع أغنية MP3 بتاعتك</button><p class="hint">MP3 فقط، لحد 6 ميجا، وأقصى 3 أغاني للهدية. ارفع أغاني ليك حق استخدامها.</p>` : ''}
        <div class="mini" id="mini" hidden><button class="eb" id="mpp">❚❚</button><div class="mbar"><i></i></div><b id="mtt"></b></div>`;
      let au = null;
      const mini = $('#mini', el);
      const stop = () => { if (au) { au.pause(); au = null; } mini.hidden = true; };
      el.onclick = async (e) => {
        const pl = e.target.closest('.pl');
        if (pl) {
          if (au && au.dataset.p === pl.dataset.path) { au.paused ? au.play() : au.pause(); return; }
          stop();
          au = new Audio(o.mediaUrl('music', pl.dataset.path));
          au.dataset.p = pl.dataset.path;
          au.play().catch(() => toast('مقدرتش أشغل الأغنية', true));
          mini.hidden = false;
          $('#mtt', el).textContent = '♫ ' + pl.closest('.srow').querySelector('.sn').textContent;
          au.ontimeupdate = () => { if (au.duration) $('.mbar i', el).style.width = (au.currentTime / au.duration) * 100 + '%'; };
          au.onplay = () => ($('#mpp', el).textContent = '❚❚');
          au.onpause = () => ($('#mpp', el).textContent = '▶');
          au.onended = () => ($('#mpp', el).textContent = '▶');
        }
        if (e.target.id === 'mpp' && au) au.paused ? au.play() : au.pause();
        if (e.target.id === 'supl') {
          const f = await pick('audio/mpeg,.mp3');
          if (!f) return;
          if (!/\.mp3$/i.test(f.name) && f.type !== 'audio/mpeg') return toast('لازم ملف MP3', true);
          if (f.size > 6291456) return toast('الملف أكبر من 6 ميجا', true);
          toast('برفع الأغنية…');
          try {
            const s = await o.uploadSong(f);
            songs.push(s);
            songId = s.id;
            markDirty();
            toast('اترفعت واتحددت ✓');
            TABS.song(el);
          } catch (er) { toast(er.message || 'الرفع فشل', true); }
        }
      };
      el.onchange = (e) => {
        if (e.target.name !== 'sg') return;
        songId = e.target.value || null;
        markDirty();
      };
      el._stop = stop;
    },

    details(el) {
      const f = (label, name, val, attrs = '') => `<label class="fl"><span>${label}</span><input data-d="${name}" value="${esc(val || '')}" ${attrs}></label>`;
      const evs = content.events || [];
      el.innerHTML = `${has('counter') ? f('تاريخ البداية (للعداد)', 'since', content.since, 'type="date"') : ''}
        ${has('countdown', 'details') ? f('موعد المناسبة', 'eventDate', resolveDate(content.eventDate), 'type="datetime-local"') : ''}
        ${has('details') ? f('المكان', 'eventPlace', content.eventPlace) + f('تفاصيل المكان', 'eventPlaceNote', content.eventPlaceNote) + f('الدعوة موجهة إلى', 'audience', content.audience) + f('لينك الخريطة', 'mapUrl', content.mapUrl, 'dir="ltr" placeholder="https://maps.app.goo.gl/..."') : ''}
        ${has('timeline') ? `<div class="fl"><span>التواريخ المميزة</span><div id="evs">${evs.map((e, i) => `<div class="evr" data-i="${i}"><input class="evt" placeholder="العنوان" value="${esc(e.title || '')}"><input class="evd" type="date" value="${esc(e.date || '')}"><button class="eb sm dng evx">✕</button></div>`).join('')}</div><button class="eb sm" id="evadd">+ تاريخ</button></div>` : ''}
        ${has('chat') ? f('اسم صاحب الشات', 'chatName', content.chatName) : ''}
        ${!has('counter', 'countdown', 'details', 'timeline', 'chat') ? '<p class="hint">القالب ده مفيهوش تواريخ أو أماكن. عدّل النصوص مباشرة من المعاينة بالقلم ✏️</p>' : ''}`;
      el.oninput = (e) => {
        if (e.target.dataset.d) { content[e.target.dataset.d] = e.target.value; markDirty(); clearTimeout(el._t); el._t = setTimeout(render, 350); }
        const r = e.target.closest('.evr');
        if (r) { evs[+r.dataset.i] = { title: $('.evt', r).value, date: $('.evd', r).value }; content.events = evs; markDirty(); clearTimeout(el._t); el._t = setTimeout(render, 350); }
      };
      el.onclick = (e) => {
        if (e.target.id === 'evadd') { content.events = [...evs, { title: '', date: '' }]; TABS.details(el); }
        if (e.target.classList.contains('evx')) { evs.splice(+e.target.closest('.evr').dataset.i, 1); content.events = evs; markDirty(); render(); TABS.details(el); }
      };
    },

    gen(el) {
      const passBox = o.onSetPasscode ? `<div class="passbox"><b>🔒 باسورد الهدية</b>
        <p class="hint">الباسورد اللي بيفتح الهدية. اكتب واحد جديد ودوس حفظ، أو دوس «شيل الباسورد» عشان تفتح من غير باسورد.</p>
        <input id="gpass" dir="ltr" value="${esc(passcode)}" placeholder="مفيش باسورد" autocomplete="off" autocapitalize="off" maxlength="40">
        <div class="btns"><button class="eb pri" id="gpssave">احفظ الباسورد</button><button class="eb" id="gpsrm">شيل الباسورد</button></div>
        <small class="muted" id="gpsmsg">${passcode ? 'الباسورد الحالي ظاهر فوق' : (o.hasPasscode ? 'فيه باسورد متسجل قبل كده — اكتب واحد جديد عشان يتغيّر' : 'مفيش باسورد على الهدية')}</small></div>` : '';
      el.innerHTML = `<label class="fl"><span>العنوان اللي بيظهر قبل ما يفتحوا الهدية</span><input id="gtitle" value="${esc(title)}" maxlength="120"></label>
        ${passBox}
        ${o.publicUrl ? `<div class="linkc"><b>لينك الهدية</b><span dir="ltr">${esc(o.publicUrl)}</span><div class="btns"><button class="eb sm" id="gcp">نسخ</button><a class="eb sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(o.publicUrl)}">ابعته واتساب</a></div></div>` : ''}`;
      el.oninput = (e) => { if (e.target.id === 'gtitle') { title = e.target.value; markDirty(); refreshTitle(); } };
      el.onclick = async (e) => {
        if (e.target.id === 'gcp') { try { await navigator.clipboard.writeText(o.publicUrl); toast('اتنسخ'); } catch (_) { prompt('انسخ اللينك:', o.publicUrl); } }
        if (e.target.id === 'gpssave' || e.target.id === 'gpsrm') {
          const val = e.target.id === 'gpsrm' ? '' : ($('#gpass', el).value || '').trim();
          const btn = e.target;
          btn.disabled = true;
          try {
            await o.onSetPasscode(val);
            passcode = val;
            o.passcode = val;
            o.hasPasscode = !!val;
            toast(val ? 'الباسورد اتغيّر ✓' : 'اتشال الباسورد ✓');
            TABS.gen(el);
          } catch (er) { toast((er && er.message) || 'تغيير الباسورد فشل', true); btn.disabled = false; }
        }
      };
    },
  };

  // ---------- معاينة كاملة (زي ما الضيف هيشوفها) ----------
  $('#epv', box).addEventListener('click', () => {
    const m = document.createElement('div');
    m.className = 'ed-full';
    m.innerHTML = '<button class="eb closem">إغلاق ✕</button><div class="mb"></div>';
    box.firstElementChild.appendChild(m);
    const song = songs.find((s) => s.id === songId);
    const mb = $('.mb', m);
    mb.innerHTML = renderGift(tpl, clean(content), { photoUrl: (p) => o.mediaUrl('gift-media', p) });
    const a2 = initGift(mb, { songUrl: song ? o.mediaUrl('music', song.path) : '', songTitle: song && song.title });
    if (a2.startMusic) a2.startMusic();
    $('.closem', m).addEventListener('click', () => { a2.destroy && a2.destroy(); m.remove(); render(); });
    if (api && api.destroy) api.destroy();
  });

  // ---------- حفظ وخروج ----------
  const save = async () => {
    const b = $('#esv', box);
    b.disabled = true;
    try {
      await o.onSave({ title, content: clean(content), song_id: songId });
      dirty = false;
      $('#est', box).textContent = 'اتحفظ ✓';
      b.classList.remove('hot');
      toast('اتحفظ ✓');
    } catch (er) { toast((er && er.message) || 'الحفظ فشل', true); }
    b.disabled = false;
  };
  $('#esv', box).addEventListener('click', save);
  $('#ex', box).addEventListener('click', () => {
    if (dirty && !confirm('فيه تعديلات ما اتحفظتش. تخرج من غير حفظ؟')) return;
    if (api && api.destroy) api.destroy();
    o.onExit && o.onExit();
  });
  window.addEventListener('beforeunload', (e) => { if (dirty && box.isConnected) { e.preventDefault(); e.returnValue = ''; } });

  refreshTitle();
  render();
  return { save, destroy: () => api && api.destroy && api.destroy() };
}
