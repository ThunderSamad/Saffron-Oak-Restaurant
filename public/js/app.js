const store = {
  get token() { return localStorage.getItem('token'); },
  get user() { if (!this.token) return null; try { return JSON.parse(localStorage.getItem('user')); } catch { return null; } }
};

async function api(path, opts = {}) {
  const res = await fetch('/api' + path, {
    method: opts.method || 'GET',
    headers: { 'Content-Type': 'application/json', ...(store.token ? { Authorization: 'Bearer ' + store.token } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function logout() { localStorage.removeItem('token'); localStorage.removeItem('user'); location.href = '/'; }
function show(id, text, ok) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = text;
  el.className = 'msg show ' + (ok ? 'ok' : 'err');
}
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Exact dish-name mapping prevents category fallbacks (for example, Gulab Jamun
// must never inherit a generic cake photo from the Desserts category).
// Four signature images are bundled locally; the remaining curated photos use
// direct image URLs and fall back to a neutral branded placeholder if unavailable.
const dishImageMap = {
  'gulab jamun': '/images/dishes/gulab-jamun.jpg',
  'tiramisu': '/images/dishes/tiramisu.jpg',
  'paneer tikka': '/images/dishes/paneer-tikka.jpg',
  'veg biryani': '/images/dishes/veg-biryani.jpg',
  'bruschetta': 'https://itsonly.recipes/images/recipeimages/tomato-basil-bruschetta.webp',
  'tomato soup': 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1100&q=85',
'margherita pizza': '/images/dishes/margherita-pizza.webp',  
'chicken tikka': '/images/dishes/chicken-tikka.webp', 
  'butter chicken': 'https://briyanisandkebabs.sg/api/public/images/178350942791.jpg',
  'cold coffee': 'https://instacuppastore.com/cdn/shop/articles/blog-iced-coffee-cover.jpg?v=1777809377',
  'fresh lime soda': 'https://media-assets.swiggy.com/swiggy/image/upload/fl_lossy%2Cf_auto%2Cq_auto/738648e29bc0aa9de8e6648310ae8e77'
};
const dishPlaceholder = '/images/dishes/food-placeholder.svg';
function dishImage(d) {
  const name = String(d?.name || '').trim().toLowerCase().replace(/\s+/g, ' ');
  // Known seeded dishes always use their verified matching photo.
  if (dishImageMap[name]) return dishImageMap[name];
  // Newly added admin dishes may provide their own image URL.
  if (d?.image && /^https?:\/\//i.test(d.image)) return d.image;
  return dishPlaceholder;
}
function dishCard(d, featured = false) {
  const image = dishImage(d);
  return `<article class="dish-card ${featured ? 'featured-dish' : ''}">
    <div class="dish-photo"><img src="${esc(image)}" alt="${esc(d.name)}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${dishPlaceholder}'"></div>
    <div class="dish-info"><div class="dish-meta"><span>${esc(d.category || 'Chef selection')}</span><span class="price">₹${Number(d.price || 0).toLocaleString('en-IN')}</span></div>
    <h3>${esc(d.name)}</h3><p>${esc(d.description || 'Prepared fresh by our kitchen.')}</p></div>
  </article>`;
}

document.addEventListener('DOMContentLoaded', () => {
  const nav = document.getElementById('nav');
  if (nav) {
    const u = store.user;
    const current = location.pathname;
    const links = [
      ['Home', '/'], ['Menu', '/menu.html'], ['Reserve', '/reserve.html'],
      ['Our Story', '/about.html'], ['Contact', '/contact.html'], ['My Bookings', '/bookings.html']
    ];
    nav.outerHTML = `<header class="site-header"><div class="nav-wrap">
      <a class="brand" href="/" aria-label="Saffron & Oak home"><img class="brand-symbol" src="/images/saffron-oak-mark.svg" alt="Saffron &amp; Oak flower logo"><span class="brand-name">SAFFRON <i>&amp;</i> OAK<small>FINE DINING · PUNE</small></span></a>
      <button class="menu-toggle" type="button" aria-label="Open navigation" aria-expanded="false"><span></span><span></span><span></span></button>
      <nav class="main-nav" id="mainNav" aria-label="Main navigation">${links.map(([label, href]) => `<a class="${current === href || (href === '/' && current === '/index.html') ? 'active' : ''}" href="${href}">${label}</a>`).join('')}
      ${u?.role === 'admin'
        ? `<a href="/admin.html" class="${current==='/admin.html'?'active':''}">Dashboard</a><a class="nav-cta" href="#" onclick="logout();return false">Admin logout</a>`
        : `<a href="/login.html" class="${current==='/login.html'?'active':''}">Admin</a>`}</nav>
    </div></header>`;
    const toggle = document.querySelector('.menu-toggle');
    const menu = document.getElementById('mainNav');
    toggle?.addEventListener('click', () => { const open = menu.classList.toggle('open'); toggle.setAttribute('aria-expanded', String(open)); toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation'); });
    menu?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { menu.classList.remove('open'); toggle?.setAttribute('aria-expanded','false'); }));
  }
  const foot = document.getElementById('foot');
  if (foot) foot.outerHTML = `<footer class="site-footer"><div class="footer-main wrap">
    <div class="footer-brand"><a class="brand" href="/"><img class="brand-symbol" src="/images/saffron-oak-mark.svg" alt="Saffron &amp; Oak flower logo"><span class="brand-name">SAFFRON <i>&amp;</i> OAK<small>FINE DINING · PUNE</small></span></a><p>Thoughtful food, warm hospitality<br>and evenings worth remembering.</p></div>
    <div><h3>Visit us</h3><p>12 MG Road<br>Pune, Maharashtra, India</p></div>
    <div><h3>Opening hours</h3><p>Every day<br>12:00 PM – 11:00 PM</p></div>
    <div><h3>Get in touch</h3><p>+91 98765 43210<br>hello@saffronoak.example</p></div>
  </div><div class="footer-bottom"><div class="wrap">© ${new Date().getFullYear()} Saffron &amp; Oak. Crafted with care in Pune.</div></div></footer>`;
});
