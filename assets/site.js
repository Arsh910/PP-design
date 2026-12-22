/* Pretty Petals: shared behaviour for every page (design prototype).
   Each block checks its elements exist, so one file serves all templates.
   In the Shopify build: cart -> /cart/add.js + cart drawer section, search -> /search/suggest.json. */

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const canMove = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const inr = n => '₹' + n.toLocaleString('en-IN');
const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>';

/* ---------- shared overlays: toast, cart drawer, search panel, menu, WhatsApp ---------- */
document.body.insertAdjacentHTML('beforeend', `
<div class="toast" id="toast" role="status"></div>
<div class="scrim" id="scrim"></div>
<aside class="drawer" id="cartDrawer" role="dialog" aria-label="Your cart" aria-hidden="true">
  <div class="dr-head"><h3>Cart <span id="drCount"></span></h3><button class="dr-x" data-close aria-label="Close cart">${X}</button></div>
  <div class="dr-ship"><p id="drShipMsg"></p><div class="bar"><i id="drShipBar"></i></div></div>
  <div class="dr-body">
    <ul class="dr-items" id="drItems"></ul>
    <div class="dr-empty" id="drEmpty"><p>Your cart is empty.</p><a class="btn btn-solid" href="collection.html">Start shopping</a></div>
    <section class="dr-gift" id="drGift">
      <div class="dr-gift-row"><img src="assets/gifting/wooden.jpg" alt="" loading="lazy">
        <div><b class="dr-name">Gift wrap and note</b><span>Free, wrapped by hand</span></div>
        <button type="button" class="dr-add" id="drGiftBtn" aria-pressed="false">Add</button></div>
      <div class="dr-gift-note"><label for="drNote">Your note</label><textarea id="drNote" rows="3" maxlength="200" placeholder="Happy housewarming, love from…"></textarea></div>
    </section>
    <section class="dr-recs"><p class="dr-label">Goes well with</p><ul id="drRecs"></ul></section>
  </div>
  <div class="dr-foot">
    <a class="btn btn-solid dr-checkout" href="cart.html"><span>Checkout</span><span id="drSub"></span></a>
    <div class="dr-fine"><span>Taxes included. Shipping at checkout.</span><a class="dr-view" href="cart.html">View cart</a></div>
  </div>
</aside>
<div class="sx" id="searchPanel" role="dialog" aria-label="Search" aria-hidden="true">
  <form class="sx-in" action="search.html">
    <input name="q" id="sxInput" type="search" placeholder="Search the shop" autocomplete="off" aria-label="Search">
    <button type="button" class="dr-x" data-close aria-label="Close search">${X}</button>
  </form>
  <div class="sx-body">
    <div><p class="kick">Popular searches</p><div class="sx-tags"><a href="search.html?q=plates">Plates</a><a href="search.html?q=resin">Resin keepsakes</a><a href="search.html?q=hamper">Hampers</a><a href="search.html?q=cushion">Cushions</a><a href="search.html?q=clock">Wall clocks</a></div></div>
    <div><p class="kick">Products</p><ul class="sx-res" id="sxRes" aria-live="polite"></ul></div>
  </div>
</div>
<aside class="side" id="sideNav" role="dialog" aria-label="Menu" aria-hidden="true">
  <button class="dr-x" data-close aria-label="Close menu">${X}</button>
  <nav class="side-links"><a href="collections.html" data-match="collection.html product.html">Shop</a><a href="gifting.html">Gifting</a><a href="product-custom.html">Custom orders</a><a href="about.html">Our story</a><a href="contact.html">Visit us</a></nav>
  <nav class="side-sub"><a href="login.html">My account</a><a href="faq.html">FAQs</a></nav>
  <a class="side-promo" href="gifting.html"><img src="assets/gifting/woven.jpg" alt="" loading="lazy"><b>Festive hampers, made to order</b></a>
</aside>
<a class="wa" href="https://wa.me/910000000000" target="_blank" rel="noopener" aria-label="Chat on WhatsApp"><svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3Z"/><path d="M8.6 8.2c.2-.5.5-.5.8-.5h.5c.2 0 .4 0 .5.4l.7 1.7c.1.2 0 .4-.1.6l-.5.6c-.1.1-.2.3 0 .5.4.7 1 1.4 1.7 1.9.6.4 1 .6 1.3.7.2.1.4 0 .5-.1l.7-.8c.2-.2.4-.2.6-.1l1.6.8c.2.1.4.2.4.4 0 .4-.1 1-.5 1.4-.5.5-1.2.8-1.9.7-1.1-.1-2.6-.7-4-2-1.5-1.4-2.4-3-2.6-4.1-.1-.7.1-1.3.3-1.6Z" fill="currentColor" stroke="none"/></svg></a>`);

