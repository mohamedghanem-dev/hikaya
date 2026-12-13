import { createClient } from '@supabase/supabase-js';
import { DEFAULT_SETTINGS, DEFAULT_TEMPLATES } from './data.js';

// الـ anon key عام بطبيعته (الحماية من RLS في قاعدة البيانات) — ينفع يتحط هنا
// مفيش قيمة افتراضية هنا بالقصد. مشروع الداتابيز بيتحدد وقت البناء من .env.<mode>
// والبناء بيفشل لو المتغير مش موجود (vite.config.js). أي قيمة افتراضية هنا معناها إن
// بناء ناسي المتغير بيشاور على داتابيز تانية في صمت — ده اللي حصل في ١٣ ديسمبر ٢٠٢٦.
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const sb = url && key ? createClient(url, key) : null;

export function mediaUrl(bucket, path) {
  if (!sb || !path) return '';
  if (/^(https?:|\/)/i.test(path)) return path;
  return sb.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

export async function loadSettings() {
  const out = { ...DEFAULT_SETTINGS };
  if (!sb) return out;
  try {
    const { data, error } = await sb.from('settings').select('key,value');
    if (!error && data) data.forEach((r) => { out[r.key] = r.value ?? ''; });
  } catch (_) { /* نكمل بالافتراضي */ }
  return out;
}

export async function loadTemplates() {
  if (!sb) return DEFAULT_TEMPLATES;
  try {
    const { data, error } = await sb.from('templates').select('*').eq('is_active', true).order('sort');
    if (!error && data && data.length) return data;
  } catch (_) { /* نكمل بالافتراضي */ }
  return DEFAULT_TEMPLATES;
}
