export const cleanSlug = (s) => decodeURIComponent(String(s || '')).toLowerCase().replace(/[^a-z0-9_\-\u0600-\u06ff]/g, '').slice(0, 60);
export const icons = (p) => [
  { src: `/icons/${p}-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
  { src: `/icons/${p}-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
  { src: `/icons/${p}-maskable-192.png`, sizes: '192x192', type: 'image/png', purpose: 'maskable' },
  { src: `/icons/${p}-maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
];
export const manifest = (o) => new Response(JSON.stringify({ lang: 'ar', dir: 'rtl', display: 'standalone', ...o }), {
  headers: { 'content-type': 'application/manifest+json; charset=utf-8', 'cache-control': 'no-cache' },
});