let tT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('show'), 2600) }

/* ---------- open / close layers: focus moves in, stays in, and returns ---------- */
const scrim = $('#scrim'), burger = $('#burger'), sideNav = $('#sideNav');
let opener = null, layer = null;
const focusables = el => $$('a[href],button:not(:disabled),input,select,textarea', el).filter(x => x.offsetParent !== null);
function openLayer(el, focusOn) {
  if (layer) closeLayers();
  opener = document.activeElement; layer = el;
  el.classList.add('open'); el.setAttribute('aria-hidden', 'false'); scrim.classList.add('show'); document.documentElement.classList.add('locked');
  setTimeout(() => (focusOn || $('[data-close],[data-filters-close]', el))?.focus({ preventScroll: true }), 60);
}
function closeLayers() {
  if (!layer) return;
  layer.classList.remove('open'); layer.setAttribute('aria-hidden', 'true'); layer = null;
  document.body.classList.remove('filters-open'); scrim.classList.remove('show'); document.documentElement.classList.remove('locked');
  burger?.setAttribute('aria-expanded', false); $('#filterBtn')?.setAttribute('aria-expanded', false);
  opener?.focus({ preventScroll: true }); opener = null;
}
scrim.addEventListener('click', closeLayers);
$$('[data-close]').forEach(b => b.addEventListener('click', closeLayers));
addEventListener('keydown', e => {
  if (!layer) return;
  if (e.key === 'Escape') closeLayers();
  if (e.key === 'Tab') {
    const f = focusables(layer), a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus() }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus() }
  }
});
burger?.addEventListener('click', () => { openLayer(sideNav); burger.setAttribute('aria-expanded', true) });

