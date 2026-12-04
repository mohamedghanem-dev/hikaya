// ضغط الصور: webp صغيرة (غالبًا 15-45KB) قبل الرفع
export async function toWebp(file, { maxSide = 1080, targetKB = 45, minSide = 420 } = {}) {
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (_) { bmp = await createImageBitmap(file); }
  const target = targetKB * 1024;
  let side = maxSide;
  let best = null;
  const draw = (s) => {
    const k = Math.min(1, s / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * k));
    c.height = Math.max(1, Math.round(bmp.height * k));
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return c;
  };
  const enc = (c, type, q) => new Promise((r) => c.toBlob(r, type, q));
  for (let round = 0; round < 6; round++) {
    const c = draw(side);
    for (const q of [0.82, 0.7, 0.58, 0.46, 0.36]) {
      let b = await enc(c, 'image/webp', q);
      if (!b || b.type !== 'image/webp') b = await enc(c, 'image/jpeg', q); // متصفحات قديمة من غير webp
      if (!b) continue;
      if (!best || b.size < best.size) best = b;
      if (b.size <= target) return b;
    }
    if (side <= minSide) break;
    side = Math.max(minSide, Math.round(side * 0.8));
  }
  if (!best) throw new Error('مقدرتش أجهز الصورة');
  return best;
}
export const extOf = (blob) => (blob.type === 'image/webp' ? 'webp' : 'jpg');
export const kb = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB');
