#!/usr/bin/env node
// إثبات إن الفحوصات بتوقع فعلًا، مش بس موجودة.
// بيكسر الحاجات على قصد وبنتأكد إن كل كسرة بتطلع بـexit code غير صفر.
//
//   node scripts/selftest.mjs

import { spawnSync } from 'node:child_process';

// اسم الموقع اللي بنختبره (بيطابق اسم ملف .env.<mode>)
const MODE = process.argv[2] || 'pages';

const cleanEnv = (over = {}) => {
  const e = { ...process.env };
  delete e.VITE_SUPABASE_URL;
  delete e.VITE_SUPABASE_ANON_KEY;
  return { ...e, ...over };
};

const run = (cmd, args, env = {}) => {
  const r = spawnSync(cmd, args, { encoding: 'utf8', env: cleanEnv(env) });
  return { code: r.status, out: `${r.stdout || ''}${r.stderr || ''}` };
};

const results = [];
const check = (name, ok, detail) => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
  if (!ok) console.log(`      ${detail.split('\n').filter(Boolean).slice(0, 6).join('\n      ')}`);
};

// ١) بناء من غير ما يعرف المشروع لازم يفشل
{
  const r = run('npx', ['vite', 'build']);
  check(
    'بناء بدون هدف بيفشل',
    r.code !== 0 && /VITE_SUPABASE_URL|مش عارف الموقع/.test(r.out),
    `exit=${r.code}\n${r.out}`
  );
}

// ٢) بناء بهدف غلط لازم يعدي البناء ويفشل في الفحص
{
  const r = run('npx', ['vite', 'build', '--mode', MODE], {
    VITE_SUPABASE_URL: 'https://esqychmfpaioszseryuw.supabase.co',
    VITE_SUPABASE_ANON_KEY: 'sb_publishable_wrong_target_for_test',
  });
  const v = run('node', ['scripts/verify-build.mjs', MODE, 'dist']);
  check(
    'بناء على مشروع غلط بيفشل في الفحص',
    r.code === 0 && v.code !== 0 && /المتوقع|بيشاور على/.test(v.out),
    `build exit=${r.code}\nverify exit=${v.code}\n${v.out}`
  );
}

// ٣) البناء الصح لازم يعدي
{
  const r = run('npx', ['vite', 'build', '--mode', MODE]);
  const v = run('node', ['scripts/verify-build.mjs', MODE, 'dist']);
  check(
    'البناء الصح بيعدي الفحص',
    r.code === 0 && v.code === 0 && /بيشاور على/.test(v.out),
    `build exit=${r.code}\nverify exit=${v.code}\n${v.out}`
  );
}

// ٤) فحص الـschema من غير وصول للداتابيز لازم يقول "مش متحقق" ويفشل، مش يعدي
{
  const env = cleanEnv();
  delete env.SUPABASE_URL;
  delete env.SUPABASE_SERVICE_ROLE_KEY;
  delete env.SUPABASE_ADMIN_EMAIL;
  delete env.SUPABASE_ADMIN_PASSWORD;
  const r = spawnSync('node', ['scripts/schema-check.mjs', MODE], { encoding: 'utf8', env });
  const out = `${r.stdout || ''}${r.stderr || ''}`;
  check(
    'فحص الـschema من غير وصول = مش متحقق (exit 2)',
    r.status === 2 && /مش متحقق/.test(out),
    `exit=${r.status}\n${out}`
  );
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} عدّوا`);
process.exit(failed.length ? 1 : 0);
