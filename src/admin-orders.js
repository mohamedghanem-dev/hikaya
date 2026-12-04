// تبويب العملاء والطلبات في لوحة التحكم
import { sb } from './supabase.js';
import { esc } from './render.js';
import { whatsappLink } from './data.js';

const STATUS = { new: 'جديد', in_progress: 'شغال', delivered: 'اتسلم', canceled: 'ملغي' };
const SOURCE = { site: 'الموقع', whatsapp: 'واتساب', instagram: 'انستجرام', tiktok: 'تيك توك', admin: 'يدوي' };
const opts = (o, cur) => Object.entries(o).map(([k, v]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${v}</option>`).join('');
const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

export async function tabOrders(el, { toast, fail }) {
  el.innerHTML = '<div class="panel"><div class="spin"></div></div>';
  const [o, t] = await Promise.all([
    sb.from('orders').select('*').order('created_at', { ascending: false }).limit(500),
    sb.from('templates').select('key,name').order('sort'),
  ]);
  if (o.error) {
    el.innerHTML = `<div class="panel"><h2>العملاء والطلبات</h2><p>جدول الطلبات لسه متعملش. شغّل ملف supabase/orders.sql (أو setup.sql) في Supabase SQL Editor وبعدها افتح التبويب ده تاني.</p></div>`;
    return fail(o.error);
  }
  const rows = o.data;
  const templates = t.data || [];
  let filter = 'all';
  const paidSum = rows.filter((r) => r.paid && r.status !== 'canceled').reduce((a, r) => a + Number(r.price || 0), 0);
  const fresh = rows.filter((r) => r.status === 'new').length;

  const draw = () => {
    const shown = filter === 'all' ? rows : rows.filter((r) => r.status === filter);
    el.innerHTML = `<div class="panel"><div class="bar2"><h2>العملاء والطلبات</h2>
      <div><button class="abtn pri" id="addo">+ طلب جديد</button> <button class="abtn" id="csv">تصدير CSV</button></div></div>
      <p class="muted">${rows.length} طلب · ${fresh} جديد · المدفوع: ${paidSum} جنيه</p>
      <div class="chips" style="margin:8px 0">${[['all', 'الكل'], ...Object.entries(STATUS)].map(([k, l]) => `<button class="chip ${k === filter ? 'on' : ''}" data-f="${k}">${l}</button>`).join('')}</div>
      <div class="list">${shown.length ? shown.map((r) => `<div class="row" data-id="${r.id}">
        <div class="grow"><b>${esc(r.name || 'بدون اسم')}</b><small class="muted" dir="ltr">${esc(r.phone)} · ${esc(r.template_key || '—')} · ${esc(SOURCE[r.source] || r.source)} · ${new Date(r.created_at).toLocaleDateString('ar-EG-u-nu-latn')}</small></div>
        <span class="pill ${r.status === 'delivered' ? 'published' : r.status === 'canceled' ? '' : 'draft'}">${STATUS[r.status]}</span>
        ${r.paid ? '<span class="pill published">مدفوع</span>' : ''}
        ${r.price != null ? `<b>${Number(r.price)} ج</b>` : ''}
        ${whatsappLink(r.phone.replace(/^0/, '20'), '') ? `<a class="abtn sm" target="_blank" rel="noopener" href="${esc(whatsappLink(r.phone.replace(/^0/, '20'), 'أهلاً ' + (r.name || '') + '، معاك حكاية'))}">واتساب</a>` : ''}
        <button class="abtn sm edit">تعديل</button><button class="abtn sm danger del">حذف</button></div>`).join('') : '<p class="muted">مفيش طلبات هنا.</p>'}</div></div>`;
    el.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => { filter = b.dataset.f; draw(); }));
    el.querySelector('#addo').addEventListener('click', () => editor(null));
    el.querySelector('#csv').addEventListener('click', () => {
      const head = ['الاسم', 'الموبايل', 'الديزاين', 'المناسبة', 'السعر', 'مدفوع', 'الحالة', 'المصدر', 'التسليم', 'ملاحظات', 'التاريخ'];
      const lines = rows.map((r) => [r.name, r.phone, r.template_key, r.occasion, r.price ?? '', r.paid ? 'نعم' : 'لا', STATUS[r.status], SOURCE[r.source], r.due_date || '', r.notes, r.created_at].map(csvCell).join(','));
      const url = URL.createObjectURL(new Blob(['\ufeff' + [head.map(csvCell).join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' }));
      const a = document.createElement('a'); a.href = url; a.download = 'hikaya-orders.csv'; a.click(); URL.revokeObjectURL(url);
    });
    el.querySelector('.list').addEventListener('click', async (e) => {
      const row = e.target.closest('.row');
      if (!row) return;
      const r = rows.find((x) => x.id === row.dataset.id);
      if (e.target.closest('.edit')) editor(r);
      if (e.target.closest('.del')) {
        if (!confirm('تحذف الطلب ده؟')) return;
        const { error } = await sb.from('orders').delete().eq('id', r.id);
        error ? fail(error) : tabOrders(el, { toast, fail });
      }
    });
  };

  const editor = (r) => {
    el.innerHTML = `<form class="panel" id="of"><div class="bar2"><h2>${r ? 'تعديل طلب' : 'طلب جديد'}</h2><button type="button" class="abtn" id="back">رجوع</button></div>
      <label class="f"><span>الاسم</span><input name="name" value="${esc(r ? r.name : '')}" maxlength="60"></label>
      <label class="f"><span>الموبايل</span><input name="phone" dir="ltr" value="${esc(r ? r.phone : '')}" maxlength="20"></label>
      <label class="f"><span>الديزاين</span><select name="template_key"><option value="">—</option>${templates.map((x) => `<option value="${esc(x.key)}" ${r && r.template_key === x.key ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
      <label class="f"><span>المناسبة</span><input name="occasion" value="${esc(r ? r.occasion : '')}" maxlength="60"></label>
      <label class="f"><span>السعر (جنيه)</span><input name="price" type="number" min="0" step="1" value="${r && r.price != null ? Number(r.price) : ''}"></label>
      <label class="f"><span>الحالة</span><select name="status">${opts(STATUS, r ? r.status : 'new')}</select></label>
      <label class="f"><span>المصدر</span><select name="source">${opts(SOURCE, r ? r.source : 'admin')}</select></label>
      <label class="f"><span>ميعاد التسليم</span><input name="due_date" type="date" value="${esc(r && r.due_date ? r.due_date : '')}"></label>
      <label class="f"><span><input type="checkbox" name="paid" ${r && r.paid ? 'checked' : ''}> اتدفع</span></label>
      <label class="f"><span>ملاحظات</span><textarea name="notes" rows="3" maxlength="1000">${esc(r ? r.notes : '')}</textarea></label>
      <button class="abtn pri">حفظ</button></form>`;
    el.querySelector('#back').addEventListener('click', () => tabOrders(el, { toast, fail }));
    el.querySelector('#of').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target.elements;
      const row = {
        name: f.name.value.trim(), phone: f.phone.value.trim(), template_key: f.template_key.value, occasion: f.occasion.value.trim(),
        price: f.price.value === '' ? null : Number(f.price.value), status: f.status.value, source: f.source.value,
        due_date: f.due_date.value || null, paid: f.paid.checked, notes: f.notes.value.trim(),
      };
      const { error } = r ? await sb.from('orders').update(row).eq('id', r.id) : await sb.from('orders').insert(row);
      error ? fail(error) : (toast('اتحفظ ✓'), tabOrders(el, { toast, fail }));
    });
  };
  draw();
}
