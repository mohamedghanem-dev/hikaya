// مساعد حكاية: زرار عايم + شات صغير. الرد من Cloudflare Worker (المفاتيح هناك بس).
import { loadSettings } from './supabase.js';
import { DEFAULT_SETTINGS, orderLink } from './data.js';

const API = 'https://hikaya-chat.atoons-fb9ec9.workers.dev';
const HELLO = 'أهلاً! أنا مساعد حكاية 👋 اسألني عن الأسعار، الطلب، التسليم أو الديزاينز.';
const QUICK = ['بكام الهدية؟', 'ازاي اطلب؟', 'بتوصل امتى؟', 'ازاي اعدل هديتي؟'];

let el, msgs = [], busy = false, settings = null;

const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

async function wa() {
  if (!settings) { try { settings = { ...DEFAULT_SETTINGS, ...(await loadSettings()) }; } catch { settings = { ...DEFAULT_SETTINGS }; } }
  return orderLink(settings, 'أهلاً، عايز أسأل عن هدية من حكاية');
}

function add(role, text, extra = '') {
  const log = el.querySelector('.cb-log');
  const d = document.createElement('div');
  d.className = 'cb-m ' + role;
  d.innerHTML = esc(text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>') + extra;
  log.appendChild(d);
  log.scrollTop = log.scrollHeight;
  return d;
}

async function send(text) {
  text = text.trim().slice(0, 300);
  if (!text || busy) return;
  busy = true;
  el.querySelector('.cb-q')?.remove();
  add('me', text);
  msgs.push({ role: 'user', content: text });
  const wait = add('bot', '...');
  try {
    const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: msgs.slice(-8) }) });
    const j = await r.json();
    if (!r.ok || !j.reply) throw new Error('x');
    wait.innerHTML = esc(j.reply).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
    msgs.push({ role: 'assistant', content: j.reply });
  } catch {
    msgs.pop();
    const link = await wa();
    wait.innerHTML = 'معلش، مش قادر أرد دلوقتي. كلمنا على واتساب ونرد عليك علطول:<br><a class="cb-wa" target="_blank" rel="noopener" href="' + esc(link) + '">كلمنا على واتساب</a>';
  }
  busy = false;
  el.querySelector('.cb-log').scrollTop = 1e6;
}

function toggle(open) {
  el.classList.toggle('open', open);
  if (open && !el.dataset.init) {
    el.dataset.init = '1';
    add('bot', HELLO);
    const q = document.createElement('div');
    q.className = 'cb-q';
    q.innerHTML = QUICK.map((t) => `<button type="button">${t}</button>`).join('');
    q.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) send(b.textContent); });
    el.querySelector('.cb-log').appendChild(q);
  }
  if (open) setTimeout(() => el.querySelector('input').focus(), 50);
}

export function initChatbot() {
  if (el) return;
  el = document.createElement('div');
  el.className = 'cb';
  el.innerHTML = `
    <button type="button" class="cb-fab" aria-label="اسأل حكاية"><img src="/brand/mascot/wave.svg" alt="" width="46" height="46" /></button>
    <div class="cb-box" role="dialog" aria-label="مساعد حكاية">
      <div class="cb-head"><img src="/brand/mascot/happy.svg" alt="" width="34" height="34" /><b>مساعد حكاية</b><button type="button" class="cb-x" aria-label="قفل">×</button></div>
      <div class="cb-log"></div>
      <form class="cb-form"><input type="text" maxlength="300" placeholder="اكتب سؤالك..." autocomplete="off" /><button type="submit">ابعت</button></form>
    </div>`;
  document.body.appendChild(el);
  el.querySelector('.cb-fab').addEventListener('click', () => toggle(!el.classList.contains('open')));
  el.querySelector('.cb-x').addEventListener('click', () => toggle(false));
  el.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); const i = e.target.querySelector('input'); const v = i.value; i.value = ''; send(v); });
}

export function showChatbot(on) {
  if (on) initChatbot();
  if (el) el.style.display = on ? '' : 'none';
}
