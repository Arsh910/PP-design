/* Pretty Petals: shared behaviour for every page (design prototype).
   Each block checks its elements exist, so one file serves all templates.
   In the Shopify build: cart -> /cart/add.js + cart drawer section, search -> /search/suggest.json. */

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const canMove = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const inr = n => '₹' + n.toLocaleString('en-IN');
const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>';

/* ---------- shared overlays: toast, cart drawer, search panel and menu ---------- */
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
  <nav class="side-links"><a href="collections.html" data-match="collection.html product.html">Shop</a><div class="side-cats"><a href="collection.html?c=crockery">Crockery</a><a href="collection.html?c=decor">Home decor</a><a href="collection.html?c=drinkware">Drinkware</a><a href="collection.html?c=resin">Resin art</a></div><a href="gifting.html">Gifting</a><a href="product-custom.html">Custom orders</a><a href="about.html">Our story</a><a href="contact.html">Visit us</a></nav>
  <nav class="side-sub"><a href="login.html">My account</a><a href="faq.html">FAQs</a><a href="https://ig.me/m/prettypetals.home" target="_blank" rel="noopener">Message the shop</a></nav>
  <a class="side-promo" href="gifting.html"><img src="assets/gifting/woven.jpg" alt="" loading="lazy"><b>Festive hampers, made to order</b></a>
