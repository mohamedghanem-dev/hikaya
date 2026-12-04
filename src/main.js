import './style.css';
import './gift.css';

const root = document.getElementById('app');

function route() {
  const p = location.pathname.replace(/\/+$/, '') || '/';
  window.scrollTo(0, 0);
  window.hkStop && window.hkStop();
  let m;
  const pub = p === '/' || p === '/designs';
  if (pub) import('./chatbot.js').then((x) => x.showChatbot(true));
  else import('./chatbot.js').then((x) => x.showChatbot(false));
  if (p === '/admin') return import('./admin.js').then((x) => x.mountAdmin(root));
  if ((m = p.match(/^\/g\/([^/]+)\/admin$/))) return import('./customer.js').then((x) => x.mountCustomer(root, decodeURIComponent(m[1])));
  if ((m = p.match(/^\/g\/([^/]+)$/))) return import('./gift-page.js').then((x) => x.mountGift(root, decodeURIComponent(m[1])));
  if ((m = p.match(/^\/demo\/([^/]+)$/))) return import('./gift-page.js').then((x) => x.mountDemo(root, decodeURIComponent(m[1])));
  if (p === '/designs') return import('./landing.js').then((x) => x.mountGallery(root));
  return import('./landing.js').then((x) => x.mountLanding(root));
}

document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-link]');
  if (!a || e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  history.pushState({}, '', a.getAttribute('href'));
  route();
});
window.addEventListener('popstate', route);
route();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
