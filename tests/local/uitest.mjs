import puppeteer from 'puppeteer-core';
import { execSync } from 'node:child_process';
const ADMIN_JWT = process.env.ADMIN_JWT, ADMIN_ID = process.env.ADMIN_ID;
const sql = (q) => execSync(`psql -h /tmp -p 54329 -U postgres -d hk -At -c "${q.replace(/"/g, '\\"')}"`).toString().trim();
const out = []; const check = (n, ok, x = '') => { out.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + n + (x ? ' ' + x : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--autoplay-policy=document-user-activation-required', '--disable-gpu'] });
const page = await b.newPage(); await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: false });
const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
const shot = (n, full = false) => page.screenshot({ path: `/downloads/t-${n}.png`, fullPage: full });
const go = async (u) => { await page.goto('http://localhost:4000' + u, { waitUntil: 'networkidle0' }); await sleep(600); };
const txt = () => page.evaluate(() => document.body.innerText);

// 1 home + gallery
await go('/'); await shot('01-home');
check('home loads, hero WhatsApp button exists', (await txt()).includes('اطلب على واتساب'));
await page.click('.hero-btns a.pri'); await sleep(1200);
check('hero "see designs" opens /designs page', page.url().endsWith('/designs'), page.url());
const cards = await page.$$eval('.dcard', (e) => e.length); check('gallery shows all 38 designs', cards === 38, cards);
await shot('02-gallery');
await page.evaluate(() => [...document.querySelectorAll('[data-cat]')].find((x) => x.dataset.cat === 'holiday').click()); await sleep(500);
check('gallery filter "أعياد" shows 2 Christmas templates', (await page.$$eval('.dcard', (e) => e.length)) === 2);
await shot('03-gallery-holiday');

// 2 lead form
await go('/');
await page.type('#lead [name=name]', 'Ali Test'); await page.type('#lead [name=phone]', '01099998888');
await page.select('#lead [name=tpl]', 'holiday-christmas');
await page.evaluate(() => document.querySelector('#lead').scrollIntoView()); await sleep(300);
await page.click('#lead button[type=submit]'); await sleep(1200);
check('lead form shows success message', (await page.$eval('#leadmsg', (e) => e.innerText)).includes('وصلنا'));
await shot('04-lead-form');
check('lead form saved order in DB (source=site,status=new)', sql("select count(*) from orders where phone='01099998888' and source='site' and status='new' and template_key='holiday-christmas'") === '1');

// 3 admin (session injected; GoTrue login not available locally)
await page.evaluateOnNewDocument((jwt, id) => {
  const s = { access_token: jwt, token_type: 'bearer', expires_in: 172800, expires_at: Math.floor(Date.now() / 1000) + 172800, refresh_token: 'x', user: { id, aud: 'authenticated', email: 'mohamedghanemfs99@gmail.com' } };
  localStorage.setItem('sb-localhost-auth-token', JSON.stringify(s));
}, ADMIN_JWT, ADMIN_ID);
await go('/admin'); await shot('05-admin-home');
check('admin panel opens (is_admin true)', (await txt()).includes('لوحة التحكم') && (await txt()).includes('العملاء والطلبات'));
await page.evaluate(() => [...document.querySelectorAll('.tabs button')].find((x) => x.dataset.tab === 'orders').click()); await sleep(1000);
check('orders tab lists the website lead', (await txt()).includes('Ali Test')); await shot('06-admin-orders');
await page.evaluate(() => document.querySelector('#addo').click()); await sleep(500);
await page.type('#of [name=name]', 'Manual Customer'); await page.type('#of [name=phone]', '01055556666'); await page.type('#of [name=price]', '200');
await page.select('#of [name=status]', 'in_progress'); await page.click('#of [name=paid]');
await page.click('#of button.pri'); await sleep(1200);
check('admin adds manual order via UI', sql("select count(*) from orders where name='Manual Customer' and paid and price=200 and status='in_progress'") === '1');
await shot('07-admin-orders-after');
await page.evaluate(() => [...document.querySelectorAll('.chip')].find((x) => x.dataset.f === 'new').click()); await sleep(300);
check('status filter works (only new)', !(await txt()).includes('Manual Customer') && (await txt()).includes('Ali Test'));
// settings
await page.evaluate(() => [...document.querySelectorAll('.tabs button')].find((x) => x.dataset.tab === 'settings').click()); await sleep(800);
await page.$eval('#sf [name=whatsapp]', (e) => (e.value = '')); await page.type('#sf [name=whatsapp]', '201012345678');
await page.click('#sf button.pri'); await sleep(1000);
check('admin saves WhatsApp setting', sql("select value from settings where key='whatsapp'") === '201012345678');
// templates tab
await page.evaluate(() => [...document.querySelectorAll('.tabs button')].find((x) => x.dataset.tab === 'templates').click()); await sleep(900);
check('templates tab lists 38', (await page.$$eval('.row.t', (e) => e.length)) === 38); await shot('08-admin-templates');
// gift creation with password
await page.evaluate(() => [...document.querySelectorAll('.tabs button')].find((x) => x.dataset.tab === 'gifts').click()); await sleep(800);
await page.evaluate(() => document.querySelector('#new').click()); await sleep(900);
const tplId = sql("select id from templates where key='holiday-christmas'");
await page.select('#gf [name=template_id]', tplId);
await page.type('#gf [name=title]', 'هدية سارة'); await page.$eval('#gf [name=slug]', (e) => (e.value = ''));
await page.type('#gf [name=slug]', 'sara-xmas'); await page.select('#gf [name=status]', 'published');
await page.type('#gf [name=names]', 'سارة'); await page.type('#gf [name=message]', 'كل سنة وإنتي طيبة');
const sid = sql("select id from songs where file_path='/music/xmas-jingle.mp3'"); await page.select('#gf [name=song_id]', sid);
await page.type('#gf [name=passcode]', 'love'); await shot('09-gift-editor', true);
await page.click('#gf button.pri'); await sleep(1500); await shot('10-gift-saved');
check('admin creates gift from form (published, Christmas template, Jingle Bells song)', sql("select count(*) from gifts where slug='sara-xmas' and status='published' and song_id is not null") === '1');
check('password saved hashed, not plain text', (() => { const h = sql("select passcode_hash from gifts where slug='sara-xmas'"); return h.length === 64 && !h.includes('love'); })());

