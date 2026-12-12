/* Used by: supplier-signup.html
   Extracted from an inline <script> block. */

const VV_PRODUCTS = {
  "qasa-rechargeable-fan-16": {
    "name": "QASA Rechargeable Fan 16\"",
    "price": 85000,
    "st": 1,
    "cat": "Electronics",
    "brand": "QASA",
    "short": "A rechargeable fan with a display that shows the battery level. It runs 12 to 20 hours",
    "img": "/img/qasa-2.jpg"
  },
  "ox-rechargeable-standing-fan-18": {
    "name": "Ox Rechargeable Standing Fan 18\"",
    "price": 65000,
    "st": 1,
    "cat": "Electronics",
    "brand": "Ox",
    "short": "A standing fan with a built-in battery, so it keeps running when the power goes off. It",
    "img": "/img/ox-1.jpg"
  },
  "rechargeable-table-fan-12": {
    "name": "Rechargeable Table Fan 12\"",
    "price": 28000,
    "st": 1,
    "cat": "Electronics",
    "brand": "QASA",
    "short": "A compact table fan for desks, bedsides and small shops. It runs 10 hours or more on",
    "img": "/img/table-1.jpg"
  },
  "wall-fan-18": {
    "name": "Wall Fan 18\"",
    "price": 32000,
    "st": 1,
    "cat": "Electronics",
    "brand": "Binatone / Ox / QASA",
    "short": "An 18 inch fan that mounts high on the wall and takes no floor space. Two pull cords",
    "img": "/img/wall-2.jpg"
  },
  "binatone-ceiling-fan-56": {
    "name": "Binatone Ceiling Fan 56\"",
    "price": 45000,
    "st": 1,
    "cat": "Electronics",
    "brand": "Binatone",
    "short": "A 56 inch ceiling fan with a wide sweep that cools a whole parlor. It draws 75W, has a",
    "img": "/img/ceiling-1.jpg"
  }
};
// ===== ValueVille MALL settings =====
const VV_DEMO = true; // true = sample prices + simulated Paystack. Set false when live.
const PAYSTACK_KEY = ''; // paste your Paystack PUBLIC key (pk_live_...) here
const SUPA_DIRECT = 'https://asgboqvwrbeaeylexryt.supabase.co', SUPA_URL = 'https://asgboqvwrbeaeylexryt.supabase.co', SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFzZ2JvcXZ3cmJlYWV5bGV4cnl0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIyNDA3ODMsImV4cCI6MjEwNzgxNjc4M30.q4q--vjLHw4_8ykhpGrdJ6xLevT3Hg5VYxtOTTDMKd8'; // Supabase project URL + anon key
const RATE = { 3: .06, 6: .12, 12: .24, 18: .34, 24: .45 }; // PLACEHOLDER instalment markups per tenure. Replace with your real rates.
const MIN_INST = 10000, MIN_INST_CART = 15000, MAX_INST_ITEMS = 5, LATE_FEE = 1000;
// =====================================
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], naira = n => '₦ ' + Math.round(n).toLocaleString('en-NG');
const lsGet = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem(k)) || d
  } catch (e) {
    return d
  }
}, lsSet = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v))
  } catch (e) {}
};

const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const P = id => VV_PRODUCTS[id], TENURE_TIERS = [[0, 3], [150000, 6], [1000000, 12]], capBy = amt => TENURE_TIERS.reduce((c, t) => amt >= t[0] ? t[1] : c, 3), capFor = p => capBy(p.price), mo = (p, m) => p * (1 + RATE[m]) / m;
let cart = lsGet('vvc', []).map(c => ({ ...c, qty: c.qty || 1 })), wl = lsGet('vvw', []), sess = lsGet('vvs', null), pq = 1;

function toast(m) {
  const t = $('#toast');
  t.textContent = m;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2600)
}

const hdr = () => ({
  apikey: SUPA_KEY,
  Authorization: 'Bearer ' + (sess ? sess.at : SUPA_KEY),
  'Content-Type': 'application/json'
});

function vvf(p, o) {
  return fetch(SUPA_URL + p, o).catch(function () {
    return fetch(SUPA_DIRECT + p, o)
  }).catch(function () {
    throw new Error('Cannot reach the server. Check your internet connection and try again.')
  })
}

async function rest(path, opt = {}) {
  const r = await vvf('/rest/v1/' + path, {
    ...opt,
    headers: {
      ...hdr(),
      ...(opt.headers || {})
    }
  });
  if (!r.ok) throw new Error(await r.text());
  return r.status == 204 ? null : r.json().catch(() => null)
}

function vvMenu(o) {
  $('#menu').classList.toggle('open', o);
  $('#mask').classList.toggle('on', o)
}

const purl = id => P(id) && P(id).st ? '/' + id : '/product?id=' + encodeURIComponent(id), SB = p => SUPA_DIRECT + '/storage/v1/object/public/' + p;

async function loadDb() {
  if (!SUPA_URL) return;
  try {
    const r = await rest('products?select=*&active=eq.true&order=created_at.desc', {
      headers: { Authorization: 'Bearer ' + SUPA_KEY }
    });
    r.forEach(d => {
      const o = VV_PRODUCTS[d.id] || {}, im = (d.image_paths || [])[0];
      VV_PRODUCTS[d.id] = {
        ...o,
        name: d.name,
        price: +d.price,
        cat: d.category,
        brand: d.brand || o.brand || '',
        short: (d.short_description || o.short || '').slice(0, 92),
        img: im ? SB('product-images/' + im) : (o.img || '/img/placeholder.svg'),
        raw: d,
        db: 1
      }
    })
  } catch (e) {}
}
// ---- cart
const cqty = () => cart.filter(c => !c.ask).reduce((s, c) => s + c.qty, 0), lines = () => cart.filter(c => !c.ask).map(c => ({ ...c, p: P(c.id) }));

function save() {
  lsSet('vvc', cart);
  draw();
  cartPage()
}

function draw() {
  $('#cc').textContent = cart.length;
  $('#items').innerHTML = cart.length ? cart.map((c, i) => {
    const p = c.ask ? null : P(c.id);
    return `<div class="it">${p?`<img src="${p.img}" alt="">`:''}<span>${esc(p?p.name:c.name)}<br><small>${p?'Qty '+c.qty:'Price request'}</small></span><button onclick="vvDel(${i})" aria-label="Remove">×</button></div>`
  }).join('') : '<p class="emp">Your cart is empty.</p>'
}

function vvCart(o) {
  const d = $('#drawer');
  d.classList.toggle('open', o);
  d.setAttribute('aria-hidden', !o)
}

function vvQ(d) {
  pq = Math.max(1, Math.min(10, pq + d));
  $('#q1').textContent = pq
}

function vvAddId(id, q) {
  q = q || pq;
  const c = cart.find(x => x.id === id);
  c ? c.qty = Math.min(10, c.qty + q) : cart.push({ id, qty: q });
  save();
  toast('Added to cart')
}

function vvBuyNow(id) {
  const b = $('#buy');
  lsSet('vvp', {
    mode: b.dataset.mode || 'full',
    months: +(b.dataset.months || 12)
  });
  const c = cart.find(x => x.id === id);
  c ? c.qty = pq : cart.push({ id, qty: pq });
  save();
  location.href = '/checkout'
}

function vvAsk(n) {
  cart.push({ id: n, name: n, ask: 1, qty: 1 });
  save();
  vvCart(true)
}

