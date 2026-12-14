// صفحة تعديل العميل: /g/<slug>/admin (بكود تعديل، من غير حساب)
import './admin.css';
import { sb, mediaUrl } from './supabase.js';
import { esc } from './render.js';
import { mountEditor } from './editor.js';

const note = (msg) => `<div class="adm login"><div class="panel"><h2>${esc(msg)}</h2></div></div>`;

export async function mountCustomer(root, slug) {
  slug = slug.toLowerCase();
  document.title = 'تعديل هديتك | Hikaya';
  document.body.dataset.page = 'admin';
  document.body.style.background = '';
  let m = document.querySelector('meta[name="robots"]');
  if (!m) { m = document.createElement('meta'); m.name = 'robots'; document.head.appendChild(m); }
  m.content = 'noindex,nofollow';
  if (!sb) { root.innerHTML = note('الموقع لسه متظبطش.'); return; }
  const key = 'hk-edit-' + slug;

  const login = (msg = '') => {
    root.innerHTML = `<div class="adm login"><form class="panel cust-login" id="lf"><img src="/brand/gift.png" alt="" class="cl-gift"><h2>تعديل هديتك 🎁</h2>
      <p class="muted">اكتب كود التعديل اللي اتبعتلك مع اللينك</p>
      ${msg ? `<p class="errmsg">${esc(msg)}</p>` : ''}
      <label class="f"><span>كود التعديل</span><input name="code" dir="ltr" autocomplete="off" autocapitalize="off" required></label>
      <button class="abtn pri">دخول</button></form></div>`;
    root.querySelector('#lf').addEventListener('submit', async (e) => {
      e.preventDefault();
      const code = e.target.elements.code.value.trim();
      const { data, error } = await sb.rpc('edit_login', { p_slug: slug, p_code: code });
      if (error) return login('حصلت مشكلة، جرب تاني.');
      if (!data || !data.ok) return login(data && data.throttled ? 'محاولات كتير غلط. جرب بعد ١٠ دقايق.' : 'الكود غلط.');
      // الكود الدائم بيفضل محفوظ على الجهاز، العادي لحد ما تقفل الصفحة
      (data.forever ? localStorage : sessionStorage).setItem(key, data.token);
      start(data.token);
    });
  };

  const start = async (token) => {
    root.innerHTML = '<div class="adm login"><div class="spin" style="margin:auto"></div></div>';
    const { data: g, error } = await sb.rpc('edit_get', { p_token: token });
    if (error || !g) { sessionStorage.removeItem(key); localStorage.removeItem(key); return login(error ? 'الجلسة خلصت، ادخل تاني.' : ''); }
    const slot = async (kind) => {
      const { data, error: er } = await sb.rpc('edit_slot', { p_token: token, p_kind: kind });
      if (er) throw new Error(/limit/.test(er.message) ? 'وصلت للحد اليومي للرفع، جرب بكرة.' : 'الجلسة خلصت، ادخل تاني.');
      return data;
    };
    mountEditor(root, {
      template: g.template,
      content: g.content,
      title: g.title,
      songId: g.song_id,
      songs: g.songs,
      slug,
      publicUrl: `${location.origin}/g/${slug}`,
      mediaUrl,
      passcode: g.passcode || '',
      hasPasscode: !!g.has_passcode,
      async onSetPasscode(pass) {
        const { error: er } = await sb.rpc('edit_set_passcode', { p_token: token, p_pass: pass });
        if (er) throw new Error(/expired/.test(er.message) ? 'الجلسة خلصت، ادخل تاني.' : /long/.test(er.message) ? 'الباسورد طويل، خليه أقصر.' : 'تغيير الباسورد فشل');
      },
      async uploadImage(blob) {
        const path = await slot(blob.type === 'image/webp' ? 'webp' : 'jpg');
        const up = await sb.storage.from('gift-media').upload(path, blob, { contentType: blob.type });
        if (up.error) throw new Error('رفع الصورة فشل');
        return path;
      },
      async uploadSong(file) {
        const path = await slot('mp3');
        const up = await sb.storage.from('music').upload(path, file, { contentType: 'audio/mpeg' });
        if (up.error) throw new Error('رفع الأغنية فشل');
        const { data, error: er } = await sb.rpc('edit_add_song', { p_token: token, p_title: file.name.replace(/\.mp3$/i, ''), p_path: path, p_size: file.size });
        if (er) throw new Error(/limit/.test(er.message) ? 'أقصى 3 أغاني للهدية.' : 'حفظ الأغنية فشل');
        return { id: data, title: file.name.replace(/\.mp3$/i, ''), path, size: file.size, mine: true };
      },
      async onSave({ title, content, song_id }) {
        const { error: er } = await sb.rpc('edit_save', { p_token: token, p_title: title, p_content: content, p_song_id: song_id });
        if (er) throw new Error(/expired/.test(er.message) ? 'الجلسة خلصت، ادخل تاني.' : 'الحفظ فشل');
      },
      onExit() {
        sessionStorage.removeItem(key);
        localStorage.removeItem(key);
        root.innerHTML = `<div class="adm login"><div class="panel"><h2>خرجت ✓</h2><p><a class="abtn pri" href="/g/${esc(slug)}">شوف الهدية</a></p></div></div>`;
      },
    });
  };

  const t = sessionStorage.getItem(key) || localStorage.getItem(key);
  if (t) start(t); else login();
}
