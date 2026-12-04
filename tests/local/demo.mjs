import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage(); await p.setViewport({ width: 390, height: 844, isMobile: true });
const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
for (const k of ['holiday-christmas','holiday-silentnight']) {
  await p.goto('http://localhost:4000/demo/'+k,{waitUntil:'networkidle0'}); await new Promise(r=>setTimeout(r,500));
  await p.click('.tapcover button'); await new Promise(r=>setTimeout(r,600));
  const n = await p.$$eval('.gift .sec', e=>e.length); console.log(k,'sections:',n);
  await p.evaluate(()=>document.querySelectorAll('.sec').forEach(s=>s.classList.add('in'))); await new Promise(r=>setTimeout(r,800));
  await p.screenshot({path:`/downloads/t-demo-${k}.png`,fullPage:true});
}
// scratch + game sanity on a few templates: no errors rendering every demo
const keys = await p.evaluate(async()=> (await (await fetch('/rest/v1/templates?select=key')).json()).map(x=>x.key));
let bad=0; for (const k of keys){ await p.goto('http://localhost:4000/demo/'+k,{waitUntil:'load'}); await new Promise(r=>setTimeout(r,150)); const n=await p.$$eval('.gift .sec',e=>e.length); if(n<9){bad++;console.log('few sections',k,n);} }
console.log('rendered',keys.length,'demos; under 9 sections:',bad,'; page errors:',errs.length, errs.slice(0,2));
await b.close();