/* ---------- cart (sample state) ---------- */
const FREE_SHIP = 2499;
const cart = [
  { name: 'Ma Chérie Plate', meta: 'Everyday Plate', price: 695, qty: 2, img: 'assets/products/plate-cherie.jpg' },
  { name: 'Pineapple Salt & Pepper', meta: 'Set of two', price: 595, qty: 1, img: 'assets/products/sp-pineapple.jpg' }
];
const RECS = [
  { name: 'Blossom Plate', meta: 'Everyday Plate', price: 695, img: 'assets/products/plate-blossom.jpg' },
  { name: 'Character Tumblers', meta: 'Drinkware', price: 899, img: 'assets/products/tumbler-set.jpg' },
  { name: 'Dice Salt & Pepper', meta: 'Set of two', price: 645, img: 'assets/products/sp-dice.jpg' },
  { name: 'Floral Resin Trays', meta: 'Resin Art', price: 1995, img: 'assets/products/resin-trays.jpg' }
];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let giftWrap = false;
const minus = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>', plus = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M12 6v12"/></svg>';
function renderCart() {
  const count = cart.reduce((a, x) => a + x.qty, 0), sub = cart.reduce((a, x) => a + x.qty * x.price, 0);
  $$('#cartN').forEach(n => n.textContent = count);
  $('#drCount').textContent = `(${count})`;
  $('#drSub').textContent = count ? inr(sub) : '';
  $('#drItems').innerHTML = cart.map((x, i) => `<li>
    <img src="${esc(x.img)}" alt="">
    <div class="dr-it">
      <b class="dr-name">${esc(x.name)}</b>${x.meta ? `<span class="dr-meta">${esc(x.meta)}</span>` : ''}
      <span class="dr-price">${inr(x.price * x.qty)}${x.qty > 1 ? `<small>${inr(x.price)} each</small>` : ''}</span>
      <div class="dr-row"><div class="dr-qty"><button data-q="${i}" data-d="-1" aria-label="One fewer ${esc(x.name)}"${x.qty < 2 ? ' disabled' : ''}>${minus}</button><span aria-live="polite">${x.qty}</span><button data-q="${i}" data-d="1" aria-label="One more ${esc(x.name)}">${plus}</button></div>
        <button class="dr-rm" data-rm="${i}">Remove</button></div>
    </div></li>`).join('');
  $('#cartDrawer').classList.toggle('empty', !count);
  const left = FREE_SHIP - sub;
  $('#drShipMsg').innerHTML = left > 0 ? `Add <b>${inr(left)}</b> more for free delivery` : 'You have <b>free delivery</b>';
  $('#drShipBar').style.width = Math.min(sub / FREE_SHIP, 1) * 100 + '%';
  const gb = $('#drGiftBtn');
  gb.setAttribute('aria-pressed', giftWrap); gb.textContent = giftWrap ? 'Added' : 'Add';
  $('#drGift').classList.toggle('on', giftWrap);
  $('#drRecs').innerHTML = RECS.filter(r => !cart.some(x => x.name === r.name)).slice(0, 3).map(r => `<li>
    <img src="${r.img}" alt="" loading="lazy">
    <div><b class="dr-name">${esc(r.name)}</b><span class="dr-price">${inr(r.price)}</span></div>
    <button type="button" class="dr-add" data-rec="${esc(r.name)}" aria-label="Add ${esc(r.name)} to cart">Add</button></li>`).join('');
}
$('#drItems').addEventListener('click', e => {
  const q = e.target.closest('[data-q]'), rm = e.target.closest('[data-rm]');
  const sel = q && `[data-q="${q.dataset.q}"][data-d="${q.dataset.d}"]`;
  if (q) { const it = cart[q.dataset.q]; it.qty = Math.max(1, it.qty + +q.dataset.d) }
  if (rm) cart.splice(rm.dataset.rm, 1);
  if (q || rm) { renderCart(); const b = sel && $(sel); (b && !b.disabled ? b : $('.dr-x', $('#cartDrawer'))).focus() }
});
$('#drGiftBtn').addEventListener('click', () => { giftWrap = !giftWrap; renderCart(); if (giftWrap) $('#drNote').focus() });
$('#drRecs').addEventListener('click', e => {
  const b = e.target.closest('[data-rec]'); if (!b) return;
  cart.push({ qty: 1, ...RECS.find(r => r.name === b.dataset.rec) });
  renderCart(); toast(b.dataset.rec + ' added to your cart.'); $('.dr-x', $('#cartDrawer')).focus();
});
function addToCart(item) {
  const hit = cart.find(x => x.name === item.name && x.meta === (item.meta || ''));
  hit ? hit.qty += item.qty || 1 : cart.unshift({ ...item, qty: item.qty || 1, meta: item.meta || '' });
  renderCart(); $('#cartN')?.classList.add('bump'); setTimeout(() => $('#cartN')?.classList.remove('bump'), 260);
  openLayer($('#cartDrawer'));
}
renderCart();
$('#cartBtn')?.addEventListener('click', () => openLayer($('#cartDrawer')));
/* any add button: data-name / data-price / data-img */
document.addEventListener('click', e => {
  const b = e.target.closest('.qadd:not(.qenq),.js-add:not(.js-pdp)');
  if (!b) return;
  e.preventDefault();
  const card = b.closest('.card');
  addToCart({ name: b.dataset.name, price: +(b.dataset.price || card?.dataset.price || 0), img: b.dataset.img || card?.querySelector('img')?.getAttribute('src') || '', meta: b.dataset.meta || '' });
});