function vvDel(i) {
  cart.splice(i, 1);
  save();
  ckInit()
}

function vvSetQty(i, d) {
  const c = cart[i];
  c.qty = Math.max(1, Math.min(10, c.qty + d));
  save()
}

function vvLater(i) {
  const id = cart[i].id;
  if (!wl.includes(id)) vvHeart(id);
  cart.splice(i, 1);
  save()
}

function vvClear() {
  cart = [];
  save()
}

function plan0(L) {
  const total = L.reduce((s, l) => s + l.p.price * l.qty, 0), n = L.reduce((s, l) => s + l.qty, 0), big = L.some(l => l.p.price >= MIN_INST), okI = big && total >= MIN_INST_CART && n <= MAX_INST_ITEMS, mx = capBy(total), ms = [3, 6, 12, 18, 24].filter(m => m <= mx), pl = lsGet('vvp', {});
  return {
    total,
    n,
    okI,
    ms,
    mode: pl.mode == 'inst' && okI ? 'inst' : 'full',
    m: ms.includes(pl.months) ? pl.months : mx,
    why: !big ? 'Instalments are only for items of ₦ 10,000 or more.' : total < MIN_INST_CART ? 'Add ₦ ' + Math.round(MIN_INST_CART - total).toLocaleString('en-NG') + ' more to your cart to unlock instalments.' : 'Instalments allow up to ' + MAX_INST_ITEMS + ' items per order.'
  }
}

function cartPage() {
  const el = $('#cp');
  if (!el) return;
  const L = lines();
  if (!L.length) {
    el.innerHTML = '<div class="empty"><h2>Your cart is empty</h2><p class="lead">Add something you love, or check your wishlist.</p><a class="btn" href="/shop">Continue shopping</a> <a class="btn ghost" href="/wishlist">View wishlist</a></div>';
    return
  }
  const q = plan0(L), I = q.mode == 'inst';
  el.innerHTML = `<div class="ck-g"><div class="tbl"><div class="th"><span>Product</span><span>${I?'Monthly':'Price'}</span><span>Quantity</span><span>${I?'Monthly total':'Total'}</span></div>${L.map(l=>{const i=cart.indexOf(cart.find(c=>c.id==l.id)),u=I?mo(l.p.price,q.m):l.p.price;return `<div class="tr2"><div class="pr2"><img src="${l.p.img}" alt=""><div><a href="${purl(l.id)}"><b>${esc(l.p.name)}</b></a><br><small class="g">In stock</small><br><button class="lk" onclick="vvDel(${i})">Remove</button> <button class="lk" onclick="vvLater(${i})">Save for later</button></div></div><span>${naira(u)}</span><span class="qt"><button onclick="vvSetQty(${i},-1)">−</button><b>${l.qty}</b><button onclick="vvSetQty(${i},1)">+</button></span><b class="o">${naira(u*l.qty)}</b></div>`}).join('')}<div class="row"><a class="btn ghost" href="/shop">Continue shopping</a><button class="btn ghost" onclick="vvClear()">Clear cart</button></div></div>
 <aside class="sum"><h2>Order summary</h2><div class="sl"><span>Items</span><b>${q.n}</b></div>${I?`<div class="sl"><span>Monthly payment</span><b>${naira(mo(q.total,q.m))}</b></div><div class="sl"><span>Months</span><b>${q.m}</b></div>`:`<div class="sl"><span>Subtotal</span><b>${naira(q.total)}</b></div>`}<div class="sl"><span>Delivery</span><b>Free in Uyo</b></div><h3>Choose your payment option</h3>
 <label class="opt"><input type="radio" name="pm" value="full" ${I?'':'checked'}><span><b>Pay in full</b><br>${naira(q.total)}, price locked.</span></label>
 <label class="opt ${q.okI?'':'dis'}"><input type="radio" name="pm" value="inst" ${I?'checked':''} ${q.okI?'':'disabled'}><span><b>Pay in instalments</b><br>${q.okI?'Choose 3 to '+q.ms[q.ms.length-1]+' months':q.why}</span></label>
 ${I?`<label>Number of months <select id="cm">${q.ms.map(m=>`<option ${m==q.m?'selected':''}>${m}</option>`)}</select></label>`:''}<a class="btn" href="/checkout" id="pc">Proceed to checkout</a><p class="note">Payment is online through Paystack. An account is needed to order.</p></aside></div>`;
  $$('input[name=pm]').forEach(r => r.onchange = () => {
    lsSet('vvp', { mode: r.value, months: q.m });
    cartPage()
  });
  const cm = $('#cm');
  if (cm) cm.onchange = () => {
    lsSet('vvp', { mode: 'inst', months: +cm.value });
    cartPage()
  };
  $('#pc').onclick = () => lsSet('vvp', { mode: q.mode, months: q.m })
}
// ---- wishlist
function wdraw() {
  $('#wc').textContent = wl.length;
  $$('.heart').forEach(b => {
    const on = wl.includes(b.dataset.id);
    b.classList.toggle('on', on);
    b.querySelector('i').textContent = on ? '♥' : '♡'
  })
}

async function vvHeart(id) {
  const on = wl.includes(id);
  wl = on ? wl.filter(x => x != id) : [...wl, id];
  lsSet('vvw', wl);
  wdraw();
  toast(on ? 'Removed from wishlist' : 'Saved to wishlist. Find it under Wishlist.');
  wlPage();
  if (sess && SUPA_URL) try {
    on ? await rest('wishlist_items?product_id=eq.' + encodeURIComponent(id), { method: 'DELETE' }) : await rest('wishlist_items', {
      method: 'POST',
      headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify({ product_id: id })
    })
  } catch (e) {}
}

async function wlSync() {
  if (!sess || !SUPA_URL) return;
  try {
    const rem = (await rest('wishlist_items?select=product_id')).map(x => x.product_id), add = wl.filter(x => !rem.includes(x));
    wl = [...new Set([...rem, ...wl])].filter(P);
    lsSet('vvw', wl);
    if (add.length) await rest('wishlist_items', {
      method: 'POST',
      headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify(add.map(product_id => ({ product_id })))
    });
    wdraw();
    wlPage()
  } catch (e) {}
}

function wlPage() {
  const el = $('#wl');
  if (!el) return;
  if (!wl.length) {
    el.innerHTML = '<div class="empty"><h2>Your wishlist is empty</h2><p class="lead">Tap the heart on any product to save it and come back to buy later.</p><a class="btn" href="/shop">Browse products</a></div>';
    return
  }
  el.innerHTML = `<div class="ck-g"><div class="pgrid">${wl.map(id=>{const p=P(id);return `<div class="pc"><button class="heart on" data-id="${id}" onclick="vvHeart('${id}')" aria-label="Remove"><i>♥</i></button><a href="${purl(id)}"><img src="${p.img}" alt="${esc(p.name)}"><div><small>${esc(p.brand)}</small><h3>${esc(p.name)}</h3><span class="pr">${naira(p.price)}</span></div></a><div class="pcb"><button class="btn" onclick="vvMove('${id}')">Move to cart</button></div></div>`}).join('')}</div>
 <aside class="sum"><h2>Wishlist summary</h2><div class="sl"><span>Total items</span><b>${wl.length}</b></div><div class="sl"><span>Estimated total</span><b>${naira(wl.reduce((s,i)=>s+P(i).price,0))}</b></div><button class="btn" onclick="wl.slice().forEach(vvMove)">Move all to cart</button><p class="note">${sess?'Your wishlist is saved to your account.':'<a href="/login?next=/wishlist">Log in</a> to keep your wishlist on every device.'}</p></aside></div>`
}

