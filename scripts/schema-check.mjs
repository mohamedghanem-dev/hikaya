#!/usr/bin/env node
// فحص الـschema: بيقرأ ملفات الميجريشن في supabase/ ويطلع منها الأعمدة اللي الكود بيعتمد عليها،
// وبعدها بيسأل الداتابيز عنها.
//
// نتيجة الفحص واحدة من تلاتة:
//   ✓ موجود        — العمود اترجع من الداتابيز
//   ✗ ناقص         — الداتابيز قالت "column does not exist"  (exit 1)
//   ? مش متحقق     — مفيش وسيلة وصول للداتابيز (exit 2)
//
// "مش متحقق" مش نجاح. لو الفحص مش قادر يجري، بيطلع بـexit code غير صفر.
//
// المطلوب في البيئة (أي واحد من الاتنين):
//   SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY
//   SUPABASE_URL + SUPABASE_ANON_KEY + SUPABASE_ADMIN_EMAIL + SUPABASE_ADMIN_PASSWORD
// لو SUPABASE_URL مش موجود، بيتقرأ من .env.<mode> (افتراضي pages).

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const mode = process.argv[2] || 'pages';

/* ---------- ١) الأعمدة المتوقعة من الميجريشنز ---------- */

function parseMigrations(dir) {
  const expected = new Map(); // table -> Set(column)
  const add = (table, col) => {
    if (!expected.has(table)) expected.set(table, new Set());
    expected.get(table).add(col);
  };

  for (const name of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    const sql = readFileSync(join(dir, name), 'utf8');
    const lines = sql.split('\n');

    // create table if not exists public.x ( ... );
    for (let i = 0; i < lines.length; i++) {
      const m = /create\s+table\s+(?:if\s+not\s+exists\s+)?public\.([a-z_]+)\s*\(/i.exec(lines[i]);
      if (!m) continue;
      const table = m[1];
      let depth = 0;
      for (let j = i; j < lines.length; j++) {
        const line = lines[j].split('--')[0];
        depth += (line.match(/\(/g) || []).length - (line.match(/\)/g) || []).length;
        const col = /^\s*([a-z_][a-z0-9_]*)\s+[a-z]/i.exec(line);
        if (col && j > i) {
          const c = col[1].toLowerCase();
          if (!['constraint', 'primary', 'unique', 'check', 'foreign', 'like'].includes(c)) add(table, c);
        }
        if (depth <= 0) break;
      }
    }

    // alter table public.x add column if not exists y type
    for (const line of lines) {
      const m = /alter\s+table\s+(?:if\s+exists\s+)?public\.([a-z_]+)\s+add\s+column\s+(?:if\s+not\s+exists\s+)?([a-z_][a-z0-9_]*)/i.exec(line);
      if (m) add(m[1], m[2].toLowerCase());
    }
  }
  return expected;
}

/* ---------- ٢) الوصول للداتابيز ---------- */

function readEnvFile(path) {
  const out = {};
  if (!existsSync(path)) return out;
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (!m) continue;
    out[m[1]] = m[2].replace(/^["']|["']$/g, '').trim();
  }
  return out;
}

const fileEnv = readEnvFile(join(process.cwd(), `.env.${mode}`));
const url = process.env.SUPABASE_URL || fileEnv.VITE_SUPABASE_URL;
const anonKey = process.env.SUPABASE_ANON_KEY || fileEnv.VITE_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const adminEmail = process.env.SUPABASE_ADMIN_EMAIL;
const adminPassword = process.env.SUPABASE_ADMIN_PASSWORD;

const expected = parseMigrations(join(process.cwd(), 'supabase'));
const total = [...expected.values()].reduce((n, s) => n + s.size, 0);
console.log(`الميجريشنز بتقول ${total} عمود في ${expected.size} جدول.`);

function unverified(reason) {
  console.log(`\n? مش متحقق: ${reason}`);
  console.log('  الفحص محتاج وصول للداتابيز. مش هعدّي من غير فحص.');
  process.exit(2);
}

if (!url) unverified('مفيش SUPABASE_URL (ولا .env.' + mode + ').');

let authKey = serviceKey || anonKey;
let bearer = serviceKey || anonKey;

if (!authKey) unverified('مفيش مفتاح (service role ولا anon).');

if (!serviceKey) {
  if (!adminEmail || !adminPassword) {
    unverified('مفيش service role key ولا بيانات حساب أدمن، فالقراءة من الجداول المحمية مش ممكنة.');
  }
  const res = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: anonKey, 'content-type': 'application/json' },
    body: JSON.stringify({ email: adminEmail, password: adminPassword }),
  });
  if (!res.ok) unverified(`تسجيل دخول الأدمن فشل (HTTP ${res.status}).`);
  const j = await res.json();
  bearer = j.access_token;
  if (!bearer) unverified('تسجيل دخول الأدمن مرجعش access token.');
}

/* ---------- ٣) السؤال ---------- */

const head = (sel) => ({
  apikey: authKey,
  Authorization: `Bearer ${bearer}`,
  Accept: 'application/json',
  Prefer: 'count=none',
});

let missing = 0;
let unverifiedTables = 0;
let checked = 0;

for (const [table, cols] of expected) {
  const list = [...cols];
  const all = await fetch(`${url}/rest/v1/${table}?select=${list.join(',')}&limit=1`, { headers: head() });

  if (all.ok) {
    checked += list.length;
    console.log(`✓ ${table}: ${list.length} عمود موجود`);
    continue;
  }

  const body = await all.text();
  if (all.status !== 400) {
    console.log(`? ${table}: الداتابيز ردّت ${all.status} — مش قادر أحكم (${body.slice(0, 120)})`);
    unverifiedTables += 1;
    continue;
  }

  // فيه عمود ناقص — نسأل عمود عمود عشان نعرف هو مين بالظبط
  const gone = [];
  for (const col of list) {
    const r = await fetch(`${url}/rest/v1/${table}?select=${col}&limit=1`, { headers: head() });
    if (r.ok) {
      checked += 1;
    } else {
      const t = await r.text();
      if (/does not exist|undefined column/i.test(t)) gone.push(col);
      else {
        console.log(`? ${table}.${col}: ردّ ${r.status} — ${t.slice(0, 100)}`);
        unverifiedTables += 1;
      }
    }
  }
  if (gone.length) {
    missing += gone.length;
    console.log(`✗ ${table}: ناقص ${gone.join(', ')}`);
  } else {
    console.log(`? ${table}: الرد 400 بس مفيش عمود اتأكد إنه ناقص — راجع الرد: ${body.slice(0, 120)}`);
    unverifiedTables += 1;
  }
}

console.log('');
if (missing) {
  console.log(`✗ ناقص ${missing} عمود من ${total}${unverifiedTables ? `، وكمان ${unverifiedTables} جدول مش متحقق` : ''}.`);
  process.exit(1);
}
if (unverifiedTables) {
  console.log(`? ${checked}/${total} عمود اتأكد، و${unverifiedTables} جدول مش متحقق — الفحص مش كامل، ومش هعدّي كإنه نجح.`);
  console.log('  لو محتاج تغطيتهم: استخدم SUPABASE_SERVICE_ROLE_KEY (من الـvault، مش من الريبو).');
  process.exit(2);
}
console.log(`✓ كل الأعمدة اللي الكود محتاجها موجودة (${checked}/${total}).`);