/* ---------- predictive search (sample catalogue) ---------- */
const CATALOG = [
  ['Ma Chérie Plate', 695, 'assets/products/plate-cherie.jpg'], ['Lemon Stripe Plate', 695, 'assets/products/plate-lemon.jpg'], ['Sunflower Tufted Cushion', 1295, 'assets/products/cushion-sunflower.jpg'],
  ['Character Tumblers', 899, 'assets/products/tumbler-set.jpg'], ['The Floral Hamper', 0, 'assets/gifting/floral.jpg'], ['Blossom Plate', 695, 'assets/products/plate-blossom.jpg'],
  ['Watermelon Plate', 795, 'assets/products/plate-watermelon.jpg'], ['Blue Vine Plate', 695, 'assets/products/plate-vine.jpg'], ['Pineapple Salt & Pepper', 595, 'assets/products/sp-pineapple.jpg'],
  ['Dice Salt & Pepper', 645, 'assets/products/sp-dice.jpg'], ['Wristwatch Coffee Table Set', 24999, 'assets/products/watch-table.jpg'], ['Faith Keepsake Stand', 2495, 'assets/products/resin-faith.jpg'],
  ['Floral Resin Trays', 1995, 'assets/products/resin-trays.jpg'], ['Racer Wall Clock', 3995, 'assets/products/clock-race.jpg'],
  ['Sunflower Tufted Throw', 3495, 'assets/products/throw-sunflower.jpg'], ['Seashell Luggage Set', 7499, 'assets/products/shell-set.jpg'],
  ['The Woven Gift Basket', 0, 'assets/gifting/woven.jpg'], ['Rattan Heart Baskets', 1895, 'assets/products/basket-heart.jpg']
];
function renderSuggest(q) {
  q = q.trim().toLowerCase();
  const hits = CATALOG.filter(p => !q || p[0].toLowerCase().includes(q)).slice(0, 5);
  $('#sxRes').innerHTML = hits.length ? hits.map(p => `<li><a href="product.html"><img src="${p[2]}" alt=""><span>${esc(p[0])}</span><b>${p[1] ? inr(p[1]) : 'On enquiry'}</b></a></li>`).join('') : `<li class="none">No products for “${esc(q)}”. Try “plate” or “resin”.</li>`;
}
renderSuggest('');
$('#sxInput').addEventListener('input', e => renderSuggest(e.target.value));
$$('.search').forEach(s => s.addEventListener('click', () => openLayer($('#searchPanel'), $('#sxInput'))));

/* ---------- current page in the nav ---------- */
const here = (location.pathname.split('/').pop() || 'index.html').replace(/^([^.]+)$/, '$1.html');
[$('#nav'), sideNav].forEach(n => n && $$('a.nav-link,.side-links a,.side-sub a', n).find(a => a.getAttribute('href') === here || a.dataset.match?.split(' ').includes(here))?.setAttribute('aria-current', 'page'));

/* prototype only: one collection template stands in for every collection, so swap its heading by ?c= */
const params = new URLSearchParams(location.search), colKey = params.get('c');
const colCopy = { decor: ['Home decor', 'Cushions, throws, baskets and statement pieces that make a room feel finished.'], festive: ['Festive edit', 'Hampers, table pieces and gifts picked for the season.'], drinkware: ['Drinkware', 'Mugs and character tumblers for your everyday sip.'], resin: ['Resin art', 'Keepsakes, trays and clocks, poured by hand and made to keep.'], crockery: ['Crockery', 'Stripes, cherries and blooms. Everyday plates and table pieces that make a Tuesday dinner look planned.'] }[colKey];
if (here === 'collection.html') {
  if (colKey !== 'festive') $$('.card[data-only="festive"]').forEach(c => c.remove());
  if (colCopy) { $('.col-head h1').textContent = colCopy[0]; $('.col-head p').textContent = colCopy[1]; $('.crumbs span:last-child').textContent = colCopy[0]; document.title = colCopy[0] + ' | Pretty Petals' }
}

/* ---------- announcement ---------- */
$$('.ann-rot').forEach(r => {
  const ps = $$('p', r); let i = 0;
  if (ps.length > 1 && canMove) setInterval(() => { if (document.hidden || r.matches(':hover')) return; ps[i].classList.remove('on'); i = (i + 1) % ps.length; ps[i].classList.add('on') }, 5000);
});

/* ---------- home: the window. One pane is in focus, plays its reel and shows its product ---------- */
const row = $('.win-row');
if (row) {
  const panes = $$('.pane', row); let stopped = !canMove;
  const show = (p, first) => {
    panes.forEach(x => {
      const on = x === p, v = $('video', x); x.classList.toggle('on', on);
      $('.pane-stop', x).classList.toggle('off', stopped);
      $('.pane-stop', x).setAttribute('aria-label', stopped ? 'Play video' : 'Pause video');
      if (on && !stopped) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => { }) } else v.pause();
    });
  };
  // the middle pane is already open in the HTML; this starts its video
  show(panes[+row.dataset.start]);
  panes.forEach(p => {
    const pick = $('.pane-pick', p); let t;
    pick.addEventListener('click', () => { show(p); setTimeout(() => $('.pane-tag', p).focus({ preventScroll: true }), 520) });
    if (matchMedia('(hover:hover)').matches) { p.addEventListener('mouseenter', () => { t = setTimeout(() => p.classList.contains('on') || show(p), 140) }); p.addEventListener('mouseleave', () => clearTimeout(t)) }
    $('.pane-stop', p).addEventListener('click', () => { stopped = !stopped; show(p) });
  });
  new IntersectionObserver(([e]) => { const v = $('.pane.on video', row); if (v) e.isIntersecting && !stopped ? v.src && v.play().catch(() => { }) : v.pause() }).observe(row);
}