function vvMove(id) {
  vvAddId(id, 1);
  if (wl.includes(id)) vvHeart(id)
}
// ---- product buy panel
function vvBuy() {
  const el = $('#buy');
  if (!el) return;
  const p = P(el.dataset.pid), ok = p.price >= MIN_INST, ms = [3, 6, 12, 18, 24].filter(m => m <= capFor(p));
  el.dataset.mode = 'full';
  el.dataset.months = ms[ms.length - 1];
  el.innerHTML = `<div class="tabs"><button class="on" data-m="full">Pay in full</button><button data-m="inst" ${ok?'':'disabled'}>Pay in instalments</button></div><div class="amt" id="amt"></div><label id="mrow" hidden>How many months? <select id="mo">${ms.map(m=>`<option ${m==ms[ms.length-1]?'selected':''}>${m}</option>`)}</select></label><p class="note" id="bn"></p>`;
  const up = () => {
    const inst = el.dataset.mode == 'inst', m = +$('#mo').value;
    el.dataset.months = m;
    $('#mrow').hidden = !inst;
    $('#amt').innerHTML = inst ? `${naira(mo(p.price,m))}<small> per month for ${m} months</small>` : `${naira(p.price)}<small> fixed price</small>`;
    $('#bn').textContent = inst ? 'Your full instalment agreement is shown to you before your first payment. Instalments apply once your cart totals ' + naira(MIN_INST_CART) + ' or more.' : (ok ? 'Price is locked when you pay in full.' : 'Instalments start from a ₦ 10,000 order. This item is full payment only.')
  };
  el.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
    el.dataset.mode = b.dataset.m;
    el.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x == b));
    up()
  });
  $('#mo').onchange = up;
  up()
}
// ---- shop
const vvNew = r => !r || r.is_new || !r.created_at || Date.now() - new Date(r.created_at) < 1.2e10;
const pcard = id => {
  const p = P(id);
  return `<div class="pc"><button class="heart" data-id="${id}" onclick="vvHeart('${id}')" aria-label="Save to wishlist"><i>♡</i></button><a href="${purl(id)}"><img src="${p.img}" alt="${esc(p.name)}" loading="lazy"><div><small>${esc(p.brand)}</small><h3>${esc(p.name)}</h3><p>${esc(p.short)}…</p><span class="pr">${naira(p.price)}${p.price>=MIN_INST&&p.cat!=='Groceries & Supermarket'?'<small>Instalments available</small>':''}</span></div></a></div>`
};

function shopInit() {
  const sf = $('#sf');
  if (!sf) return;
  const ids = Object.keys(VV_PRODUCTS), brands = [...new Set(ids.map(i => P(i).brand))], mx = Math.max(...ids.map(i => P(i).price));
  sf.innerHTML = `<h3>Brands</h3>${brands.map(b=>`<label class="chk"><input type="checkbox" value="${esc(b)}"> ${esc(b)}</label>`).join('')}<h3>Price (₦)</h3><div class="pf"><input id="pmin" type="number" placeholder="Min" min="0"><input id="pmax" type="number" placeholder="Max" min="0" value=""></div>`;
  const run = () => {
    const bs = $$('#sf input[type=checkbox]:checked').map(x => x.value), a = +$('#pmin').value || 0, b = +$('#pmax').value || 1e12, s = $('#ss').value;
    let r = ids.filter(i => (!bs.length || bs.includes(P(i).brand)) && P(i).price >= a && P(i).price <= b);
    if (s == 'lo') r.sort((x, y) => P(x).price - P(y).price);
    if (s == 'hi') r.sort((x, y) => P(y).price - P(x).price);
    $('#sc').textContent = `Showing ${r.length} of ${ids.length} products`;
    $('#sg').innerHTML = r.length ? r.map(pcard).join('') : '<p class="lead">No products match. Clear the filters.</p>';
    wdraw()
  };
  $$('#sf input,#ss').forEach(x => x.oninput = run);
  run()
}
// ---- accounts
async function ar(path, body) {
  const r = await vvf('/auth/v1' + path, {
    method: 'POST',
    headers: { apikey: SUPA_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.msg || j.error_description || j.message || 'Something went wrong');
  return j
}

const fname = () => ((sess && sess.user.user_metadata || {}).full_name || '').trim();

function acctBtn() {
  const a = $('#acct');
  if (a) {
    a.href = sess ? '/cart' : '/login';
    $('#an').textContent = sess ? 'Hi, ' + (fname().split(' ')[0] || 'Account') : 'Login'
  }
}

function setSess(j) {
  sess = j && j.access_token ? {
    at: j.access_token,
    rt: j.refresh_token,
    exp: Date.now() + (j.expires_in || 3600) * 1000 - 60000,
    user: j.user
  } : null;
  lsSet('vvs', sess);
  acctBtn()
}

async function ensureSess() {
  if (sess && Date.now() > sess.exp && sess.rt) {
    try {
      setSess(await ar('/token?grant_type=refresh_token', { refresh_token: sess.rt }))
    } catch (e) {
      setSess(null)
    }
  }
  return sess
}

function vvLogout() {
  setSess(null);
  location.href = '/'
}

const nextUrl = () => {
  const n = new URLSearchParams(location.search).get('next');
  return n && n[0] == '/' && n[1] != '/' ? n : '/'
};

function authInit() {
  const f = $('#af');
  if (!f) return;
  const su = f.dataset.mode == 'signup', msg = t => $('#am').textContent = t;
  f.querySelectorAll('.alt').forEach(a => a.href += location.search);
  f.onsubmit = async e => {
    e.preventDefault();
    const b = f.querySelector('button.btn');
    b.disabled = true;
    msg('');
    try {
      if (su) {
        if (f.password.value != f.password2.value) throw new Error('Passwords do not match');
        const j = await ar('/signup', {
          email: f.email.value.trim(),
          password: f.password.value,
          data: {
            full_name: f.name.value.trim(),
            phone: f.phone.value.trim()
          }
        });
        if (j.access_token) {
          setSess(j);
          location.href = nextUrl()
        } else msg('Account created. Check your email to confirm it, then log in.')
      } else {
        setSess(await ar('/token?grant_type=password', {
          email: f.email.value.trim(),
          password: f.password.value
        }));
        location.href = nextUrl()
      }
    } catch (x) {
      msg(x.message)
    }
    b.disabled = false
  };
  const fp = $('#fp');
  if (fp) fp.onclick = async e => {
    e.preventDefault();
    if (!f.email.value) return msg('Enter your email first.');
    try {
      await ar('/recover', { email: f.email.value.trim() });
      msg('Password reset link sent to your email.')
    } catch (x) {
      msg(x.message)
    }
  }
}
// ---- orders, plans (account area)
const ST = {
  placed: 'Order placed',
  payment_confirmed: 'Confirmed',
  dispatched: 'Shipped',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered'
};

let OC = null;
const loadOrders = async () => OC || (OC = await rest('orders?select=id,tracking_code,payment_plan,tenure_months,monthly_amount,base_total,created_at,phone,order_items(product_id,name,qty),instalments(id,due_no,due_date,amount,status),payments(reference,amount,status,created_at),tracking_events(stage,created_at)&order=created_at.desc'));
const lastEv = o => (o.tracking_events || []).slice().sort((a, b) => a.created_at < b.created_at ? -1 : 1).pop(), stat = o => {
  const e = lastEv(o);
  return e ? (ST[e.stage] || 'Processing') : 'Processing'
}, chip = o => {
  const s = stat(o);
  return `<span class="chip ${s=='Delivered'?'ok':/Shipped|Out/.test(s)?'bl':'am'}">${s}</span>`
};

const dt = d => new Date(d).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });

