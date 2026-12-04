import { cleanSlug } from './_lib.js';
// يبدّل الـ manifest والأيقونة حسب الصفحة (أدمن / هدية / تعديل العميل) قبل ما المتصفح يقرأ الصفحة.
export const onRequest = async (ctx) => {
  const res = await ctx.next();
  const { pathname } = new URL(ctx.request.url);
  if (ctx.request.method !== 'GET' || !(res.headers.get('content-type') || '').includes('text/html')) return res;
  let m, cfg;
  if (/^\/admin\/?$/.test(pathname)) cfg = { man: '/pwa/admin', icon: 'admin', color: '#4a1531', title: 'Hikaya Admin | لوحة التحكم' };
  else if ((m = pathname.match(/^\/g\/([^/]+)\/admin\/?$/))) cfg = { man: `/pwa/edit/${encodeURIComponent(cleanSlug(m[1]))}`, icon: 'edit', color: '#ffc933', title: 'تعديل هديتي | حكاية' };
  else if ((m = pathname.match(/^\/g\/([^/]+)\/?$/))) cfg = { man: `/pwa/gift/${encodeURIComponent(cleanSlug(m[1]))}`, icon: 'gift', color: '#ff6fa1' };
  else return res;
  return new HTMLRewriter()
    .on('link[rel="manifest"]', { element: (e) => e.setAttribute('href', cfg.man) })
    .on('link[rel="apple-touch-icon"]', { element: (e) => e.setAttribute('href', `/icons/${cfg.icon}-180.png`) })
    .on('meta[name="theme-color"]', { element: (e) => e.setAttribute('content', cfg.color) })
    .on('title', { element: (e) => { if (cfg.title) e.setInnerContent(cfg.title); } })
    .transform(res);
};