/* ---------- filter tabs over a grid ---------- */
$$('.tabs').forEach(g => g.addEventListener('click', e => {
  const t = e.target.closest('.tab'); if (!t) return;
  $$('.tab', g).forEach(x => x.setAttribute('aria-pressed', x === t));
  const grid = g.dataset.grid && $(g.dataset.grid), c = t.dataset.cat; if (!grid) return;
  $$(':scope>[data-cat]', grid).forEach(card => { const on = c === 'all' || card.dataset.cat.split(' ').includes(c); card.classList.toggle('hide', !on); card.classList.remove('enter'); if (on) { void card.offsetWidth; card.classList.add('enter') } });
}));

/* ---------- option groups: price, labels, buttons ---------- */
$$('.opts,.sets').forEach(g => g.addEventListener('click', e => {
  const o = e.target.closest('button'); if (!o) return;
  $$('button', g).forEach(x => x.setAttribute('aria-pressed', x === o));
  const out = g.dataset.out && $(g.dataset.out); if (out) out.textContent = o.dataset.v || o.textContent;
  if (o.dataset.price) { $$('#pdpPrice,[data-price-out]').forEach(p => p.textContent = inr(+o.dataset.price)); const b = g.dataset.buy && $(g.dataset.buy); if (b) { b.dataset.price = o.dataset.price; b.dataset.meta = o.dataset.v } }
}));

/* ---------- home: walk the shop pins ---------- */
const shopPic = $('.shop-pic');
if (shopPic) {
  let openPin = null;
  const close = back => { $('.pin-card')?.remove(); if (openPin) { openPin.setAttribute('aria-expanded', false); if (back) openPin.focus(); openPin = null } };
  // keep the open card fully inside the visible part of the photo
  const fitCard = () => {
    const c = $('.pin-card'); if (!c) return; c.style.setProperty('--ty', '0px');
    const r = c.getBoundingClientRect(), v = shopPic.parentElement.getBoundingClientRect(), up = v.top + 12 - r.top, down = v.bottom - 12 - r.bottom;
    c.style.setProperty('--ty', (up > 0 ? up : down < 0 ? down : 0) + 'px');
  };
  addEventListener('resize', fitCard);
  $$('.pin', shopPic).forEach(p => {
    p.setAttribute('aria-expanded', false);
    p.addEventListener('click', e => {
      e.stopPropagation(); const same = openPin === p; close(); if (same) return;
      openPin = p; p.setAttribute('aria-expanded', true); const d = p.dataset;
      p.insertAdjacentHTML('afterend', `<div class="pin-card" style="left:${p.style.left};top:${p.style.top};${parseFloat(p.style.left) > 60 ? '--tx:calc(-100% - 28px)' : ''}"><img src="${d.img}" alt=""><div><b>${esc(d.name)}</b>${d.price ? `<span>${d.price}</span><br>` : ''}<a href="${d.href}">${d.price ? 'View piece' : 'See the shelf'}</a></div></div>`);
      fitCard();
      // phones: pan the photo until the card and its dot are both on screen
      const v = shopPic.parentElement;
      if (v.scrollWidth > v.clientWidth) { const c = $('.pin-card').getBoundingClientRect(), b = p.getBoundingClientRect(), l = Math.min(c.left, b.left), r = Math.max(c.right, b.right); v.scrollBy({ left: (l + r) / 2 - innerWidth / 2, behavior: canMove ? 'smooth' : 'auto' }) }
    });
  });
  shopPic.addEventListener('click', e => { if (!e.target.closest('.pin-card')) close() });
  addEventListener('keydown', e => { if (e.key === 'Escape') close(true) });
  // phones: start the pan at the middle of the store
  const view = shopPic.parentElement, centre = () => { if (innerWidth <= 760) view.scrollLeft = shopPic.offsetWidth * .28 };
  centre(); addEventListener('load', centre);
}

