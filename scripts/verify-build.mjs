#!/usr/bin/env node
// فحص بعد البناء: بيقرأ الملفات اللي طلعت فعلًا ويتأكد إنها بتشاور على مشروع سوبابيز المتوقع.
// لو الـbundle بيشاور على مشروع تاني — أو على أكتر من مشروع — بيوقع بـexit code 1.
//
// الاستخدام: node scripts/verify-build.mjs [mode] [dist]
//   mode: اسم ملف الـenv في الجذر بدون .env. (افتراضي: pages)
//   dist: مجلد البناء (افتراضي: dist)
//
// القيمة المتوقعة بتيجي من متغيرات البيئة لو موجودة، وإلا من .env.<mode>.

import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

const mode = process.argv[2] || 'pages';
const distDir = process.argv[3] || 'dist';
const envFile = join(process.cwd(), `.env.${mode}`);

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

const fileEnv = readEnvFile(envFile);
const expectedUrl = process.env.VITE_SUPABASE_URL || fileEnv.VITE_SUPABASE_URL;
const expectedKey = process.env.VITE_SUPABASE_ANON_KEY || fileEnv.VITE_SUPABASE_ANON_KEY;

const fail = (msg) => {
  console.error(`\n✗ فحص البناء فشل: ${msg}\n`);
  process.exit(1);
};

if (!expectedUrl || !expectedKey) {
  fail(`مفيش قيمة متوقعة (${envFile} مش موجود أو ناقص). مش هعدّي من غير ما أعرف المتوقع.`);
}

const refMatch = /^https:\/\/([a-z0-9]+)\.supabase\.co$/.exec(expectedUrl);
if (!refMatch) fail(`العنوان المتوقع مش عنوان مشروع سوبابيز: ${expectedUrl}`);
const expectedRef = refMatch[1];

if (!existsSync(distDir)) fail(`${distDir} مش موجود — ابنِ الأول.`);

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (extname(p) === '.js') out.push(p);
  }
  return out;
}

const files = walk(distDir);
if (!files.length) fail('مفيش أي ملف جافاسكريبت في البناء.');

const refs = new Map(); // ref -> [files]
let keySeen = false;
let urlSeen = false;

for (const f of files) {
  const text = readFileSync(f, 'utf8');
  if (text.includes(expectedKey)) keySeen = true;
  if (text.includes(expectedUrl)) urlSeen = true;
  for (const m of text.matchAll(/https:\/\/([a-z0-9]{10,})\.supabase\.co/g)) {
    const ref = m[1];
    if (!refs.has(ref)) refs.set(ref, []);
    const list = refs.get(ref);
    if (!list.includes(f)) list.push(f);
  }
}

console.log(`الملفات المبنية: ${files.length}`);
console.log(`المشروع المتوقع (${mode}): ${expectedRef}`);

if (refs.size === 0) fail('مفيش أي عنوان مشروع سوبابيز في البناء — الكود مش هيقدر يتكلم مع الداتابيز.');

if (refs.size > 1) {
  console.error('العناوين اللي لقيتها:');
  for (const [ref, list] of refs) console.error(`  - ${ref}  (${list.join(', ')})`);
  fail('البناء بيشاور على أكتر من مشروع سوبابيز.');
}

const [foundRef] = [...refs.keys()];
if (foundRef !== expectedRef) {
  fail(
    `البناء بيشاور على ${foundRef} والمتوقع ${expectedRef}.\n` +
      `  الملفات: ${refs.get(foundRef).join(', ')}\n` +
      `  متعملش رفع للملفات دي.`
  );
}

if (!keySeen) fail('المفتاح العلني المتوقع مش موجود في البناء (الـbundle فيه مفتاح تاني).');
if (!urlSeen) fail('عنوان المشروع المتوقع مش موجود كنص كامل في البناء.');

console.log(`✓ البناء بيشاور على ${foundRef} بس، ومفتاحه هو المتوقع.`);