</aside>
`);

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

/* ---------- prototype cart shared by pages in this tab ---------- */
const FREE_SHIP = 2499;
const bagKey = 'pretty-petals:bag';
function loadBag() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(bagKey));
    if (Array.isArray(saved?.cart)) return saved;
  } catch { /* Private browsing may disable storage. */ }
  return {cart:[], giftWrap:false, note:''};
}
let {cart, giftWrap, note} = loadBag();
function saveBag() {
  try { sessionStorage.setItem(bagKey, JSON.stringify({cart, giftWrap, note})) }
  catch { /* The current drawer still works without storage. */ }
}
const RECS = [
  { name: 'Blossom Plate', meta: 'Everyday Plate', price: 695, img: 'assets/shop/plate-blossom.jpg' },
  { name: 'Character Tumblers', meta: 'Drinkware', price: 899, img: 'assets/shop/tumbler-set.jpg' },
  { name: 'Dice Salt & Pepper', meta: 'Set of two', price: 645, img: 'assets/shop/sp-dice.jpg' },
  { name: 'Floral Resin Trays', meta: 'Resin Art', price: 1995, img: 'assets/shop/resin-trays.jpg' }
];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cartTable = $('main .cart-table[data-live]');
function renderBagPage(count, sub) {
  if (!cartTable) return;
  $('#cartEmpty').hidden = !!count;
  $('.cart-wrap').hidden = !count;
  $('[data-count]').textContent = count ? count + (count === 1 ? ' piece' : ' pieces') : 'Your cart is empty.';
  $('tbody', cartTable).innerHTML = cart.map((item,i) => `<tr>
    <td><div class="cline"><img src="${esc(item.img)}" alt=""><div><b>${esc(item.name)}</b><span>${esc(item.meta)}</span><br><button class="dr-rm" data-rm="${i}">Remove</button></div></div></td>
    <td><div class="qty"><button data-q="${i}" data-d="-1" aria-label="One fewer ${esc(item.name)}" ${item.qty === 1 ? 'disabled' : ''}>−</button><span>${item.qty}</span><button data-q="${i}" data-d="1" aria-label="One more ${esc(item.name)}">+</button></div></td>
    <td><b>${inr(item.qty * item.price)}</b></td>
  </tr>`).join('');
  $$('[data-sub]').forEach(el => el.textContent = inr(sub));
  $('[data-ship]').textContent = sub >= FREE_SHIP ? 'Free' : 'At checkout';
  $('[data-shipmsg]').textContent = $('#drShipMsg').textContent;
  $('.summary .bar i').style.width = $('#drShipBar').style.width;
  $('.summary input').checked = giftWrap;
  $('#gnote').value = note;
  $('#gnote').parentElement.hidden = !giftWrap;
}
const minus = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>', plus = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M12 6v12"/></svg>';
function renderCart() {
  const count = cart.reduce((a, x) => a + x.qty, 0), sub = cart.reduce((a, x) => a + x.qty * x.price, 0);
  if (!count) { giftWrap = false; note = '' }
  $$('#cartN').forEach(n => { n.textContent = count; n.hidden = !count });
  $('#cartBtn')?.setAttribute('aria-label', 'Cart (' + count + ')');
  $('#drNote').value = note;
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
  renderBagPage(count, sub);
  saveBag();
  const gb = $('#drGiftBtn');
  gb.setAttribute('aria-pressed', giftWrap); gb.textContent = giftWrap ? 'Added' : 'Add';
  $('#drGift').classList.toggle('on', giftWrap);
  $('#drRecs').innerHTML = RECS.filter(r => !cart.some(x => x.name === r.name)).slice(0, 3).map(r => `<li>
    <img src="${r.img}" alt="" loading="lazy">
    <div><b class="dr-name">${esc(r.name)}</b><span class="dr-price">${inr(r.price)}</span></div>
    <button type="button" class="dr-add" data-rec="${esc(r.name)}" aria-label="Add ${esc(r.name)} to cart">Add</button></li>`).join('');
}
function editLine(e) {
  const q = e.target.closest('[data-q]'), rm = e.target.closest('[data-rm]');
  const sel = q && `[data-q="${q.dataset.q}"][data-d="${q.dataset.d}"]`;
  if (q) { const it = cart[q.dataset.q]; it.qty = Math.max(1, it.qty + +q.dataset.d) }
  if (rm) cart.splice(rm.dataset.rm, 1);
  if (q || rm) {
    renderCart();
    const b = sel && $(sel,e.currentTarget);
    const fallback = e.currentTarget === cartTable ? $('button:not(:disabled)',cartTable) || $('#cartEmpty a') : $('#cartDrawer .dr-x');
    (b && !b.disabled ? b : fallback).focus();
  }
}
$('#drItems').addEventListener('click', editLine);
cartTable?.addEventListener('click', editLine);
$('.summary input')?.addEventListener('change', e => { giftWrap = e.target.checked; renderCart() });
$$('#drNote,#gnote').forEach(field => field.addEventListener('input', () => {
  note = field.value;
  const other = field.id === 'drNote' ? $('#gnote') : $('#drNote');
  if (other) other.value = note;
  saveBag();
}));
addEventListener('pageshow', e => {
  if (e.persisted) { ({cart, giftWrap, note} = loadBag()); closeLayers(); renderCart() }
});
$('#drGiftBtn').addEventListener('click', () => { giftWrap = !giftWrap; renderCart(); if (giftWrap) $('#drNote').focus() });
$('#drRecs').addEventListener('click', e => {
  const b = e.target.closest('[data-rec]'); if (!b) return;
  cart.push({ ...RECS.find(r => r.name === b.dataset.rec), qty:1, meta:'' });
  renderCart(); toast(b.dataset.rec + ' added to your cart.'); $('.dr-x', $('#cartDrawer')).focus();
});
function addToCart(item) {
  if (item.name === 'Wristwatch Coffee Table Set' && !item.meta.includes(' · ')) {
    item.meta = (item.meta || 'Nesting pair') + ' · Antique gold';
  }
  const hit = cart.find(x => x.name === item.name && x.price === item.price && x.meta === (item.meta || ''));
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
  addToCart({ name: b.dataset.name, price: +(b.dataset.price || card?.dataset.price || 0), img: b.dataset.img || card?.querySelector('img')?.getAttribute('src') || '', meta: card ? '' : b.dataset.meta || '' });
});

/* ---------- predictive search (sample catalogue) ---------- */
const CATALOG = [
  ['Ma Chérie Plate', 695, 'assets/shop/plate-cherie.jpg'], ['Lemon Stripe Plate', 695, 'assets/shop/plate-lemon.jpg'], ['Sunflower Tufted Cushion', 1295, 'assets/shop/cushion-sunflower.jpg'],
  ['Character Tumblers', 899, 'assets/shop/tumbler-set.jpg'], ['The Floral Hamper', 0, 'assets/gifting/floral.jpg'], ['Blossom Plate', 695, 'assets/shop/plate-blossom.jpg'],
  ['Watermelon Plate', 795, 'assets/shop/plate-watermelon.jpg'], ['Blue Vine Plate', 695, 'assets/shop/plate-vine.jpg'], ['Pineapple Salt & Pepper', 595, 'assets/shop/sp-pineapple.jpg'],
  ['Dice Salt & Pepper', 645, 'assets/shop/sp-dice.jpg'], ['Wristwatch Coffee Table Set', 24999, 'assets/shop/watch-table.jpg'], ['Faith Keepsake Stand', 2495, 'assets/shop/resin-faith.jpg'],
  ['Floral Resin Trays', 1995, 'assets/shop/resin-trays.jpg'], ['Racer Wall Clock', 3995, 'assets/shop/clock-race.jpg'],
  ['Sunflower Tufted Throw', 3495, 'assets/shop/throw-sunflower.jpg'], ['Seashell Luggage Set', 7499, 'assets/shop/shell-set.jpg'],
  ['The Wooden Gift Box', 0, 'assets/gifting/wooden.jpg'], ['The Pink Frame Hamper', 0, 'assets/gifting/pink-frame.jpg'],
  ['The Woven Gift Basket', 0, 'assets/gifting/woven.jpg'], ['Rattan Heart Baskets', 1895, 'assets/shop/basket-heart.jpg']
];
const products = CATALOG.map(([name, price, img]) => {
  const id = img.split('/').pop().replace('.jpg', '');
  const url = id === 'watch-table' ? 'product.html' : 'product.html?item=' + id;
  return {id, name, price, img, url};
});
function matches(query) {
  const normal = str => str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/s\b/g, '');
  const words = normal(query.trim()).split(/\s+/).filter(w => w !== 'and' && w !== '&');
  return products.filter(p => {
    const label = normal(p.name + (p.price ? '' : ' gift hamper'));
    return words.every(word => label.includes(word));
  });
}
function renderSuggest(q) {
  const hits = matches(q).slice(0, 5);
  $('#sxRes').innerHTML = hits.length ? hits.map(p => `<li><a href="${p.url}"><img src="${p.img}" alt=""><span>${esc(p.name)}</span><b>${p.price ? inr(p.price) : 'On enquiry'}</b></a></li>`).join('') : `<li class="none">No products for “${esc(q)}”. Try “plate” or “resin”.</li>`;
}
function productCard(p) {
  const add = p.price ? `<button class="qadd" data-name="${esc(p.name)}" data-price="${p.price}" aria-label="Add ${esc(p.name)} to cart">+</button>`
    : '<a class="qadd qenq" href="https://ig.me/m/prettypetals.home" target="_blank" rel="noopener">Enquire</a>';
  return `<article class="card"><div class="im"><a href="${p.url}" aria-label="${esc(p.name)}" tabindex="-1"></a><img loading="lazy" src="${p.img}" alt="${esc(p.name)}">${add}</div>
    <div class="info"><h3 class="name"><a href="${p.url}">${esc(p.name)}</a></h3><p class="price">${p.price ? inr(p.price) : 'On enquiry'}</p></div></article>`;
}
renderSuggest('');
$('#sxInput').addEventListener('input', e => renderSuggest(e.target.value));
$$('.search').forEach(s => s.addEventListener('click', () => openLayer($('#searchPanel'), $('#sxInput'))));

/* ---------- current page in the nav ---------- */
const here = (location.pathname.split('/').pop() || 'index.html').replace(/^([^.]+)$/, '$1.html');
[$('#nav'), sideNav].forEach(n => n && $$('a.nav-link,.side-links a,.side-sub a', n).find(a => a.getAttribute('href') === here || a.dataset.match?.split(' ').includes(here))?.setAttribute('aria-current', 'page'));

/* prototype only: one collection template stands in for every collection, so swap its heading by ?c= */
const params = new URLSearchParams(location.search), colKey = params.get('c');
const colCopy = {
  table: ['Salt & pepper', 'A pair of pineapples or a roll of the dice for the table.'],
  cushions: ['Cushions and throws', 'Tufted sunflowers for your sofa.'],
  clocks: ['Wall clocks', 'Clocks from our Zirakpur showroom.'],
  housewarming: ['Housewarming gifts', 'For the first meal in a new home.'],
  birthday: ['Birthday gifts', 'For their favourite corner of the house.'],
  decor: ['Home decor', 'Cushions, throws, baskets and statement pieces that make a room feel finished.'], festive: ['Festive edit', 'Hampers, table pieces and gifts picked for the season.'], drinkware: ['Drinkware', 'Mugs and character tumblers for your everyday sip.'], resin: ['Resin art', 'Keepsakes, trays and clocks, poured by hand and made to keep.'], crockery: ['Crockery', 'Stripes, cherries and blooms. Everyday plates and table pieces that make a Tuesday dinner look planned.'] }[colKey];
if (here === 'collection.html') {
  if (colKey !== 'festive') $$('.card[data-only="festive"]').forEach(c => c.remove());
  if (colCopy) { $('.col-head h1').textContent = colCopy[0]; $('.col-head p').textContent = colCopy[1]; $('.crumbs span:last-child').textContent = colCopy[0]; document.title = colCopy[0] + ' | Pretty Petals' }
}

/* The prototype uses a single product template, including search and shelf links. */
if ($('#results')) {
  const term = params.get('q') ?? 'plates';
  $$('[data-query]').forEach(el => el.tagName === 'INPUT' ? el.value = term : el.textContent = term || 'Everything');
  const hits = matches(term);
  $('#resultCount').textContent = hits.length ? hits.length + (hits.length === 1 ? ' piece' : ' pieces') : 'No matches. Try “plates”, “resin” or “hamper”.';
  $('#results').innerHTML = hits.map(productCard).join('');
}
const descriptions = {
  'plate-cherie': 'Cherries on pink stripes, finished with a fine red rim and a little French greeting.',
  'plate-lemon': 'A sprig of lemons on sky-blue stripes. Pair it with the cherry plate for a mismatched table.',
  'plate-vine': 'A fine blue vine circles the rim, leaving the centre clear for whatever you’re serving.',
  'plate-watermelon': 'A watermelon slice with a green rim and painted black seeds.',
  'plate-blossom': 'Little pink flowers scattered across a cream plate with a red rim.',
  'cushion-sunflower': 'Raised yellow petals and long green stems on a cream cushion. Pair it with the matching throw.',
  'throw-sunflower': 'A cream throw with tufted sunflowers and a fringed edge.',
  'tumbler-set': 'Colourful tumblers with matching lids and straws. Message us for the designs on the shelf today.',
  'sp-pineapple': 'Two little pineapples with green crowns, one for salt and one for pepper.',
  'sp-dice': 'A red die and a white die for the table, with a matching black tray.',
  'shell-set': 'Aqua luggage with moulded shell ridges and a smaller matching case.',
  'basket-heart': 'Woven baskets with heart details for keeping small things together on a shelf.',
  'clock-race': 'A black dial with a different little car at each hour.',
  'resin-faith': 'Round devotional keepsakes with pressed flowers. Ask the studio about a custom design.',
  'resin-trays': 'Flower-shaped resin trays with gold edges and petal details.',
};
const selected = products.find(p => p.id === params.get('item'));
if (here === 'product.html' && selected && selected.id !== 'watch-table') {
  const p = selected;
  document.title = p.name + ' | Pretty Petals';
  $('.pdp-gal').innerHTML = `<div><img src="${p.img.replace('assets/shop/', 'assets/products/')}" alt="${esc(p.name)}"></div>`;
  $('.pdp-info h1').textContent = p.name;
  $('.crumbs span:last-child').textContent = p.name;
  $$('#pdpPrice,[data-price-out]').forEach(el => el.textContent = p.price ? inr(p.price) : 'On enquiry');
  $('.pdp-lead').textContent = descriptions[p.id] || 'A made-to-order gift from our Zirakpur store. Message us to choose the contents and confirm the price.';
  $$('.pdp-info .opt').forEach(group => group.remove());
  $('.js-pdp').dataset.name = p.name;
  if (!p.price) {
    $('.buybar').remove();
    $('.pdp-buy').innerHTML = '<a href="https://ig.me/m/prettypetals.home" target="_blank" rel="noopener" class="btn btn-solid">Enquire about this gift</a>';
    $('.pdp-fine').remove();
  }
  $('.pdp-info .acc').innerHTML = `<details open><summary>Gifting</summary><div class="body">We wrap gifts by hand at the shop. You can add a note in your cart.</div></details>
    <details><summary>Delivery and returns</summary><div class="body"><a class="tlink" href="policy.html"><span>Read our delivery and returns policy</span></a></div></details>`;
  const related = products.filter(other => other !== p);
  const family = p.id.split('-')[0];
  const rank = item => item.id.startsWith(family + '-') ? 0 : Boolean(item.price) === Boolean(p.price) ? 1 : 2;
  related.sort((a,b) => rank(a) - rank(b));
  $('.pgrid-static').innerHTML = related.slice(0,4).map(productCard).join('');
  $('.sec-row .tlink').href = 'collection.html';
  $('.sec-row .tlink span').textContent = 'Shop all pieces';
}
$$('.card, .pin').forEach(el => {
  const image = el.dataset.img || $('img', el)?.getAttribute('src');
  const item = products.find(p => p.img === image);
  if (!item) return;
  if (el.matches('.pin')) el.dataset.href = item.url;
  else $$('a[href="product.html"]', el).forEach(a => a.href = item.url);
});

if ($('.pdp-gal')) {
  const slides = $$('.pdp-gal > div');
  if (slides.length > 1) slides.forEach((slide,i) => slide.dataset.count = (i + 1) + ' / ' + slides.length);
  const viewer = document.createElement('dialog');
  viewer.className = 'photo-view';
  viewer.setAttribute('aria-label', 'Product photo');
  viewer.innerHTML = `<img alt=""><button aria-label="Close photo" class="dr-x">${X}</button>`;
  document.body.append(viewer);
  viewer.addEventListener('click', () => viewer.close());
  $$('.pdp-gal img').forEach(img => {
    const button = document.createElement('button');
    button.className = 'pdp-zoom';
    button.setAttribute('aria-label', 'Enlarge ' + img.alt);
    button.addEventListener('click', () => {
      $('img',viewer).src = img.src;
      $('img',viewer).alt = img.alt;
      viewer.showModal();
    });
    img.after(button);
  });
}

/* The shop window expands on desktop and snaps to a reel on touch screens. */
const row = $('.win-row');
if (row) {
  const panes = $$('.pane', row);
  const narrow = matchMedia('(max-width:800px)');
  let current = 0, stopped = !canMove, visible = false;
  function show(index) {
    current = index;
    panes.forEach((p, i) => {
      const v = $('video', p), stop = $('.pane-stop', p);
      p.classList.toggle('on', i === index);
      stop.classList.toggle('off', stopped);
      stop.setAttribute('aria-label', stopped ? 'Play video' : 'Pause video');
      if (i === index && visible && !stopped) {
        if (!v.src) v.src = v.dataset.src;
        v.play().catch(() => {});
      } else v.pause();
    });
    $('.reel-nav span').textContent = (index + 1) + ' / ' + panes.length;
  }
  function select(index) {
    show(index);
    if (narrow.matches) {
      const box = panes[index].getBoundingClientRect();
      row.scrollBy({left:box.left + box.width / 2 - innerWidth / 2, behavior:canMove ? 'smooth' : 'instant'});
    }
  }
  panes.forEach((p, i) => {
    let timer;
    $('.pane-pick', p).addEventListener('click', () => {
      select(i);
      $('.pane-tag', p).focus({preventScroll:true});
    });
    p.addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse' && !narrow.matches && current !== i)
        timer = setTimeout(() => show(i), 220);
    });
    p.addEventListener('pointerleave', () => clearTimeout(timer));
    $('.pane-stop', p).addEventListener('click', () => { stopped = !stopped; show(i) });
  });
  $$('.reel-nav button').forEach((btn, i) => btn.addEventListener('click', () =>
    select((current + (i ? 1 : -1) + panes.length) % panes.length)));
  let settle;
  row.addEventListener('scroll', () => {
    clearTimeout(settle);
    settle = setTimeout(() => {
      if (!narrow.matches) return;
      const index = panes.findIndex(p => {
        const box = p.getBoundingClientRect();
        return box.left <= innerWidth / 2 && box.right >= innerWidth / 2;
      });
      if (index >= 0 && index !== current) show(index);
    }, 100);
  });
  narrow.addEventListener('change', () => show(0));
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; show(current) }).observe(row);
}

/* The first two rows are an edit. Each filter still searches the full shelf. */
$$('.tabs').forEach(group => {
  const grid = group.dataset.grid && $(group.dataset.grid);
  if (!grid) return;
  const cards = $$(':scope > [data-cat]', grid);
  const more = $('.best-more button', group.closest('section'));
  let expanded = false;
  function render() {
    const cat = $('.tab[aria-pressed=true]', group).dataset.cat;
    const limit = more ? 2 * Number(getComputedStyle(grid).getPropertyValue('--c')) : Infinity;
    let total = 0;
    cards.forEach(card => {
      const match = cat === 'all' || card.dataset.cat.split(' ').includes(cat);
      if (match) total++;
      card.classList.toggle('hide', !match || (!expanded && total > limit));
    });
    if (more) {
      more.hidden = total <= limit;
      more.setAttribute('aria-expanded', expanded);
      more.textContent = expanded ? 'Show fewer pieces' : 'Show more pieces';
    }
  }
  group.addEventListener('click', e => {
    const tab = e.target.closest('.tab');
    if (!tab) return;
    $$('.tab', group).forEach(x => x.setAttribute('aria-pressed', x === tab));
    expanded = false;
    render();
  });
  more?.addEventListener('click', () => {
    expanded = !expanded;
    render();
    if (!expanded) group.scrollIntoView({block:'start'});
  });
  if (more) addEventListener('resize', render);
  render();
});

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
  const view = shopPic.parentElement, centre = () => { if (innerWidth <= 760) view.scrollLeft = (view.scrollWidth - view.clientWidth) / 2 };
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
$$('video[data-inview]').forEach(video => {
  const toggle = document.createElement('button');
  toggle.className = 'pane-stop';
  video.after(toggle);
  let enabled = canMove;
  const reflectPlayback = () => {
    toggle.setAttribute('aria-label', video.paused ? 'Play video' : 'Pause video');
    toggle.innerHTML = video.paused
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4v16l14-8z"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>';
  };
  const play = () => {
    if (!video.src) video.src = video.dataset.src;
    video.play().catch(reflectPlayback);
  };
  reflectPlayback();
  video.addEventListener('play', reflectPlayback);
  video.addEventListener('pause', reflectPlayback);
  toggle.addEventListener('click', () => {
    enabled = video.paused;
    if (enabled) play();
    else video.pause();
  });
  new IntersectionObserver(([entry]) => {
    if (enabled && entry.isIntersecting) play();
    else video.pause();
  }, {threshold:0.2}).observe(video);
});
const lb = $('#lb'), lbVid = $('#lbVid');
if (lb) {
  lb.addEventListener('close', () => { lbVid.pause(); lbVid.removeAttribute('src'); lbVid.load() });
  $('#lbX').onclick = () => lb.close();
  lb.addEventListener('click', e => { if (e.target === lb) lb.close() });
  $$('.play-link[data-video]').forEach(b => b.addEventListener('click', () => { lbVid.src = b.dataset.video; lb.showModal(); lbVid.play().catch(() => { }) }));
}

/* On small screens footer headings become disclosures. */
const compactFooter = matchMedia('(max-width:700px)');
function layoutFooter() {
  $$('.fgrid h3').forEach(heading => {
    const label = heading.textContent;
    if (!compactFooter.matches) { heading.textContent = label; return }
    const toggle = document.createElement('button');
    toggle.textContent = label;
    toggle.setAttribute('aria-expanded', 'false');
    toggle.addEventListener('click', () => toggle.setAttribute('aria-expanded', toggle.getAttribute('aria-expanded') !== 'true'));
    heading.replaceChildren(toggle);
  });
}
layoutFooter();
compactFooter.addEventListener('change', layoutFooter);

/* ---------- product page: quantity, add to cart, wishlist, sticky phone bar ---------- */
$$('.pdp .qty').forEach(q => q.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const n = $('span', q); n.textContent = Math.max(1, +n.textContent + +b.dataset.d);
}));
const pdpAdd = $('.js-pdp');
if (pdpAdd) {
  const add = () => {
    const choices = $$('#optSet,#optFin,#optPiece,#optSize,#optPal').map(el => el.textContent);
    const custom = ['#pName','#pDate','#pFlower','#pNote'].map(id => $(id)?.value.trim()).filter(value => value && value !== 'None');
    addToCart({
      name:pdpAdd.dataset.name, price:+$('#pdpPrice').textContent.replace(/\D/g, ''),
      img:$('.pdp-gal img').getAttribute('src'), meta:[...choices, ...custom].join(' · '), qty:+$('#pdpQty').textContent
    });
  };
  pdpAdd.addEventListener('click', add);
  $('.buybar .btn')?.addEventListener('click', add);
  if ($('.buybar')) { document.body.classList.add('has-bar'); new IntersectionObserver(([e]) => $('.buybar').classList.toggle('show', !e.isIntersecting), { rootMargin: '0px 0px 100000px 0px' }).observe(pdpAdd) }
}
$$('.pdp-wish').forEach(w => w.addEventListener('click', () => { const on = w.getAttribute('aria-pressed') !== 'true'; w.setAttribute('aria-pressed', on); toast(on ? 'Saved to your wishlist.' : 'Removed from your wishlist.') }));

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
  // the custom-piece card stretches over whatever cells are left, so the last row is always full
  const fitPromo = () => {
    if (!promo) return;
    const c = +getComputedStyle(grid).getPropertyValue('--c') || 2, span = c - cards.length % c;
    promo.style.gridColumn = 'span ' + span; promo.classList.toggle('wide', span > 1);
  };
  addEventListener('resize', fitPromo);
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
    fitPromo();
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
  if (['housewarming', 'birthday'].includes(colKey)) chipFor('occ', colKey)?.setAttribute('aria-pressed', 'true');
  ({ table: ['salt-pepper'], cushions: ['cushions'], clocks: ['clocks'], crockery: ['plates', 'salt-pepper'], drinkware: ['drinkware'], resin: ['resin'], decor: ['cushions', 'furniture', 'baskets', 'clocks'] }[colKey] || []).forEach(v => chipFor('type', v)?.setAttribute('aria-pressed', 'true'));
  render();
})();

/* ---------- forms and links that arrive with the Shopify build ---------- */
$$('form[data-demo]').forEach(f => f.addEventListener('submit', e => { e.preventDefault(); toast(f.dataset.demo); f.reset() }));
$$('a[href="#"]:not([onclick])').forEach(a => a.addEventListener('click', e => { e.preventDefault(); toast('This goes live with the full Shopify store.') }));
$$('[data-copy]').forEach(b => b.addEventListener('click', () => { navigator.clipboard?.writeText(b.dataset.copy); toast('Gift card code copied.') }));
