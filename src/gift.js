// سلوكيات صفحة الهدية (عدادات، كتابة، لعبة، ديكور، مشغل أغاني)
import { parseDate } from './render.js';

const DECO = {
  snow: ['❄️', '❅', '❆', '✨'],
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
  let io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(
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
    if (!cv) return;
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
    if (!img || img.closest('.v-stack')) return;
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
    bar.querySelector('b').textContent = '♫ ' + (opts.songTitle || 'أغنيتنا') + (opts.songCredit ? ' · ' + opts.songCredit : '');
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

  // لمسة: أي دوسة بتطلّع شرارات صغيرة (إحساس بالتفاعل)
  if (!gift.classList.contains('static')) {
    gift.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.player,.polaroids')) return;
      for (let i = 0; i < 5; i++) {
        const s = document.createElement('span');
        s.className = 'spark';
        s.textContent = (chars || ['✨'])[i % (chars || ['✨']).length];
        s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px';
        s.style.setProperty('--dx', (Math.random() * 90 - 45) + 'px');
        s.style.setProperty('--dy', (-30 - Math.random() * 60) + 'px');
        document.body.appendChild(s);
        setTimeout(() => s.remove(), 800);
      }
      if (navigator.vibrate) navigator.vibrate(8);
    });
  }

  // تأكيد حضور
  const rs = gift.querySelector('[data-rsvp]');
  if (rs) rs.addEventListener('click', (e) => {
    const b = e.target.closest('[data-r]');
    if (!b) return;
    rs.querySelector('.game-btns').hidden = true;
    const a = rs.querySelector('.after');
    a.hidden = false; a.textContent = b.dataset.r === '1' ? rs.dataset.thanks : 'تمام، هنفتقدك 🤍';
    if (b.dataset.r === '1' && layer && chars) for (let i = 0; i < 16; i++) setTimeout(() => floaty(layer, chars, true), i * 60);
  });

  // تصويت
  const poll = gift.querySelector('[data-poll]');
  if (poll) poll.addEventListener('click', (e) => {
    const b = e.target.closest('.opt');
    if (!b || poll.classList.contains('done')) return;
    poll.classList.add('done');
    const opts = [...poll.querySelectorAll('.opt')];
    const base = opts.map((o) => (o === b ? 5 : 1) + Math.floor(Math.random() * 4));
    const sum = base.reduce((x, y) => x + y, 0);
    opts.forEach((o, i) => { const pc = Math.round((base[i] / sum) * 100); o.querySelector('i').style.width = pc + '%'; o.querySelector('b').textContent = pc + '%'; });
    b.classList.add('mine');
  });

  // لمبات الشجرة
  gift.querySelectorAll('[data-lights] .bulb').forEach((b, i) => {
    b.style.setProperty('--h', (i * 41) % 360);
    b.style.animationDelay = (i * 0.2) + 's';
    b.addEventListener('click', () => b.classList.toggle('off'));
  });

  // علبة الهدية
  gift.querySelectorAll('[data-giftbox] .gb').forEach((b) => b.addEventListener('click', () => {
    if (b.classList.contains('open')) return;
    b.classList.add('open');
    if (layer && chars) for (let i = 0; i < 18; i++) setTimeout(() => floaty(layer, chars, true), i * 50);
  }));

  // كروت الصور بتتسحب
  gift.querySelectorAll('.v-stack .polaroids').forEach((box) => {
    const cards = [...box.children];
    let order = cards.slice();
    const rots = [0, -5, 4, -3, 6];
    const layout = () => order.forEach((c, i) => {
      c.style.transition = 'transform .45s cubic-bezier(.2,.8,.2,1), opacity .45s';
      c.style.zIndex = 50 - i;
      c.style.opacity = i > 3 ? 0 : 1;
      c.style.transform = `translateY(${i * 9}px) rotate(${rots[i % 5]}deg) scale(${1 - i * 0.045})`;
      c.style.pointerEvents = i === 0 ? 'auto' : 'none';
    });
    layout();
    const next = (dir) => {
      const top = order[0];
      top.style.transition = 'transform .4s ease-in, opacity .4s';
      top.style.transform = `translateX(${dir * 130}%) rotate(${dir * 24}deg)`;
      top.style.opacity = 0;
      setTimeout(() => { order.push(order.shift()); layout(); }, 380);
    };
    let sx = null, dx = 0;
    box.addEventListener('pointerdown', (e) => {
      if (!e.target.closest('.polaroid') || e.target.closest('.polaroid') !== order[0]) return;
      sx = e.clientX; dx = 0; order[0].style.transition = 'none'; box.setPointerCapture(e.pointerId);
    });
    box.addEventListener('pointermove', (e) => {
      if (sx === null) return;
      dx = e.clientX - sx;
      order[0].style.transform = `translateX(${dx}px) rotate(${dx / 14}deg)`;
    });
    const end = () => {
      if (sx === null) return;
      const moved = Math.abs(dx);
      sx = null;
      if (moved > 60) next(dx > 0 ? 1 : -1);
      else if (moved < 6) next(1);
      else layout();
    };
    box.addEventListener('pointerup', end);
    box.addEventListener('pointercancel', () => { sx = null; layout(); });
  });

  // غلاف بيتفتح
  const cover = gift.querySelector('[data-cover]');
  if (cover) {
    document.body.style.overflow = 'hidden';
    cover.querySelector('[data-open]').addEventListener('click', () => {
      cover.classList.add('gone');
      document.body.style.overflow = '';
      if (audio) audio.play().catch(() => {});
      setTimeout(() => cover.remove(), 900);
      if (layer && chars) for (let i = 0; i < 14; i++) setTimeout(() => floaty(layer, chars, true), i * 70);
    });
  }

  // اقرأها تاني
  const rp = gift.querySelector('[data-replay]');
  if (rp && io) rp.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    secs.forEach((s) => { s.classList.remove('in'); io.observe(s); });
    if (layer && chars) for (let i = 0; i < 12; i++) setTimeout(() => floaty(layer, chars, true), i * 80);
  });

  // قالب الرسالة: الظرف بيتفتح، وبعده الكلام بينزل كلمة كلمة
  const envCover = gift.querySelector('[data-envelope]');
  const wordsEl = gift.querySelector('[data-words]');
  const revealWords = () => {
    if (!wordsEl || wordsEl.dataset.started) return;
    wordsEl.dataset.started = '1';
    const text = wordsEl.dataset.words || '';
    wordsEl.textContent = '';
    const lines = text.split(/\n+/).map((l) => l.trim()).filter(Boolean);
    const spans = [];
    lines.forEach((line) => {
      const p = document.createElement('p');
      line.split(/\s+/).filter(Boolean).forEach((word, i) => {
        if (i) p.appendChild(document.createTextNode(' '));
        const sp = document.createElement('span');
        sp.className = 'w';
        sp.textContent = word;
        p.appendChild(sp);
        spans.push(sp);
      });
      wordsEl.appendChild(p);
    });
    spans.forEach((sp, i) => setTimeout(() => sp.classList.add('on'), i * 60));
  };
  if (envCover) {
    const openEnv = () => {
      if (envCover.dataset.open) return;
      envCover.dataset.open = '1';
      envCover.classList.add('open');
      setTimeout(() => {
        envCover.classList.add('gone');
        document.body.style.overflow = '';
        setTimeout(() => envCover.remove(), 700);
      }, 950);
      setTimeout(revealWords, 1050);
      if (navigator.vibrate) navigator.vibrate(10);
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      envCover.classList.add('gone');
      envCover.remove();
      revealWords();
    } else {
      document.body.style.overflow = 'hidden';
      envCover.addEventListener('click', openEnv);
      envCover.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') openEnv();
      });
    }
  }

  const api = {
    startMusic: () => audio && audio.play().catch(() => {}),
    destroy: () => {
      dead = true;
      document.body.style.overflow = '';
      timers.forEach(clearInterval);
      if (audio) audio.pause();
    },
  };
  window.hkStop = api.destroy;
  return api;
}
