// سلوكيات صفحة الهدية (عدادات، كتابة، لعبة، ديكور، مشغل أغاني)
import { parseDate } from './render.js';

const DECO = {
  hearts: ['💗', '💖', '💕'],
  butterflies: ['🦋', '💜', '✨'],
  flowers: ['🌸', '🌷', '🌼'],
  stars: ['✨', '⭐', '💫'],
  confetti: ['🎉', '🎈', '✨', '🎊'],
  balloons: ['🎈', '🎀', '✨'],
  petals: ['🌹', '🥀', '🌸'],
};

const set = (el, k, v) => {
  const n = el.querySelector(`[data-k="${k}"]`);
  if (n) n.textContent = String(v);
};

function tickClock(el, diffMs) {
  const s = Math.max(0, Math.floor(diffMs / 1000));
  set(el, 'd', Math.floor(s / 86400));
  set(el, 'h', Math.floor((s % 86400) / 3600));
  set(el, 'm', Math.floor((s % 3600) / 60));
  set(el, 's', s % 60);
}

function floaty(layer, chars, burst) {
  const n = document.createElement('span');
  n.className = 'floaty' + (burst ? ' burst' : '');
  n.textContent = chars[Math.floor(Math.random() * chars.length)];
  n.style.left = Math.random() * 100 + '%';
  n.style.fontSize = 14 + Math.random() * 18 + 'px';
  n.style.animationDuration = (burst ? 2.2 : 7 + Math.random() * 6) + 's';
  layer.appendChild(n);
  n.addEventListener('animationend', () => n.remove());
}