/* ---------- home: gifts by occasion swap the photo ---------- */
const occ = $('.occ');
if (occ) {
  const links = $$('a', occ), pics = $$('.gifts-pic img');
  const on = i => { links.forEach((l, n) => l.classList.toggle('on', n === i)); pics.forEach((p, n) => p.classList.toggle('on', n === i)) };
  links.forEach((l, i) => { l.addEventListener('mouseenter', () => on(i)); l.addEventListener('focus', () => on(i)) });
}

/* ---------- resin preview: name and palette, live. The choice carries over to the order page ---------- */
const PALS = { 'Blush & gold': ['#F3D9DC', '#DFA9B4', '#6B3F4B'], 'Ocean': ['#DCEEF2', '#7FB4C8', '#1F4B5E'], 'Plum & gold': ['#7A5060', '#452A35', '#F0D9B0'], 'Pearl white': ['#FFFFFF', '#E6DDD2', '#7A5C35'] };
const make = $('#make');
if (make) {
  const svg = $('.make-prev svg'), name = $('.resin-name', svg), inp = $('#mName'), go = $('#mGo');
  let pal = 'Blush & gold';
  const fit = () => { name.setAttribute('font-size', 78); const w = name.getComputedTextLength(); if (w > 262) name.setAttribute('font-size', Math.max(24, 78 * 262 / w)) };
  const draw = () => {
    name.textContent = inp.value.trim() || 'Your name'; fit();
    const [a, b, c] = PALS[pal]; svg.style.setProperty('--a', a); svg.style.setProperty('--b', b); svg.style.setProperty('--t', c);
    go.href = 'product-custom.html?' + new URLSearchParams({ name: inp.value.trim(), palette: pal }) + '#build';
  };
  inp.addEventListener('input', draw);
  $$('.pal button', make).forEach(b => b.addEventListener('click', () => { pal = b.dataset.v; $$('.pal button', make).forEach(x => x.setAttribute('aria-pressed', x === b)); $('#mPal').textContent = pal; draw() }));
  make.addEventListener('submit', e => { e.preventDefault(); location.href = go.href });
  draw(); document.fonts.ready.then(draw);
}
if ($('#pName')) {
  if (params.get('name')) $('#pName').value = params.get('name').slice(0, 40);
  if (params.get('palette')) $$('.opts.sw button').find(b => b.dataset.v === params.get('palette'))?.click();
  $$('.co-tile[data-piece]').forEach(t => t.addEventListener('click', () => $$('.opts[data-out="#optPiece"] button').find(x => x.textContent.trim() === t.dataset.piece)?.click()));
}

/* ---------- video: play when in view, full version with sound in a dialog ---------- */
$$('video[data-inview]').forEach(v => { if (canMove) new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => { }) } else v.pause() }), { threshold: .2 }).observe(v) });
const lb = $('#lb'), lbVid = $('#lbVid');
if (lb) {
  lb.addEventListener('close', () => { lbVid.pause(); lbVid.removeAttribute('src'); lbVid.load() });
  $('#lbX').onclick = () => lb.close();
  lb.addEventListener('click', e => { if (e.target === lb) lb.close() });
  $$('.play-link[data-video]').forEach(b => b.addEventListener('click', () => { lbVid.src = b.dataset.video; lb.showModal(); lbVid.play().catch(() => { }) }));
}

/* ---------- WhatsApp button waits until the first screen is scrolled past ---------- */
const wa = $('.wa'), waShow = () => wa.classList.toggle('show', scrollY > innerHeight * .8);
addEventListener('scroll', waShow, { passive: true }); waShow();