function plan(o) {
  const I = (o.instalments || []).slice().sort((a, b) => a.due_no - b.due_no), tot = I.reduce((s, i) => s + +i.amount, 0), paid = I.filter(i => i.status == 'paid').reduce((s, i) => s + +i.amount, 0), nx = I.find(i => i.status != 'paid');
  return {
    I,
    tot,
    paid,
    rem: tot - paid,
    nx,
    pct: tot ? Math.round(paid / tot * 100) : 0,
    left: I.filter(i => i.status != 'paid').length
  }
}

const img = o => {
  const it = (o.order_items || [])[0];
  return it && P(it.product_id) ? `<img src="${P(it.product_id).img}" alt="">` : ''
};

const orderRow = o => `<div class="orow">${img(o)}<div><b>Order ${esc(o.tracking_code)}</b> ${chip(o)}<br><small>${dt(o.created_at)} · ${(o.order_items||[]).map(i=>esc(i.name)+(i.qty>1?' ×'+i.qty:'')).join(', ')}</small></div><div class="ra"><b>${o.payment_plan=='full'?naira(o.base_total):naira(o.monthly_amount)+'<small> /month</small>'}</b><a class="btn ghost" href="/track?code=${esc(o.tracking_code)}&phone=${encodeURIComponent(o.phone)}">Track</a></div></div>`;
const planCard = o => {
  const p = plan(o);
  return `<div class="plc"><div class="pr2">${img(o)}<div><b>${(o.order_items||[]).map(i=>esc(i.name)).join(', ')}</b><br><small>Order ${esc(o.tracking_code)} · ${o.tenure_months} months</small></div></div><div class="bar"><i style="width:${p.pct}%"></i></div><div class="sl"><span>Paid so far</span><b class="g">${naira(p.paid)}</b></div><div class="sl"><span>Remaining balance</span><b class="o">${naira(p.rem)}</b></div><div class="sl"><span>Payments left</span><b>${p.left} of ${p.I.length}</b></div>${p.nx?`<div class="sl"><span>Next payment</span><b>${naira(p.nx.amount)} on ${dt(p.nx.due_date)}</b></div>`:'<p class="note g">Fully paid. Your product is released.</p>'}</div>`
};