export function initGift(root, opts = {}) {
  const gift = root.querySelector('.gift');
  if (!gift) return {};
  window.hkStop && window.hkStop();
  let dead = false;
  const timers = [];
  const every = (fn, ms) => timers.push(setInterval(fn, ms));

  // عدادات
  const clocks = [...gift.querySelectorAll('.clock')];
  const update = () => {
    const now = Date.now();
    clocks.forEach((c) => {
      if (c.dataset.since) {
        const d = parseDate(c.dataset.since);
        if (d) tickClock(c, now - d.getTime());
      } else if (c.dataset.until) {
        const d = parseDate(c.dataset.until);
        if (!d) return;
        const diff = d.getTime() - now;
        tickClock(c, diff);
        const sec = c.closest('.countdown');
        const nowEl = sec && sec.querySelector('.now');
        if (nowEl) nowEl.hidden = diff > 0;
      }
    });
  };
  update();
  every(update, 1000);

  // ظهور تدريجي + كتابة الرسالة
  const typed = [...gift.querySelectorAll('[data-typewriter]')];
  const startType = (el) => {
    if (el.dataset.started) return;
    el.dataset.started = '1';
    const text = el.dataset.typewriter || '';
    let i = 0;
    const step = () => {
      el.textContent = text.slice(0, ++i);
      if (i < text.length) setTimeout(step, 38);
    };
    step();
  };
  const secs = [...gift.querySelectorAll('.sec')];
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add('in');
          const t = e.target.querySelector('[data-typewriter]');
          if (t) startType(t);
          const ch = e.target.querySelector('[data-chat]');
          if (ch) [...ch.children].forEach((m, i) => setTimeout(() => m.classList.add('show'), 700 * (i + 1)));
          io.unobserve(e.target);
        }),
      { threshold: 0.2 }
    );
    secs.forEach((s) => io.observe(s));
  } else {
    secs.forEach((s) => s.classList.add('in'));
    typed.forEach(startType);
    gift.querySelectorAll('.msg').forEach((m) => m.classList.add('show'));
  }

  // ديكور طايِر
  const layer = gift.querySelector('.deco-layer');
  const chars = DECO[gift.dataset.deco];
  if (layer && chars) {
    for (let i = 0; i < 5; i++) setTimeout(() => floaty(layer, chars), i * 400);
    every(() => !document.hidden && floaty(layer, chars), 1300);
  }

  // لعبة "بتحبيني؟"
  const game = gift.querySelector('[data-game]');
  if (game) {
    const yes = game.querySelector('[data-yes]');
    const no = game.querySelector('[data-no]');
    let tries = 0;
    const run = (e) => {
      e.preventDefault();
      tries++;
      const rx = (Math.random() - 0.5) * 220;
      const ry = (Math.random() - 0.5) * 120;
      no.style.transform = `translate(${rx}px, ${ry}px) scale(${Math.max(0.5, 1 - tries * 0.08)})`;
    };
    ['pointerenter', 'touchstart', 'click'].forEach((ev) => no.addEventListener(ev, run, { passive: false }));
    yes.addEventListener('click', () => {
      game.querySelector('.game-btns').hidden = true;
      const after = game.querySelector('.after');
      after.textContent = game.dataset.after || '💜';
      after.hidden = false;
      if (layer) for (let i = 0; i < 22; i++) setTimeout(() => floaty(layer, ['💜', '💗', '💖'], true), i * 70);
    });
  }

  const burst = (chars, n = 22) => layer && Array.from({ length: n }, (_, i) => setTimeout(() => floaty(layer, chars, true), i * 70));

  // كروت بتتقلب + ظرف الرسالة + الشموع
  gift.addEventListener('click', (e) => {
    const flip = e.target.closest('.flip');
    if (flip) flip.classList.toggle('on');
    const env = e.target.closest('[data-env]');
    if (env) {
      const paper = env.nextElementSibling;
      env.hidden = true;
      paper.hidden = false;
      paper.classList.add('open');
      const t = paper.querySelector('[data-tw]');
      t.dataset.typewriter = t.dataset.tw;
      startType(t);
    }
    const blow = e.target.closest('[data-blow]');
    if (blow) {
      const sec = blow.closest('.candles');
      sec.querySelectorAll('.flames i').forEach((f, i) => setTimeout(() => f.classList.add('out'), i * 220));
      blow.hidden = true;
      setTimeout(() => {
        sec.querySelector('.after').hidden = false;
        burst(DECO.confetti, 30);
      }, 1200);
    }
  });

  // كارت الكشط
  gift.querySelectorAll('.sc-box').forEach((box) => {
    const cv = box.querySelector('canvas');
    const { width: w, height: h } = box.getBoundingClientRect();
    if (!w) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = w * dpr;
    cv.height = h * dpr;
    const x = cv.getContext('2d');
    x.scale(dpr, dpr);
    const cs = getComputedStyle(box);
    const g = x.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, cs.getPropertyValue('--accent').trim() || '#ec4c8a');
    g.addColorStop(1, cs.getPropertyValue('--accent2').trim() || '#ffb3cd');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,.85)';
    x.font = '700 18px Cairo, sans-serif';
    x.textAlign = 'center';
    x.fillText('✨ إمسح هنا ✨', w / 2, h / 2 + 6);
    let down = false, moves = 0, done = false;
    const scratch = (e) => {
      if (!down || done) return;
      const r = cv.getBoundingClientRect();
      x.globalCompositeOperation = 'destination-out';
      x.beginPath();
      x.arc(e.clientX - r.left, e.clientY - r.top, 24, 0, 7);
      x.fill();
      if (++moves % 10) return;
      const d = x.getImageData(0, 0, cv.width, cv.height).data;
      let clear = 0, total = 0;
      for (let i = 3; i < d.length; i += 64) { total++; if (!d[i]) clear++; }
      if (clear / total > 0.5) { done = true; cv.classList.add('done'); burst(DECO.hearts, 16); }
    };
    cv.addEventListener('pointerdown', (e) => { down = true; cv.setPointerCapture(e.pointerId); scratch(e); });
    cv.addEventListener('pointermove', scratch);
    ['pointerup', 'pointercancel'].forEach((ev) => cv.addEventListener(ev, () => (down = false)));
  });

  // تكبير الصور
  gift.addEventListener('click', (e) => {
    const img = e.target.closest('.polaroid img');
    if (!img) return;
    const ov = document.createElement('div');
    ov.className = 'lightbox';
    ov.innerHTML = `<img src="${img.src}" alt="" />`;
    ov.addEventListener('click', () => ov.remove());
    document.body.appendChild(ov);
  });

  // مشغل الأغنية
  let audio = null;
  if (opts.songUrl) {
    audio = new Audio(opts.songUrl);
    audio.loop = true;
    audio.preload = 'none';
    const bar = document.createElement('div');
    bar.className = 'player';
    bar.innerHTML = `<button type="button" class="pp" aria-label="تشغيل">▶</button><div class="pinfo"><b></b><div class="bar"><i></i></div></div>`;
    bar.querySelector('b').textContent = '♫ ' + (opts.songTitle || 'أغنيتنا');
    const btn = bar.querySelector('.pp');
    const prog = bar.querySelector('i');
    btn.addEventListener('click', () => (audio.paused ? audio.play().catch(() => {}) : audio.pause()));
    audio.addEventListener('play', () => (btn.textContent = '❚❚'));
    audio.addEventListener('pause', () => (btn.textContent = '▶'));
    audio.addEventListener('timeupdate', () => {
      if (audio.duration) prog.style.width = (audio.currentTime / audio.duration) * 100 + '%';
    });
    gift.appendChild(bar);
    if (opts.tapStart) document.addEventListener('pointerdown', (e) => { if (!dead && !e.target.closest('.player')) audio.play().catch(() => {}); }, { once: true });
  }

  const api = {
    startMusic: () => audio && audio.play().catch(() => {}),
    destroy: () => {
      dead = true;
      timers.forEach(clearInterval);
      if (audio) audio.pause();
    },
  };
  window.hkStop = api.destroy;
  return api;
}
