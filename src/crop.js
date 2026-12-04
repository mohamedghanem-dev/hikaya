// قص الصور قبل الرفع: اختيار الجزء المطلوب من الصورة (سحب + تقريب + تدوير + نسب أبعاد)
// بترجع { blob } لو اتقصّت، أو 'original' لو المستخدم اختار الصورة كلها، أو null لو ألغى
import './crop.css';

const $ = (s, r = document) => r.querySelector(s);

const ASPECTS = [
  { k: 0, label: 'أصلية' },
  { k: 1, label: 'مربع' },
  { k: 4 / 3, label: '4:3' },
  { k: 3 / 4, label: '3:4' },
  { k: 16 / 9, label: '16:9' },
];

const loadImg = (file) => new Promise((res, rej) => {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => res({ img, url });
  img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('مقدرتش أفتح الصورة دي')); };
  img.src = url;
});

// يرسم المصدر (بعد التدوير) على كانفس ويرجعه
const rotatedSource = (img, rot) => {
  const c = document.createElement('canvas');
  const w = img.naturalWidth, h = img.naturalHeight;
  const swap = rot % 180 !== 0;
  c.width = swap ? h : w;
  c.height = swap ? w : h;
  const ctx = c.getContext('2d');
  ctx.translate(c.width / 2, c.height / 2);
  ctx.rotate((rot * Math.PI) / 180);
  ctx.drawImage(img, -w / 2, -h / 2);
  return c;
};