/* ---------- product page: quantity, add to cart, wishlist, sticky phone bar ---------- */
$$('.qty').forEach(q => q.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const n = $('span', q); n.textContent = Math.max(1, +n.textContent + +b.dataset.d); q.dispatchEvent(new CustomEvent('qty', { bubbles: true }));
}));
const pdpAdd = $('.js-pdp');
if (pdpAdd) {
  const add = () => addToCart({ name: pdpAdd.dataset.name, price: +$('#pdpPrice').textContent.replace(/\D/g, ''), img: $('.pdp-gal img').getAttribute('src'), meta: ($('#optSet') || $('#optPiece'))?.textContent || '', qty: +$('#pdpQty').textContent });
  pdpAdd.addEventListener('click', add);
  $('.buybar .btn')?.addEventListener('click', add);
  if ($('.buybar')) { document.body.classList.add('has-bar'); new IntersectionObserver(([e]) => $('.buybar').classList.toggle('show', !e.isIntersecting), { rootMargin: '0px 0px 100000px 0px' }).observe(pdpAdd) }
}
$$('.pdp-wish').forEach(w => w.addEventListener('click', () => { const on = w.getAttribute('aria-pressed') !== 'true'; w.setAttribute('aria-pressed', on); toast(on ? 'Saved to your wishlist.' : 'Removed from your wishlist.') }));

/* ---------- cart page: totals follow the quantities ---------- */
const cartTable = $('main .cart-table[data-live]');
if (cartTable) {
  const sum = () => {
    let n = 0, t = 0;
    $$('tbody tr', cartTable).forEach(r => { const q = +$('.qty span', r).textContent, p = +r.dataset.price; n += q; t += p * q; $('td:last-child b', r).textContent = inr(p * q) });
    $$('[data-sub]').forEach(x => x.textContent = inr(t)); $('[data-count]').textContent = n ? `${n} ${n === 1 ? 'piece' : 'pieces'}, ready when you are.` : 'Your cart is empty.';
    const free = t >= FREE_SHIP || !n; $('[data-ship]').textContent = free ? 'Free' : 'At checkout';
    $('[data-shipmsg]').textContent = !n ? '' : free ? 'You have free delivery.' : `Add ${inr(FREE_SHIP - t)} more for free delivery.`; $('.summary .bar i').style.width = Math.min(1, t / FREE_SHIP) * 100 + '%';
  };
  cartTable.addEventListener('qty', sum);
  cartTable.addEventListener('click', e => { const b = e.target.closest('.dr-rm'); if (b) { b.closest('tr').remove(); sum() } });
}