window.vvRedeem = async c => {
  if (!confirm('Redeem this reward with your Value Points?')) return;
  try {
    await rest('rpc/redeem_reward', {
      method: 'POST',
      body: JSON.stringify({ p_code: c })
    });
    toast('Reward redeemed. Our team will contact you.');
    setTimeout(() => location.reload(), 1500)
  } catch (e) {
    toast((String(e.message).match(/"message":"([^"]+)"/) || [])[1] || 'Could not redeem')
  }
};

async function vpCard(v) {
  try {
    const[bal, rw, hs] = await Promise.all([rest('rpc/my_points', { method: 'POST', body: '{}' }), rest('rewards?select=code,name,cost&active=eq.true&order=cost.asc'), rest('value_points?select=points,reason,note,created_at&order=created_at.desc&limit=8')]);
    const b = Math.min(500, Math.max(0, +bal || 0)), L = {
      purchase: 'Purchase',
      redeem: 'Reward redeemed',
      pay: 'Used at checkout',
      review: 'Review bonus',
      referral: 'Referral bonus'
    };
    v.insertAdjacentHTML('beforeend', `<div class="sum" style="margin-top:18px"><h2>My Value Points</h2><div class="stats"><div><b>${b}</b><span>Points balance</span></div><div><b>${naira(b*1.5)}</b><span>Worth at checkout</span></div></div><p class="note">Earn 10 points for every ₦ 1,000 you pay. Your balance is capped at 500 points. Use points at checkout on full payments (up to 20% of the order), or redeem rewards below. Photo and video reviews (+100) and referrals (+200) are coming soon.</p><h3>Rewards</h3>${rw.filter(r=>r.code!='discount_5000'&&!(+r.cost==750&&/deliver|ship/i.test(r.name))).map(r=>`<div class="sl"><span><b>${esc(r.name)}</b><br><small>${r.cost} points</small></span>${b>=r.cost?`<button class="btn ghost" onclick="vvRedeem('${esc(r.code)}')">Redeem</button>`:`<small>${r.cost-b} more points</small>`}</div>`).join('')}<h3>Recent activity</h3>${hs.length?hs.map(h=>`<div class="sl"><span>${esc(L[h.reason]||h.reason)}<br><small>${dt(h.created_at)}</small></span><b class="${h.points>0?'g':'o'}">${h.points>0?'+':''}${h.points}</b></div>`).join(''):'<p class="note">No points yet. They appear after your payment is confirmed.</p>'}</div>`)
  } catch (e) {}
}

async function acctInit() {
  const v = $('#av');
  if (!v) return;
  if (!sess) {
    location.href = '/login?next=' + location.pathname;
    return
  }
  const u = sess.user, m = u.user_metadata || {};
  $('#sp').innerHTML = `<b>${esc(m.full_name||'My account')}</b><small>${esc(u.email)}${m.phone?'<br>'+esc(m.phone):''}</small>`;
  let O = [];
  try {
    O = await loadOrders() || []
  } catch (e) {
    v.innerHTML = '<p class="lead">Could not load your orders. Try again shortly.</p>';
    return
  }
  const IP = O.filter(o => o.payment_plan == 'instalment'), view = v.dataset.view;
  if (view == 'dash') v.innerHTML = `<p class="lead">Welcome back, ${esc((fname().split(' ')[0])||'there')}. Here is your account at a glance.</p><div class="stats"><div><b>${O.length}</b><span>Total orders</span></div><div><b>${IP.filter(o=>plan(o).left).length}</b><span>Active plans</span></div><div><b>${wl.length}</b><span>Wishlist items</span></div></div>
  <div class="ck-g"><div class="sum"><h2>Recent orders</h2>${O.slice(0,3).map(orderRow).join('')||'<p class="note">No orders yet. <a href="/shop">Start shopping</a>.</p>'}<a class="btn ghost" href="/account/orders">View all orders</a></div><div class="sum"><h2>My instalment plans</h2>${IP.slice(0,2).map(planCard).join('')||'<p class="note">No instalment plans yet.</p>'}<a class="btn ghost" href="/account/installments">View all plans</a></div></div>`;
  if (view == 'dash') vpCard(v);
  if (view == 'orders') v.innerHTML = `<div class="sum">${O.map(orderRow).join('')||'<p class="note">No orders yet. <a href="/shop">Start shopping</a>.</p>'}</div>`;
  if (view == 'plans') {
    v.innerHTML = IP.length ? `<div class="stats"><div><b>${naira(IP.reduce((s,o)=>s+plan(o).paid,0))}</b><span>Paid so far</span></div><div><b>${naira(IP.reduce((s,o)=>s+plan(o).rem,0))}</b><span>Remaining balance</span></div><div><b>${IP.filter(o=>plan(o).left).length}</b><span>Active plans</span></div></div><div class="plans">${IP.map(o=>planCard(o)+`<table class="spec sch"><tr><th>#</th><th>Due</th><th>Amount</th><th>Status</th><th></th></tr>${plan(o).I.map((i,k,a)=>`<tr><td>${i.due_no}</td><td>${dt(i.due_date)}</td><td>${naira(i.amount)}</td><td>${i.status=='paid'?'<span class="chip ok">Paid</span>':'<span class="chip am">Upcoming</span>'}</td><td>${i.status!='paid'&&a.find(x=>x.status!='paid')===i?`<button class="btn ghost" onclick="vvPayInst('${i.id}',${i.amount})">Pay now</button>`:''}</td></tr>`).join('')}</table>`).join('')}</div>` : '<div class="empty"><h2>No instalment plans yet</h2><p class="lead">Choose "Pay in instalments" at checkout on items from ₦ 10,000.</p><a class="btn" href="/installment-plan">How instalments work</a></div>'
  }
  if (view == 'pays') {
    const R = O.flatMap(o => (o.payments || []).map(p => ({ ...p, code: o.tracking_code }))).sort((a, b) => a.created_at < b.created_at ? 1 : -1);
    v.innerHTML = R.length ? `<table class="spec sch"><tr><th>Reference</th><th>Date</th><th>Order</th><th>Amount</th><th>Status</th></tr>${R.map(p=>`<tr><td>${esc(p.reference)}</td><td>${dt(p.created_at)}</td><td>${esc(p.code)}</td><td>${naira(p.amount)}</td><td><span class="chip ${p.status=='success'?'ok':p.status=='failed'?'rd':'am'}">${p.status=='success'?'Successful':p.status=='failed'?'Failed':'Pending confirmation'}</span></td></tr>`).join('')}</table><p class="note">Pending payments are confirmed by our team after Paystack verifies them.</p>` : '<p class="lead">No payments yet.</p>'
  }
}
// ---- payments
function psPay({ email, amount, ref, done }) {
  if (PAYSTACK_KEY) {
    const s = document.createElement('script');
    s.src = 'https://js.paystack.co/v1/inline.js';
    s.onload = () => PaystackPop.setup({
      key: PAYSTACK_KEY,
      email,
      amount: Math.round(amount * 100),
      currency: 'NGN',
      ref,
      callback: function () {
        done()
      },
      onClose: function () {}
    }).openIframe();
    document.head.appendChild(s);
    return
  }
  const d = document.createElement('div');
  d.className = 'demo-pay';
  d.innerHTML = `<div><h3>Paystack test checkout</h3><p>Live Paystack keys are pending, so no real money moves.</p><p class="big">${naira(amount)}</p><button class="btn" id="dp">Simulate successful payment</button><button class="btn ghost" id="dc">Cancel</button></div>`;
  document.body.appendChild(d);
  $('#dp').onclick = () => {
    d.remove();
    done()
  };
  $('#dc').onclick = () => d.remove()
}

async function vvPayInst(iid, amt) {
  const ref = 'INS' + Date.now();
  try {
    await rest('rpc/start_instalment_payment', {
      method: 'POST',
      body: JSON.stringify({ p_instalment: iid, p_reference: ref })
    })
  } catch (e) {
    return toast('Could not start payment')
  }
  psPay({
    email: sess.user.email,
    amount: amt,
    ref,
    done: () => {
      OC = null;
      toast('Payment received. Your balance updates once confirmed.');
      setTimeout(() => location.reload(), 1800)
    }
  })
}

async function vvPay(o) {
  const ref = 'VVREF' + Date.now();
  let code = 'VV' + Math.random().toString(36).slice(2, 8).toUpperCase();
  if (SUPA_URL) try {
    const j = await rest('rpc/create_order', {
      method: 'POST',
      body: JSON.stringify({
        payload: {
          name: o.name,
          phone: o.phone,
          email: o.email,
          address: o.addr,
          plan: o.plan == 'inst' ? 'instalment' : 'full',
          months: o.months,
          items: o.items.map(i => ({ id: i.id, qty: i.qty })),
          signed_name: o.signed,
          points: o.points || 0,
          use_discount: !!o.usedisc,
          reference: ref
        }
      })
    });
    if (j && j.code) code = j.code
  } catch (e) {
    return toast('Could not place your order. Please try again.')
  }
  psPay({
    email: o.email,
    amount: o.now,
    ref,
    done: () => {
      const L = lsGet('vvo', []);
      L.push({
        code,
        phone: o.phone,
        plan: o.plan,
        at: Date.now(),
        events: [{ stage: 'placed' }, { stage: 'payment_confirmed' }]
      });
      lsSet('vvo', L);
      cart = [];
      OC = null;
      save();
      location.href = '/track?code=' + code + '&phone=' + encodeURIComponent(o.phone) + '&new=1#track'
    }
  })
}
// ---- checkout (3 steps)
function ckInit() {
  const el = $('#ck');
  if (!el) return;
  if (!sess) {
    location.href = '/login?next=/checkout';
    return
  }
  const L = lines();
  if (!L.length) {
    el.innerHTML = '<div class="empty"><h2>Nothing to pay for yet</h2><p class="lead">Add items to your cart first.</p><a class="btn" href="/shop">Continue shopping</a></div>';
    return
  }
  const q = plan0(L), m0 = sess.user.user_metadata || {}, nm = (m0.full_name || '').split(' ');
  let step = 1, mode = q.mode, M = q.m;
  el.innerHTML = `<ol class="stp"><li id="s1" class="on"><i>1</i>Shipping</li><li id="s2"><i>2</i>Payment</li><li id="s3"><i>3</i>Review</li></ol><div class="ck-g"><form id="cf">
 <div id="p1"><h2>Shipping address</h2><p class="note">We deliver only within Akwa Ibom State.</p><div class="g2"><input name="fn" placeholder="First name" value="${esc(nm[0]||'')}" required><input name="ln" placeholder="Last name" value="${esc(nm.slice(1).join(' '))}" required></div><div class="g2"><input name="phone" type="tel" placeholder="Phone number" value="${esc(m0.phone||'')}" required><input name="email" type="email" placeholder="Email address" value="${esc(sess.user.email)}" required></div><input name="street" placeholder="Street address" required><div class="g2"><input name="state" value="Akwa Ibom" readonly aria-label="State" required><input name="city" placeholder="City / area" value="Uyo" required></div><textarea name="notes" placeholder="Order notes (optional)" rows="3"></textarea><button type="button" class="btn" id="n1">Continue to payment</button></div>
 <div id="p2" hidden><h2>Choose your payment option</h2><label class="opt"><input type="radio" name="plan" value="full" ${mode=='full'?'checked':''}><span><b>Pay in full</b><br>${naira(q.total)} fixed price, locked when you pay.</span></label><label class="opt ${q.okI?'':'dis'}"><input type="radio" name="plan" value="inst" ${mode=='inst'?'checked':''} ${q.okI?'':'disabled'}><span><b>Pay in instalments</b><br>${q.okI?'Pay monthly. You pay your first instalment today.':q.why}</span></label><label id="mrow" hidden>Number of months <select id="mo">${q.ms.map(m=>`<option ${m==M?'selected':''}>${m}</option>`)}</select></label><div id="vpbox" hidden></div><div class="row"><button type="button" class="btn ghost" id="b2">Back</button><button type="button" class="btn" id="n2">Review order</button></div></div>
 <div id="p3" hidden><h2>Review and pay</h2><div id="rv"></div><div id="ag" class="ag" hidden></div><label class="chk"><input type="checkbox" id="tc" required> I agree to the <a href="/terms" target="_blank">Terms and Conditions</a> and Privacy Policy</label><div class="row"><button type="button" class="btn ghost" id="b3">Back</button><button class="btn" id="go">Pay</button></div></div></form>
 <aside class="sum"><h2>Order summary</h2>${L.map(l=>`<div class="it"><img src="${l.p.img}" alt=""><span>${esc(l.p.name)}<br><small>Qty ${l.qty}</small></span></div>`).join('')}<div id="sm"></div><a class="lk" href="/cart">Edit cart</a></aside></div>`;
  const f = $('#cf'), go = n => {
    step = n;
    [1, 2, 3].forEach(i => {
      $('#p' + i).hidden = i != n;
      $('#s' + i).className = i < n ? 'done' : i == n ? 'on' : ''
    });
    scrollTo(0, 0)
  }, cur = () => f.plan.value, mm = () => +$('#mo').value;
  const VP = { bal: 0, disc: false }, calc = () => {
    const full = cur() == 'full';
    let b = q.total, rd = 0, pp = 0, pd = 0;
    if (full) {
      /* ₦5,000 discount reward removed */
      if ($('#vp') && $('#vp').checked && VP.bal > 0) {
        pp = Math.min(VP.bal, Math.floor((b - rd) * 0.2 / 1.5));
        pd = pp * 1.5
      }
    }
    return { rd, pp, pd, pay: b - rd - pd }
  };
  const sum = () => {
    const i = cur() == 'inst', m = mm(), c = calc();
    $('#mrow').hidden = !i;
    $('#vpbox').hidden = i || !(VP.bal > 0 || VP.disc);
    $('#sm').innerHTML = i ? `<div class="sl"><span>Monthly payment</span><b>${naira(mo(q.total,m))}</b></div><div class="sl"><span>Months</span><b>${m}</b></div><div class="sl"><span>Pay today</span><b class="o">${naira(mo(q.total,m))}</b></div>` : `<div class="sl"><span>Subtotal</span><b>${naira(q.total)}</b></div>${c.rd?`<div class="sl"><span>Discount reward</span><b>-${naira(c.rd)}</b></div>`:''}${c.pp?`<div class="sl"><span>Value Points (${c.pp} pts)</span><b>-${naira(c.pd)}</b></div>`:''}<div class="sl"><span>Delivery</span><b>${c.sc&&c.sc.kind!='voucher'?'Free (Spin reward)':'Not included'}</b></div><div class="sl"><span>Pay today</span><b class="o">${naira(c.pay)}</b></div>`
  };
  $$('input[name=plan]').forEach(r => r.onchange = sum);
  $('#mo').onchange = sum;
  sum();
  (async () => {
    try {
      const[b, d] = await Promise.all([rest('rpc/my_points', { method: 'POST', body: '{}' }), Promise.resolve([])]);
      VP.bal = Math.min(500, Math.max(0, +b || 0));
      VP.disc = (d || []).length > 0;
      $('#vpbox').innerHTML = (VP.bal > 0 ? `<label class="chk"><input type="checkbox" id="vp"> Use my Value Points <small>(${VP.bal} pts available, 1 point = ₦ 1.50, up to 20% of the order)</small></label>` : '') + (VP.disc ? `<label class="chk"><input type="checkbox" id="vd"> Apply my ₦ 5,000 discount reward</label>` : '');
      $$('#vpbox input').forEach(x => x.onchange = sum);
      sum()
    } catch (e) {}
  })();
  const ok = id => [...$(id).querySelectorAll('input,textarea,select')].every(x => x.reportValidity());
  $('#n1').onclick = () => ok('#p1') && go(2);
  $('#b2').onclick = () => go(1);
  $('#b3').onclick = () => go(2);
  const order = () => {
    const i = cur() == 'inst', m = mm(), fd = new FormData(f), addr = fd.get('street') + ', ' + fd.get('city') + ', ' + 'Akwa Ibom' + (fd.get('notes') ? ' | Note: ' + fd.get('notes') : '');
    const o = {
      name: fd.get('fn') + ' ' + fd.get('ln'),
      phone: fd.get('phone'),
      email: fd.get('email'),
      addr,
      plan: cur(),
      months: i ? m : 0,
      items: L.map(l => ({ id: l.id, qty: l.qty, name: l.p.name })),
      total: i ? q.total * (1 + RATE[m]) : q.total,
      monthly: i ? mo(q.total, m) : 0
    };
    const c = calc();
    o.now = i ? o.monthly : c.pay;
    o.points = i ? 0 : c.pp;
    o.usedisc = i ? false : c.rd > 0;
    return o
  };
  $('#n2').onclick = () => {
    const o = order(), i = cur() == 'inst';
    $('#rv').innerHTML = `<div class="sl"><span>Ship to</span><b>${esc(o.name)}, ${esc(o.addr.split(' | ')[0])}</b></div><div class="sl"><span>Phone</span><b>${esc(o.phone)}</b></div><div class="sl"><span>Payment</span><b>${i?'Instalments, '+o.months+' months':'Pay in full'}</b></div>${o.points?`<div class="sl"><span>Value Points used</span><b>${o.points} pts</b></div>`:''}${o.usedisc?`<div class="sl"><span>Discount reward</span><b>₦ 5,000 off</b></div>`:''}<div class="sl"><span>Pay today</span><b class="o">${naira(o.now)}</b></div>`;
    $('#ag').hidden = !i;
    if (i) $('#ag').innerHTML = `<h3>Your instalment agreement</h3><ul><li>Total payable: <b>${naira(o.total)}</b> over ${o.months} months</li><li>Monthly payment: <b>${naira(o.monthly)}</b></li><li>Pay today (first instalment): <b>${naira(o.monthly)}</b></li><li>Late payment fee: ${naira(LATE_FEE)}. Two missed months in a row is a default (see Terms 5).</li><li>Your item is released after 100% payment.</li></ul><input id="sg" placeholder="Type your full name to sign" required>`;
    $('#go').textContent = (i ? 'Sign and pay ' : 'Pay ') + naira(o.now) + ' with Paystack';
    go(3)
  };
  f.onsubmit = e => {
    e.preventDefault();
    const o = order();
    if (cur() == 'inst') {
      const s = $('#sg').value.trim();
      if (s.length < 3) return toast('Please sign the agreement');
      o.signed = s
    }
    vvPay(o)
  }
}
// ---- dynamic product page
function prodPage() {
  const el = $('#pd');
  if (!el) return;
  const id = new URLSearchParams(location.search).get('id'), p = P(id);
  if (p && p.st) {
    location.replace('/' + id);
    return
  }
  if ((!p || !p.db) && !window._dbDone && window._dbp) {
    // products are still loading (slow connection): wait instead of showing "not found"
    el.innerHTML = '<div class="empty"><h2>Loading product…</h2></div>';
    window._dbp.then(prodPage);
    return
  }
  if (!p || !p.db) {
    el.innerHTML = '<div class="empty"><h2>Product not found</h2><a class="btn" href="/shop">Back to shop</a></div>';
    return
  }
  const d = p.raw, im = (d.image_paths || []).map(x => SB('product-images/' + x)), ft = d.features || [], sp = Object.entries(d.specs || {}), q = esc(id);
  document.title = d.name + ' | ValueVille MALL';
  el.innerHTML = `<nav class="crumb"><a href="/">Home</a> / <a href="/shop">Shop</a> / ${esc(d.name)}</nav><div class="pd"><div class="gal2"><img id="gm" src="${esc((im.length?im:[p.img])[0])}" alt="${esc(d.name)}" onclick="vvZoom(this)"><div class="th3">${(im.length?im:[p.img]).map((s,i)=>`<img src="${esc(s)}" alt="Photo ${i+1}" class="${i?'':'on'}" onclick="gmSet(this)">`).join('')}</div></div><div class="info"><button class="heart big" data-id="${q}" onclick="vvHeart(this.dataset.id)"><i>♡</i> <span>Save to wishlist</span></button><small>${esc(d.brand||'')}</small><h1>${esc(d.name)}</h1><p>${esc(d.short_description||'')}</p><div id="buy" data-pid="${q}"></div><div class="qty"><button type="button" onclick="vvQ(-1)">−</button><b id="q1">1</b><button type="button" onclick="vvQ(1)">+</button></div><div class="row"><button class="btn" onclick="vvBuyNow('${q}')">Buy now</button><button class="btn ghost" onclick="vvAddId('${q}')">Add to Cart</button></div><ul class="trust"><li>Track your order</li><li>Pay in full or instalments</li><li>Delivery across Akwa Ibom</li></ul></div></div><div class="pd2"><div>${d.description?`<h2>About this product</h2><p>${esc(d.description)}</p>`:''}${ft.length?`<h2>Key features</h2><ul class="ft-l">${ft.map(f=>`<li>${esc(f)}</li>`).join('')}</ul>`:''}</div><div>${sp.length?`<h2>Specifications</h2><table class="spec">${sp.map(([k,v])=>`<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>`:''}</div></div>`;
  vvBuy();
  wdraw()
}
// ---- tracking
const STG = [['placed', 'Order placed'], ['payment_confirmed', 'Payment confirmed'], ['dispatched', 'Dispatched'], ['out_for_delivery', 'Out for delivery'], ['delivered', 'Delivered']];
const dg = s => String(s).replace(/\D/g, '').slice(-10);

function trkInit() {
  const f = $('#tf');
  if (!f) return;
  const q = new URLSearchParams(location.search);
  f.code.value = q.get('code') || '';
  f.phone.value = q.get('phone') || '';
  const show = ev => {
    const done = Math.max(...ev.map(e => {
      const i = STG.findIndex(s => s[0] == e.stage);
      return i < 0 ? 1 : i
    })), h = ev.filter(e => e.created_at && STG.some(s => s[0] == e.stage)).slice().reverse();
    $('#tr').innerHTML = `<ol class="tl">${STG.map((s,i)=>`<li class="${i<=done?'done':i==done+1?'now':''}"><b>${s[1]}</b></li>`).join('')}</ol>${h.length?`<h3>Tracking history</h3>${h.map(e=>`<div class="sl"><span><b>${(STG.find(s=>s[0]==e.stage)||[0,e.stage])[1]}</b>${e.note?'<br><small>'+esc(e.note)+'</small>':''}</span><small>${new Date(e.created_at).toLocaleString('en-NG')}</small></div>`).join('')}`:''}${q.get('new')?'<p class="note">Order received. Keep your tracking code safe, or find it in your account.</p>':''}`
  };
  f.onsubmit = async e => {
    e.preventDefault();
    const c = f.code.value.trim().toUpperCase(), p = dg(f.phone.value);
    let ev = null;
    if (SUPA_URL) try {
      const j = await rest('rpc/track_order', {
        method: 'POST',
        body: JSON.stringify({ p_code: c, p_phone: f.phone.value })
      });
      if (Array.isArray(j) && j.length) ev = j
    } catch (x) {}
    const o = lsGet('vvo', []).find(x => x.code == c && dg(x.phone) == p);
    if (!ev && o) ev = o.events;
    if (!ev) $('#tr').innerHTML = '<p class="lead">We could not find that order. Check your tracking code and phone number.</p>';
    else {
      show(ev)
    }
  };
  if (f.code.value && f.phone.value) f.requestSubmit()
}
// ---- supplier sign-up (Vendor Registration Form)
async function vendorInit() {
  const el = $('#vd');
  if (!el) return;
  const f = $('#vf');
  await ensureSess();
  if (!sess) {
    el.innerHTML = '<div class="empty"><h2>Create your account first</h2><p class="lead">Suppliers register with a ValueVille account, then complete the vendor form. It takes a few minutes.</p><a class="btn" href="/signup?next=/supplier-signup">Create account</a> <a class="btn ghost" href="/login?next=/supplier-signup">Log in</a></div>';
    return
  }
  let app = null;
  try {
    app = (await rest('vendor_applications?select=status,vendor_code,review_note,business_name&user_id=eq.' + sess.user.id))[0]
  } catch (e) {}
  const panel = () => {
    const s = app.status;
    el.innerHTML = `<div class="empty"><span class="chip ${s=='approved'?'ok':s=='rejected'?'rd':'am'}">${s=='approved'?'Approved':s=='rejected'?'Not approved':'Pending review'}</span><h2>${s=='approved'?'Welcome, '+esc(app.business_name):s=='rejected'?'Your application was not approved':'Application received'}</h2><p class="lead">${s=='approved'?'Your Vendor ID is <b>'+esc(app.vendor_code)+'</b>. You can now upload your products. Management reviews each product before it goes live.':s=='rejected'?esc(app.review_note||'Please contact us for details.')+' You can correct the form and submit again.':'Management is reviewing your form and documents. We will contact you on the phone number or email you gave.'}</p>${s=='approved'?'<a class="btn" href="/admin">Go to the supplier area</a>':s=='rejected'?'<button class="btn" id="re">Edit and resubmit</button>':''}</div>`;
    const r = $('#re');
    if (r) r.onclick = () => {
      el.innerHTML = '';
      f.hidden = false;
      el.appendChild(f)
    }
  };
  if (app && app.status != 'rejected') {
    panel();
    return
  }
  if (app) {
    panel();
    return
  }
  f.hidden = false;
  f.email.value = sess.user.email || '';
  f.owner.value = fname();
  f.phone.value = (sess.user.user_metadata || {}).phone || '';
  const upDoc = async (path, file) => {
    const r = await fetch(SUPA_URL + '/storage/v1/object/vendor-docs/' + path, {
      method: 'POST',
      headers: {
        apikey: SUPA_KEY,
        Authorization: 'Bearer ' + sess.at,
        'x-upsert': 'true',
        'Content-Type': file.type || 'application/octet-stream'
      },
      body: file
    });
    if (!r.ok) throw new Error('Could not upload ' + file.name + ' (error ' + r.status + ')');
    return path
  };
  /* Each document uploads the moment it is chosen, with a clear status under the field. Large phone photos are shrunk, not rejected. */
  const DOCS = {}, MAXB = 5242880, fsz = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  const shrinkImg = file => new Promise(res => {
    if (!/^image\//.test(file.type)) return res(file);
    const im = new Image(), u = URL.createObjectURL(file);
    im.onload = () => {
      const s = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * s);
      c.height = Math.round(im.height * s);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      c.toBlob(b => {
        URL.revokeObjectURL(u);
        res(b ? new File([b], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file)
      }, 'image/jpeg', .85)
    };
    im.onerror = () => { URL.revokeObjectURL(u); res(file) };
    im.src = u
  });
  const fstat = (k, html, cls) => {
    let s = f.querySelector('.fup[data-k="' + k + '"]');
    if (!s) {
      s = document.createElement('div');
      s.dataset.k = k;
      f.elements[k].closest('label').after(s)
    }
    s.className = 'fup ' + (cls || '');
    s.hidden = !html;
    s.innerHTML = html
  };
  ['id', 'photo', 'cac'].forEach(k => {
    const inp = f.elements[k];
    if (!inp) return;
    inp.addEventListener('change', async () => {
      delete DOCS[k];
      const f0 = inp.files && inp.files[0];
      if (!f0) return fstat(k, '');
      const pv = /^image\//.test(f0.type) ? '<img alt="" src="' + URL.createObjectURL(f0) + '">' : '';
      fstat(k, pv + '<span>Preparing ' + esc(f0.name) + '…</span>', 'busy');
      try {
        const fl = f0.size > 1500000 ? await shrinkImg(f0) : f0;
        if (fl.size > MAXB) throw new Error('This file is over 5 MB. Choose a smaller photo or PDF.');
        fstat(k, pv + '<span>Uploading ' + esc(f0.name) + ' (' + fsz(fl.size) + ')…</span>', 'busy');
        await ensureSess();
        DOCS[k] = await upDoc(sess.user.id + '/' + k + '-' + Date.now() + '-' + fl.name.replace(/[^\w.-]/g, '_'), fl);
        fstat(k, pv + '<span>✓ Uploaded: ' + esc(f0.name) + ' (' + fsz(fl.size) + ')</span>', 'ok')
      } catch (x) {
        fstat(k, '<span>✗ ' + esc(x.message || 'Upload failed') + ' Tap Choose File to try again.</span>', 'bad')
      }
    })
  });
  f.onsubmit = async e => {
    e.preventDefault();
    const m = t => $('#vm').textContent = t, b = f.querySelector('button.btn');
    b.disabled = true;
    m('Submitting… please wait');
    try {
      await ensureSess();
      const cats = {};
      $$('#vf input[name=cat]:checked').forEach(c => {
        (cats[c.dataset.m] = cats[c.dataset.m] || []).push(c.value)
      });
      if (!Object.keys(cats).length) throw new Error('Tick at least one category you sell.');
      const docs = {}, uid = sess.user.id;
      if (f.querySelector('.fup.busy')) throw new Error('Please wait, your documents are still uploading.');
      for (const k of ['id', 'photo', 'cac']) {
        if (DOCS[k]) { docs[k] = DOCS[k]; continue }
        const file0 = f.elements[k].files[0];
        if (file0) {
          const file = file0.size > 1500000 ? await shrinkImg(file0) : file0;
          if (file.size > MAXB) throw new Error(file0.name + ' is over 5 MB');
          docs[k] = await upDoc(uid + '/' + k + '-' + Date.now() + '-' + file.name.replace(/[^\w.-]/g, '_'), file)
        }
      }
      if (!docs.id || !docs.photo) throw new Error('Please attach your valid ID and a passport photo.');
      await rest('rpc/submit_vendor_application', {
        method: 'POST',
        body: JSON.stringify({
          p: {
            business_name: f.business.value.trim(),
            owner_name: f.owner.value.trim(),
            phone: f.phone.value.trim(),
            email: f.email.value.trim(),
            address: f.address.value.trim(),
            city_state: f.city.value.trim(),
            business_type: f.btype.value.trim(),
            cac_number: f.cac_no.value.trim(),
            years_in_business: f.years.value,
            categories: cats,
            other_products: f.other.value.trim(),
            bank_name: f.bank.value.trim(),
            account_name: f.acname.value.trim(),
            account_number: f.acno.value.trim(),
            docs,
            declaration: f.decl.checked,
            signed_name: f.signed.value.trim()
          }
        })
      });
      app = { status: 'pending', business_name: f.business.value };
      f.hidden = true;
      document.body.appendChild(f);
      panel()
    } catch (x) {
      m(x.message.replace(/^.*"message":"([^"]+)".*$/, '$1'))
    }
    b.disabled = false
  }
}
// ---- search, misc
let idx = null;

async function vvSearch(e) {
  e.preventDefault();
  const q = $('#q').value.trim().toLowerCase();
  if (!q) return false;
  if (!idx) try {
    idx = await (await fetch('/search.json')).json()
  } catch (x) {
    idx = []
  }
  idx = idx.concat(Object.keys(VV_PRODUCTS).filter(i => P(i).db && !P(i).st).map(i => [P(i).name, purl(i)]))
  const hits = idx.filter(r => r[0].toLowerCase().includes(q)).slice(0, 12);
  let b = $('.res');
  if (!b) {
    b = document.createElement('div');
    b.className = 'res';
    $('.search').appendChild(b)
  }
  b.innerHTML = hits.length ? hits.map(r => `<a href="${r[1]}">${r[0]}</a>`).join('') : '<a href="#">No match. Try another word.</a>';
  return false
}

document.addEventListener('click', e => {
  if (!e.target.closest('.search')) {
    const b = $('.res');
    if (b) b.remove()
  }
});

function gmSet(t) {
  $('#gm').src = t.src;
  $$('.th3 img').forEach(x => x.classList.toggle('on', x == t))
}

document.addEventListener('error', e => {
  const t = e.target;
  if (t.tagName == 'IMG' && !t.dataset.fb) {
    t.dataset.fb = 1;
    t.src = '/img/placeholder.svg'
  }
}, true);

function vvZoom(i) {
  window.open(i.src, '_blank')
}

async function chkAdmin() {
  if (!sess || !SUPA_URL) return;
  const k = 'vva' + sess.user.id;
  let v = null;
  try { v = sessionStorage.getItem(k) } catch (e) {}
  if (v === null) {
    try {
      v = (await rest('admins?select=user_id')).length ? '1' : '0';
      try { sessionStorage.setItem(k, v) } catch (e2) {}
    } catch (e) {
      v = '0'
    }
  }
  const l = $('#admlink');
  if (l) l.hidden = v != '1'
}

function dbGrids() {
  const d = Object.keys(VV_PRODUCTS).filter(i => P(i).db && !P(i).st), n = $('#newp');
  if (n && d.length) {
    n.hidden = false;
    n.querySelector('.pgrid').innerHTML = d.slice(0, 8).map(pcard).join('')
  }
  const c = $('#dbc');
  if (c) {
    const l = d.filter(i => P(i).cat === c.dataset.cat);
    if (l.length) {
      c.hidden = false;
      c.querySelector('.pgrid').innerHTML = l.map(pcard).join('')
    }
  }
}

async function init() {
  await Promise.race([loadDb(), new Promise(r => setTimeout(r, 2500))]);
  cart = cart.filter(c => c.ask || P(c.id));
  wl = wl.filter(P);
  $$('.pr[data-pid]').forEach(s => {
    const p = P(s.dataset.pid);
    if (p) s.firstChild.nodeValue = naira(p.price)
  });
  dbGrids();
  draw();
  wdraw();
  vvBuy();
  prodPage();
  trkInit();
  authInit();
  vendorInit();
  shopInit();
  cartPage();
  wlPage()
}(async () => {
  await init();
  await ensureSess();
  acctBtn();
  chkAdmin();
  ckInit();
  acctInit();
  await wlSync()
})();

const bat = $('#bat');
if (bat && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
  let v = 100;
  const t = setInterval(() => {
    v--;
    bat.textContent = v + '%';
    if (v <= 88) clearInterval(t)
  }, 260)
} else if (bat) bat.textContent = '88%';