export async function cropImage(file, { title = 'قص الصورة', aspect = null, index = 0, count = 0 } = {}) {
  let img, url;
  try { ({ img, url } = await loadImg(file)); } catch (e) { throw e; }

  return new Promise((resolve) => {
    let rot = 0;
    let src = rotatedSource(img, 0);      // المصدر الحالي (كانفس)
    let iw = src.width, ih = src.height;  // أبعاده
    let asp = aspect || iw / ih;          // نسبة الأبعاد الحالية للإطار
    let s = 1, dx = 0, dy = 0;            // المقياس والإزاحة (مركز الصورة بالنسبة لمركز المسرح)
    let done = false;

    const wrap = document.createElement('div');
    wrap.className = 'crp';
    wrap.innerHTML = `
      <div class="crp-box" role="dialog" aria-modal="true" aria-label="${title}">
        <div class="crp-head">
          <b>${title}${count > 1 ? ` <span class="crp-count">${index} من ${count}</span>` : ''}</b>
          <button type="button" class="crp-x" aria-label="إلغاء">✕</button>
        </div>
        <div class="crp-stage">
          <img class="crp-img" alt="" draggable="false">
          <div class="crp-win"><i></i><i></i><i></i><i></i></div>
        </div>
        <div class="crp-tools">
          <button type="button" class="crp-btn" id="crprot">⟳ تدوير</button>
          <span class="crp-zoom"><button type="button" class="crp-btn" id="crzout">−</button>
            <input type="range" id="crz" min="100" max="800" value="100" dir="ltr">
            <button type="button" class="crp-btn" id="crzin">+</button></span>
        </div>
        ${aspect ? '' : `<div class="crp-aspects" id="cras">${ASPECTS.map((a, i) => `<button type="button" class="crp-chip${i === 0 ? ' on' : ''}" data-k="${a.k}">${a.label}</button>`).join('')}</div>`}
        <div class="crp-acts">
          <button type="button" class="crp-btn pri" id="crok">قص واستخدم ✓</button>
          <button type="button" class="crp-btn" id="crfull">الصورة كلها</button>
          <button type="button" class="crp-btn dng" id="crcancel">إلغاء</button>
        </div>
      </div>`;
    document.body.appendChild(wrap);
    document.body.style.overflow = 'hidden';

    const stage = $('.crp-stage', wrap);
    const pic = $('.crp-img', wrap);
    const win = $('.crp-win', wrap);
    const zr = $('#crz', wrap);
    pic.src = url;

    const finish = (val) => {
      if (done) return;
      done = true;
      window.removeEventListener('resize', layout);
      document.body.style.overflow = '';
      wrap.remove();
      URL.revokeObjectURL(url);
      resolve(val);
    };

    const coverScale = () => {
      const ww = win.clientWidth, wh = win.clientHeight;
      return Math.max(ww / iw, wh / ih);
    };

    const clamp = () => {
      const ww = win.clientWidth, wh = win.clientHeight;
      const mx = Math.max(0, (iw * s - ww) / 2), my = Math.max(0, (ih * s - wh) / 2);
      dx = Math.min(mx, Math.max(-mx, dx));
      dy = Math.min(my, Math.max(-my, dy));
    };

    const draw = () => {
      clamp();
      pic.style.width = iw * s + 'px';
      pic.style.height = ih * s + 'px';
      // مركز المسرح + الإزاحة
      pic.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      zr.value = Math.round((s / coverScale()) * 100);
    };

    function layout() {
      const Sw = stage.clientWidth, Sh = stage.clientHeight;
      let ww = Math.min(Sw - 28, (Sh - 28) * asp);
      let wh = ww / asp;
      win.style.width = ww + 'px';
      win.style.height = wh + 'px';
      const min = coverScale();
      if (s < min) s = min;
      draw();
    }

    const setAspect = (a, chip) => {
      asp = a || iw / ih;
      $$('.crp-chip', wrap).forEach((c) => c.classList.toggle('on', c === chip));
      s = 1; dx = 0; dy = 0;
      layout();
      s = coverScale();
      draw();
    };
    const $$ = (sel, r) => [...r.querySelectorAll(sel)];

    // ---------- سحب وتقريب ----------
    const pts = new Map();
    let pinch = null;
    const stagePos = (e) => {
      const r = stage.getBoundingClientRect();
      return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 };
    };
    const zoomAt = (p, ns) => {
      const min = coverScale(), max = min * 8;
      ns = Math.min(max, Math.max(min, ns));
      dx = p.x - ((p.x - dx) * ns) / s;
      dy = p.y - ((p.y - dy) * ns) / s;
      s = ns;
      draw();
    };

    stage.addEventListener('pointerdown', (e) => {
      stage.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, stagePos(e));
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s, dx, dy, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
      }
    });
    stage.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId)) return;
      const p = stagePos(e);
      const prev = pts.get(e.pointerId);
      pts.set(e.pointerId, p);
      if (pts.size === 1) {
        dx += p.x - prev.x;
        dy += p.y - prev.y;
        draw();
      } else if (pts.size === 2 && pinch) {
        const [a, b] = [...pts.values()];
        const nd = Math.hypot(a.x - b.x, a.y - b.y);
        const nmx = (a.x + b.x) / 2, nmy = (a.y + b.y) / 2;
        const min = coverScale(), max = min * 8;
        const ns = Math.min(max, Math.max(min, pinch.s * (nd / pinch.d)));
        // ثبّت نقطة منتصف الضغطة الأولى، وبعدين حرّك مع المنتصف
        dx = pinch.mx - ((pinch.mx - pinch.dx) * ns) / pinch.s + (nmx - pinch.mx);
        dy = pinch.my - ((pinch.my - pinch.dy) * ns) / pinch.s + (nmy - pinch.my);
        s = ns;
        draw();
      }
    });
    const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; };
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
    stage.addEventListener('wheel', (e) => {
      e.preventDefault();
      zoomAt(stagePos(e), s * (e.deltaY < 0 ? 1.12 : 1 / 1.12));
    }, { passive: false });

    zr.addEventListener('input', () => {
      const min = coverScale();
      s = min * (zr.value / 100);
      draw();
    });
    $('#crzin', wrap).addEventListener('click', () => zoomAt({ x: 0, y: 0 }, s * 1.2));
    $('#crzout', wrap).addEventListener('click', () => zoomAt({ x: 0, y: 0 }, s / 1.2));
    $('#crprot', wrap).addEventListener('click', () => {
      rot = (rot + 90) % 360;
      src = rotatedSource(img, rot);
      iw = src.width; ih = src.height;
      if (!aspect && asp) {
        // خلّي نسبة "أصلية" تتبع الصورة بعد التدوير
        const cur = $$('.crp-chip', wrap).find((c) => c.classList.contains('on'));
        if (cur && +cur.dataset.k === 0) asp = iw / ih;
      }
      s = 1; dx = 0; dy = 0;
      layout();
      s = coverScale();
      draw();
    });
    if (!aspect) {
      $('#cras', wrap).addEventListener('click', (e) => {
        const chip = e.target.closest('.crp-chip');
        if (!chip) return;
        setAspect(+chip.dataset.k || 0, chip);
      });
    }

    // ---------- النتيجة ----------
    $('#crok', wrap).addEventListener('click', () => {
      const ww = win.clientWidth, wh = win.clientHeight;
      const srcX = iw / 2 - (ww / 2 + dx) / s;
      const srcY = ih / 2 - (wh / 2 + dy) / s;
      const srcW = ww / s, srcH = wh / s;
      const k = Math.min(1, 2048 / Math.max(srcW, srcH));
      const out = document.createElement('canvas');
      out.width = Math.max(1, Math.round(srcW * k));
      out.height = Math.max(1, Math.round(srcH * k));
      out.getContext('2d').drawImage(src, srcX, srcY, srcW, srcH, 0, 0, out.width, out.height);
      out.toBlob((b) => {
        if (b) finish({ blob: b });
        else finish('original'); // لو الكانفس فشل، استخدم الأصلية بدل ما نضيّع الصورة
      }, 'image/png');
    });
    $('#crfull', wrap).addEventListener('click', () => finish('original'));
    $('#crcancel', wrap).addEventListener('click', () => finish(null));
    $('.crp-x', wrap).addEventListener('click', () => finish(null));
    wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape') finish(null); });

    window.addEventListener('resize', layout);
    layout();
    s = coverScale();
    draw();
  });
}
