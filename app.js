// ---------- Utilities ----------
const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));
const currency = n => '₹' + Number(n).toLocaleString('en-IN');

// SVG emoji thumbnail (data URI, no network)
const makeThumb = (emoji, bg1 = '%237c5cff', bg2 = '%2300ffd5') =>
  'data:image/svg+xml;utf8,' + encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 480'>
      <defs><linearGradient id='g' x1='0' x2='1' y1='0' y2='1'>
        <stop offset='0%' stop-color='${decodeURIComponent(bg1)}' stop-opacity='.35'/>
        <stop offset='100%' stop-color='${decodeURIComponent(bg2)}' stop-opacity='.35'/>
      </linearGradient></defs>
      <rect width='600' height='480' fill='url(%23g)'/>
      <g font-family='Segoe UI Emoji' font-size='200' text-anchor='middle'>
        <text x='300' y='290'>${emoji}</text>
      </g>
    </svg>`
  );

// ---------- Product Catalog ----------
const PRODUCTS = [
  {id:'p1', name:'Aurora Headphones', price:1999, desc:'Crystal sound. 30h battery.', img: makeThumb('🎧')},
  {id:'p2', name:'Nebula Mug',       price: 399, desc:'Keeps coffee stellar.',      img: makeThumb('☕')},
  {id:'p3', name:'Lumen Keyboard',    price:2899, desc:'Tactile, per-key glow.',     img: makeThumb('⌨️')},
  {id:'p4', name:'Comet Backpack',    price:1499, desc:'Sleek. Water-repellent.',    img: makeThumb('🎒')},
  {id:'p5', name:'Starlit Lamp',      price: 899, desc:'Soft ambient aura.',         img: makeThumb('🪔')},
  {id:'p6', name:'Orbit Mouse',       price: 699, desc:'Ergonomic & precise.',       img: makeThumb('🖱️')}
];

// ---------- Persistence ----------
const KEYS = { cart:'gm_cart', wallet:'gm_wallet', orders:'gm_orders' };
const state = {
  cart: JSON.parse(localStorage.getItem(KEYS.cart) || '{}'),  // { productId: qty }
  wallet: Number(localStorage.getItem(KEYS.wallet) || 0),
  orders: JSON.parse(localStorage.getItem(KEYS.orders) || '[]')
};
const save = () => {
  localStorage.setItem(KEYS.cart, JSON.stringify(state.cart));
  localStorage.setItem(KEYS.wallet, String(state.wallet));
  localStorage.setItem(KEYS.orders, JSON.stringify(state.orders));
};

// ---------- Rendering ----------
function renderProducts(list = PRODUCTS){
  const wrap = $('#products');
  wrap.innerHTML = '';
  list.forEach(p => {
    const el = document.createElement('article');
    el.className = 'product';
    el.innerHTML = `
      <div class="thumb"><img alt="${p.name}" src="${p.img}" loading="lazy"></div>
      <div class="p-body">
        <div class="p-title">${p.name}</div>
        <div class="p-desc">${p.desc}</div>
        <div class="p-row">
          <div class="price">${currency(p.price)}</div>
          <button class="primary" data-add="${p.id}">Add</button>
        </div>
      </div>`;
    wrap.appendChild(el);
  });

  // delegate clicks for Add buttons
  wrap.addEventListener('click', e => {
    const btn = e.target.closest('button[data-add]');
    if(!btn) return;
    const id = btn.getAttribute('data-add');
    state.cart[id] = (state.cart[id] || 0) + 1;
    save();
    renderCart();
  }, { once:false });
}

function computeTotals(){
  let subtotal = 0;
  for(const [id, qty] of Object.entries(state.cart)){
    const p = PRODUCTS.find(x=>x.id===id);
    if(!p) continue;
    subtotal += p.price * qty;
  }
  const tax = Math.round(subtotal * 0.18);
  return { subtotal, tax, total: subtotal + tax };
}

function renderCart(){
  const list = $('#cartItems');
  list.innerHTML = '';
  const entries = Object.entries(state.cart);

  if(entries.length === 0){
    list.innerHTML = `<div class="muted" style="text-align:center; padding:16px">Your cart is empty.</div>`;
  } else {
    entries.forEach(([id, qty]) => {
      const p = PRODUCTS.find(x=>x.id===id);
      const row = document.createElement('div');
      row.className = 'c-item';
      row.innerHTML = `
        <img class="c-thumb" src="${p.img}" alt="${p.name}">
        <div>
          <div style="font-weight:700">${p.name}</div>
          <div class="muted" style="font-size:12px">${currency(p.price)} each</div>
        </div>
        <div style="display:flex; align-items:center; gap:8px">
          <div class="qty">
            <button data-dec="${id}" aria-label="Decrease">−</button>
            <span aria-live="polite">${qty}</span>
            <button data-inc="${id}" aria-label="Increase">+</button>
          </div>
          <button class="btn-outline" data-remove="${id}">Remove</button>
        </div>
      `;
      list.appendChild(row);
    });

    // quantity and remove handlers (event delegation on container)
    list.addEventListener('click', e => {
      const inc = e.target.closest('button[data-inc]');
      const dec = e.target.closest('button[data-dec]');
      const rm  = e.target.closest('button[data-remove]');
      if(inc){
        const id = inc.getAttribute('data-inc');
        state.cart[id] = (state.cart[id] || 1) + 1;
        save(); return renderCart();
      }
      if(dec){
        const id = dec.getAttribute('data-dec');
        const next = Math.max(0, (state.cart[id]||1) - 1);
        if(next === 0) delete state.cart[id]; else state.cart[id] = next;
        save(); return renderCart();
      }
      if(rm){
        delete state.cart[rm.getAttribute('data-remove')];
        save(); return renderCart();
      }
    }, { once:true });
  }

  const { subtotal, tax, total } = computeTotals();
  $('#subtotal').textContent = currency(subtotal);
  $('#tax').textContent      = currency(tax);
  $('#total').textContent    = currency(total);
  $('#balanceBadge').textContent = currency(state.wallet);
}

// ---------- Wallet ----------
function openWallet(){
  $('#walletBalance').textContent = currency(state.wallet);
  walletDialog.showModal();
}
function addFunds(){
  const val = Math.floor(Number($('#amountInput').value));
  const method = $('#method').value;
  if(!val || val < 1) return alert('Enter a valid amount (₹1 or more).');
  const ref = 'TXN' + Math.random().toString(36).slice(2,10).toUpperCase();
  state.wallet += val;
  state.orders.push({ id: ref, type:'topup', amount: val, method, at: new Date().toISOString() });
  save();
  $('#amountInput').value = '';
  $('#walletBalance').textContent = currency(state.wallet);
  $('#balanceBadge').textContent  = currency(state.wallet);
  alert(`Added ${currency(val)} via ${method}\nRef: ${ref}`);
}

// ---------- History ----------
function renderHistory(){
  const box = $('#historyContent');
  if(state.orders.length === 0){
    box.innerHTML = `<p class="muted">No orders yet.</p>`;
    return;
  }
  box.innerHTML = state.orders.slice().reverse().map(o => {
    const date = new Date(o.at).toLocaleString();
    if(o.type === 'order'){
      const items = o.items.map(i => `${i.name} ×${i.qty}`).join(', ');
      return `<div class="c-item" style="grid-template-columns:1fr auto">
        <div>
          <div style="font-weight:700">Order ${o.id}</div>
          <div class="muted" style="font-size:12px">${items}</div>
          <div class="muted" style="font-size:12px">${date}</div>
        </div>
        <div style="text-align:right">
          <div class="price">${currency(o.total)}</div>
          <div class="chip">Paid with Wallet</div>
        </div>
      </div>`;
    } else {
      return `<div class="c-item" style="grid-template-columns:1fr auto">
        <div>
          <div style="font-weight:700">Wallet Top-Up</div>
          <div class="muted" style="font-size:12px">Ref ${o.id} • ${o.method}</div>
          <div class="muted" style="font-size:12px">${date}</div>
        </div>
        <div class="price">+${currency(o.amount)}</div>
      </div>`;
    }
  }).join('');
}

// ---------- Checkout ----------
function checkout(){
  const { total } = computeTotals();
  if(total === 0) return alert('Add items to cart first 🙂');
  if(state.wallet < total){
    openWallet();
    return alert('Insufficient wallet balance. Please add funds.');
  }
  state.wallet -= total;
  const orderId = 'ORD' + Math.random().toString(36).slice(2,8).toUpperCase();
  const items = Object.entries(state.cart).map(([id, qty])=>{
    const p = PRODUCTS.find(x=>x.id===id);
    return { id, name:p.name, price:p.price, qty };
  });
  state.orders.push({ id: orderId, type:'order', items, total, at: new Date().toISOString() });
  state.cart = {};
  save();
  renderCart();

  // Receipt
  $('#receiptContent').innerHTML = `
    <div class="row"><span>Order ID</span><span class="code">${orderId}</span></div>
    <div class="row"><span>Paid</span><span class="price">${currency(total)}</span></div>
    <div style="margin-top:8px"><strong>Items</strong>
      <div class="muted" style="font-size:14px; margin-top:6px">
        ${items.map(i => `${i.name} ×${i.qty}`).join(', ')}
      </div>
    </div>
    <div class="chip" style="margin-top:10px">Method: Wallet</div>
  `;
  $('#balanceBadge').textContent = currency(state.wallet);
  receiptDialog.showModal();
}

// ---------- Search ----------
function handleSearch(){
  const term = $('#search').value.trim().toLowerCase();
  const filtered = term
    ? PRODUCTS.filter(p => (p.name + ' ' + p.desc).toLowerCase().includes(term))
    : PRODUCTS;
  renderProducts(filtered);
}

// ---------- Init ----------
function init(){
  renderProducts(PRODUCTS);
  renderCart();

  // Header actions
  $('#walletBtn').addEventListener('click', openWallet);
  $('#historyBtn').addEventListener('click', () => { renderHistory(); historyDialog.showModal(); });

  // Wallet modal
  $('#confirmAddMoney').addEventListener('click', addFunds);

  // Cart actions
  $('#clearCart').addEventListener('click', () => { state.cart = {}; save(); renderCart(); });
  $('#checkoutBtn').addEventListener('click', checkout);

  // Search
  $('#search').addEventListener('input', handleSearch);

  // Close dialogs with Escape
  document.addEventListener('keydown', e => {
    if(e.key === 'Escape'){
      [walletDialog, historyDialog, receiptDialog].forEach(d => d && d.open && d.close());
    }
  });
}

init();