/* ---------- collection page: filter panel, chips, sort ---------- */
(() => {
  const panel = $('aside.filters'), grid = $('#colGrid');
  if (!panel || !grid) return;
  const cards = $$('.card[data-f]', grid), chips = $$('.fchip', panel), bar = $('.chips'), count = $('#colCount'), empty = $('.fempty');
  const tbar = $('.col-bar'), promo = $('.col-promo', grid);
  cards.forEach((c, i) => c.dataset.i = i);
  const facetOf = c => c.closest('[data-facet]').dataset.facet;
  const label = c => [...c.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim();
  const isOn = c => c.getAttribute('aria-pressed') === 'true';
  const chipFor = (f, v) => $(`[data-facet="${f}"] .fchip[data-v="${v}"]`, panel);
  // price options carry "min-max" and read data-price; the rest match "facet:value" tags in data-f
  const hit = (card, f, v) => {
    if (f === 'price' && !card.dataset.price) return false;
    if (f !== 'price') return card.dataset.f.split(' ').includes(f + ':' + v);
    const [lo, hi] = v.split('-'), p = +card.dataset.price;
    return p >= +lo && (hi === '' || p <= +hi);
  };
  const picked = () => chips.filter(isOn).reduce((m, c) => ((m[facetOf(c)] ||= []).push(c.dataset.v), m), {});
  // options in one facet widen (OR); different facets narrow (AND)
  const passes = (card, sel, skip) => Object.entries(sel).every(([f, vs]) => f === skip || vs.some(v => hit(card, f, v)));
  const items = n => n + (n === 1 ? ' piece' : ' pieces');
  const render = () => {
    const sel = picked(), shown = cards.filter(c => passes(c, sel)), n = chips.filter(isOn).length;
    cards.forEach(c => c.classList.toggle('f-out', !shown.includes(c)));
    // each option shows how many pieces it would give, given the picks in the other facets
    chips.forEach(c => {
      const f = facetOf(c), k = cards.filter(x => passes(x, sel, f) && hit(x, f, c.dataset.v)).length;
      $('small', c).textContent = k; c.disabled = !k && !isOn(c);
    });
    count.textContent = items(shown.length);
    if (promo) promo.hidden = n > 0;  // the custom-piece card only sits in the full, unfiltered grid
    empty.hidden = shown.length > 0;
    $$('.fclear', panel).forEach(b => b.disabled = !n);
    $('.fapply', panel).textContent = 'Show ' + items(shown.length);
    bar.innerHTML = chips.filter(isOn).map(c => `<button type="button" data-facet="${facetOf(c)}" data-v="${c.dataset.v}" aria-label="Remove filter: ${label(c)}">${label(c)}</button>`).join('') + (n ? '<button type="button" class="chips-clear">Clear all</button>' : '');
    $('#fCount').textContent = n ? ` (${n})` : '';
  };
  const toggle = (c, on = !isOn(c)) => { c.setAttribute('aria-pressed', on); render() };
  const clear = () => { chips.forEach(c => c.setAttribute('aria-pressed', 'false')); render() };
  panel.addEventListener('click', e => {
    const h = e.target.closest('.fsec-h');
    if (h) return h.setAttribute('aria-expanded', h.closest('.fsec').classList.toggle('open'));
    const c = e.target.closest('.fchip'); if (c && !c.disabled) return toggle(c);
    if (e.target.closest('.fclear')) clear();
  });
  bar.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; b.classList.contains('chips-clear') ? clear() : toggle(chipFor(b.dataset.facet, b.dataset.v), false); $('#filterBtn').focus() });
  empty.addEventListener('click', e => { if (e.target.closest('.fclear')) clear() });
  $('#filterBtn').addEventListener('click', e => { openLayer(panel); document.body.classList.add('filters-open'); e.currentTarget.setAttribute('aria-expanded', true) });
  $$('[data-filters-close]').forEach(b => b.addEventListener('click', closeLayers));

  const dd = $('.cb-sort'), sb = $('.cb-btn', dd);
  const closeSort = () => { dd.classList.remove('open'); sb.setAttribute('aria-expanded', 'false') };
  sb.addEventListener('click', () => sb.setAttribute('aria-expanded', dd.classList.toggle('open')));
  document.addEventListener('click', e => { if (!dd.contains(e.target)) closeSort() });
  dd.addEventListener('keydown', e => { if (e.key === 'Escape') { closeSort(); sb.focus() } });
  const pr = (c, none) => c.dataset.price ? +c.dataset.price : none;
  const sorters = { best: (a, b) => a.dataset.i - b.dataset.i, new: (a, b) => hit(b, 'tag', 'new') - hit(a, 'tag', 'new') || a.dataset.i - b.dataset.i, asc: (a, b) => pr(a, 1e9) - pr(b, 1e9), desc: (a, b) => pr(b, -1) - pr(a, -1) };
  const slot = promo ? [...grid.children].indexOf(promo) : -1;
  const sortBy = li => {
    $$('[role="option"]', dd).forEach(o => o.setAttribute('aria-selected', o === li));
    $('#sortLabel').textContent = li.textContent;
    const order = [...cards].sort(sorters[li.dataset.sort]);
    if (promo) order.splice(slot, 0, promo);
    order.forEach(el => grid.append(el)); closeSort(); sb.focus(); render();
  };
  $$('[role="option"]', dd).forEach(li => {
    li.addEventListener('click', () => sortBy(li));
    li.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sortBy(li) } });
  });
  if (colKey === 'festive') chipFor('occ', 'festive')?.setAttribute('aria-pressed', 'true');
  ({ crockery: ['plates', 'salt-pepper'], drinkware: ['drinkware'], resin: ['resin'], decor: ['cushions', 'furniture', 'baskets', 'clocks'] }[colKey] || []).forEach(v => chipFor('type', v)?.setAttribute('aria-pressed', 'true'));
  render();
})();

/* ---------- forms and links that arrive with the Shopify build ---------- */
$$('form[data-demo]').forEach(f => f.addEventListener('submit', e => { e.preventDefault(); toast(f.dataset.demo); f.reset() }));
$$('a[href="#"]:not([onclick])').forEach(a => a.addEventListener('click', e => { e.preventDefault(); toast('This goes live with the full Shopify store.') }));
$$('[data-copy]').forEach(b => b.addEventListener('click', () => { navigator.clipboard?.writeText(b.dataset.copy); toast('Gift card code copied.') }));
const q = params.get('q');
if (q) $$('[data-query]').forEach(el => el.tagName === 'INPUT' ? el.value = q : el.textContent = q);