// 4 recipient flow with password
const rp = await b.newPage(); await rp.setViewport({ width: 390, height: 844, isMobile: true });
rp.on('pageerror', (e) => errors.push(String(e)));
const rgo = async (u) => { await rp.goto('http://localhost:4000' + u, { waitUntil: 'networkidle0' }); await sleep(600); };
await rgo('/g/sara-xmas'); await rp.screenshot({ path: '/downloads/t-11-lock.png' });
check('gift page asks for password', (await rp.evaluate(() => document.body.innerText)).includes('باسورد'));
check('no gift content in page before unlock', !(await rp.content()).includes('كل سنة وإنتي طيبة'));
await rp.type('.lockform input', 'wrong'); await rp.click('.lockform button'); await sleep(900);
check('wrong password shows error', (await rp.evaluate(() => document.body.innerText)).includes('غلط')); await rp.screenshot({ path: '/downloads/t-12-wrong.png' });
await rp.type('.lockform input', 'love'); await rp.click('.lockform button'); await sleep(1200);
await rp.screenshot({ path: '/downloads/t-13-intro.png' });
check('correct password reaches intro screen', (await rp.evaluate(() => document.body.innerText)).includes('افتح الهدية'));
await rp.evaluate(() => { window.__plays = 0; const o = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__plays++; return o.apply(this, arguments); }; });
await rp.click('.btn.open'); await sleep(2500);
const audioState = await rp.evaluate(() => { const a = [...document.querySelectorAll('audio')]; return { plays: window.__plays, playerText: document.querySelector('.player b')?.innerText }; });
check('open button calls audio.play() (music start)', audioState.plays >= 1, JSON.stringify(audioState));
check('music credit shown in player (Kevin MacLeod)', (audioState.playerText || '').includes('Kevin MacLeod'));
const sh = await rp.evaluate(() => document.querySelector('.sec.hero h1')?.innerText); check('gift renders recipient name', sh === 'سارة', sh);
await rp.screenshot({ path: '/downloads/t-14-gift-open.png' });
const nsec = await rp.$$eval('.gift .sec', (e) => e.length); check('Christmas gift page has many sections', nsec >= 10, nsec);
await rp.evaluate(() => document.querySelectorAll('.sec').forEach((s) => s.classList.add('in')));
await rp.screenshot({ path: '/downloads/t-15-gift-full.png', fullPage: true });
// demo cover
await rgo('/demo/holiday-christmas'); await rp.screenshot({ path: '/downloads/t-16-demo-cover.png' });
check('demo shows tap-to-open cover', !!(await rp.$('.tapcover')));
await rp.click('.tapcover button'); await sleep(900); check('cover dismissed after tap', !(await rp.$('.tapcover')));
await sleep(500); await rp.screenshot({ path: '/downloads/t-17-demo-open.png' });
// mp3 served
const code = await rp.evaluate(async () => (await fetch('/music/xmas-jingle.mp3')).status); check('xmas mp3 served', code === 200);
check('no page JS errors', errors.length === 0, errors.slice(0, 3).join(' | '));
console.log('SUMMARY', out.filter(Boolean).length, '/', out.length);
await b.close();
