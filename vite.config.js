import { defineConfig, loadEnv } from 'vite';

// الموقع بيتبني لموقع معيّن، وكل موقع ليه مشروع سوبابيز لوحده.
// ممنوع البناء يعدّي من غير ما يعرف هو بيتبني لمين، وممنوع يكون فيه عنوان افتراضي في الكود.
const REQUIRED = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY'];

const REF = /^https:\/\/([a-z0-9]+)\.supabase\.co$/;

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');

  if (command === 'build') {
    const missing = REQUIRED.filter((k) => !env[k]);
    if (missing.length) {
      throw new Error(
        `\nالبناء اتوقف: مش عارف الموقع ده بيشتغل على أنهي مشروع سوبابيز (${missing.join(', ')} ناقص).\n` +
          `الموقعين بيشاوروا على داتابيزين مختلفين، فمفيش قيمة افتراضية تنفع.\n` +
          `استخدم: npm run build:pages  (بيقرأ .env.pages)\n`
      );
    }

    const m = REF.exec(env.VITE_SUPABASE_URL);
    if (!m) {
      throw new Error(
        `\nالبناء اتوقف: VITE_SUPABASE_URL مش عنوان مشروع سوبابيز صالح (${env.VITE_SUPABASE_URL}).\n`
      );
    }

    const placeholder = REQUIRED.filter((k) => /YOUR|example|changeme|xxx/i.test(env[k]));
    if (placeholder.length) {
      throw new Error(`\nالبناء اتوقف: ${placeholder.join(', ')} لسه قيمته مؤقتة.\n`);
    }
  }

  return {};
});
