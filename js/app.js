/* Shared by every page that loads /js/app.js, and by index.html (js/pages/index.js is the same file).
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
let RATE = { 3: .06, 6: .12, 12: .24, 18: .34, 24: .45 };
let NOINST = ['Groceries & Supermarket']; // PLACEHOLDER instalment markups per tenure. Replace with your real rates.
let MIN_INST = 20000, MIN_INST_CART = 20000, LATE_FEE = 1000;
const MAX_INST_ITEMS = 5;
// No minimum order: any amount can be ordered. Under ₦ 20,000 the customer pays a delivery fee (see DLV).
const MIN_ORDER = 0;
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href="/checkout"], #co .dkb');
  if (!a) return;
  let t = 0;
  try { t = lines().reduce((s, l) => s + l.p.price * l.qty, 0) } catch (_) { return }
  if (t > 0 && t < MIN_ORDER) {
    e.preventDefault(); e.stopPropagation();
    toast('Minimum order is ' + naira(MIN_ORDER) + '. Add ' + naira(MIN_ORDER - t) + ' more to check out.')
  }
}, true);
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
let LATE_FEE_W = 500;
const WEEKS = [4, 8, 13, 26, 39, 52], wkTotal = (p, w) => Math.round(p * (1 + (RATE[3] / 3) * w * 12 / 52) * 100) / 100, wkMin = (p, w) => Math.ceil(wkTotal(p, w) / w), wkMax = m => Math.floor(m * 52 / 12);
let cart = lsGet('vvc', []).map(c => ({ ...c, qty: c.qty || 1 })), wl = lsGet('vvw', []), sess = lsGet('vvs', null), pq = 1;

function toast(m, ms) {
  const t = $('#toast');
  t.textContent = m;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), ms || 2600)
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
    const an = {
      headers: { Authorization: 'Bearer ' + SUPA_KEY }
    };
    try {
      const st = await rest('store_settings?select=*', an);
      st.forEach(x => {
        if (x.key == 'min_instalment') MIN_INST = Math.max(+x.value || 0, 20000);
        if (x.key == 'min_instalment_cart') MIN_INST_CART = Math.max(+x.value || 0, 20000);
        if (x.key == 'late_fee') LATE_FEE = +x.value;
        if (x.key == 'delivery_free_min') DLV.free_min = +x.value || 20000;
        if (x.key == 'delivery_base') DLV.base = +x.value || 0;
        if (x.key == 'delivery_per_km') DLV.per_km = +x.value || 0;
        if (x.key == 'delivery_min') DLV.min = +x.value || 0;
        if (x.key == 'delivery_max') DLV.max = +x.value || 10000;
        if (x.key == 'shop_location' && Array.isArray(x.value)) DLV.shop = x.value;
        if (x.key == 'delivery_areas' && Array.isArray(x.value) && x.value.length) DLV.areas = x.value;
        if (x.key == 'late_fee_weekly') LATE_FEE_W = +x.value;
        if (x.key == 'no_instalment_cats') NOINST = x.value || []
      });
      const rt = await rest('interest_rates?select=*', an);
      if (rt.length) {
        const o = {};
        rt.forEach(r => o[r.tenure_months] = +r.markup_pct / 100);
        RATE = o
      }
    } catch (e) {}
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
        inst: d.requires_install ? (+d.install_fee || 0) : 0,
        instPay: d.requires_install ? (+d.installer_payout || 0) : 0,
        db: 1
      }
    })
  } catch (e) {}
}
// ---- delivery fee (by distance) and optional installation. Rates live in Admin > Settings.
let DLV = {
  free_min: 20000, base: 500, per_km: 150, min: 500, max: 10000, uyo_km: 12, road: 1.3, shop: [5.0377, 7.9128],
  areas: [
    { n: 'Uyo: Town centre', km: 2, uyo: 1 }, { n: 'Uyo: Ikot Ekpene Road', km: 4, uyo: 1 }, { n: 'Uyo: Aka Road', km: 3, uyo: 1 },
    { n: 'Uyo: Use Offot', km: 4, uyo: 1 }, { n: 'Uyo: Nwaniba Road', km: 5, uyo: 1 }, { n: 'Uyo: Ewet Housing', km: 6, uyo: 1 },
    { n: 'Uyo: Shelter Afrique', km: 7, uyo: 1 }, { n: 'Uyo: Itam', km: 10, uyo: 1 }, { n: 'Abak', km: 40, uyo: 0 },
    { n: 'Ikot Ekpene', km: 35, uyo: 0 }, { n: 'Oron', km: 60, uyo: 0 }, { n: 'Eket', km: 80, uyo: 0 }
  ]
};
let INS = null;
const insMap = () => INS || (INS = lsGet('vvi', {}));
const insOn = id => !!insMap()[id];
function vvInsSet(id, on) {
  const m = insMap();
  if (on) m[id] = 1; else delete m[id];
  lsSet('vvi', m)
}
function vvInsC(id, on) {
  vvInsSet(id, on);
  cartPage()
}
const insLines = L => L.filter(l => l.p.inst && insOn(l.id)).map(l => ({ id: l.id, name: l.p.name, qty: l.qty, fee: l.p.inst * l.qty, payout: (l.p.instPay || 0) * l.qty }));
const dlvCalc = (sub, km, uyo, free) => {
  if (free) return { fee: 0, why: 'Free (Spin reward)' };
  if (!(km > 0)) return { fee: null, why: 'Choose your area' };
  if (uyo && sub >= DLV.free_min) return { fee: 0, why: 'Free in Uyo' };
  const f = Math.round(Math.min(DLV.max, Math.max(DLV.min, DLV.base + DLV.per_km * km)) / 50) * 50;
  return { fee: f, why: naira(f) + ' (' + (Math.round(km * 10) / 10) + ' km)' }
};
function instBox(id, p) {
  const on = insOn(id);
  return `<div class="inst-box"><div><b>Installation available</b><span>This item needs a professional installer. Installation is not in the price above, add it only if you want it.</span></div><div class="ip"><small>Installation cost</small><b>${naira(p.inst)}</b></div><button type="button" class="btn ${on?'':'ghost'}" data-id="${esc(id)}" onclick="vvInsT(this)">${on?'Installation added. Tap to remove':'Add installation (+'+naira(p.inst)+')'}</button><p class="note" id="insn">${on?'With installation: '+naira(p.price+p.inst)+' (shown at checkout)':'Without installation: '+naira(p.price)}</p></div>`
}
function vvInsT(b) {
  const id = b.dataset.id, p = P(id), on = !insOn(id);
  vvInsSet(id, on);
  b.classList.toggle('ghost', !on);
  b.textContent = on ? 'Installation added. Tap to remove' : 'Add installation (+' + naira(p.inst) + ')';
  $('#insn').textContent = on ? 'With installation: ' + naira(p.price + p.inst) + ' (shown at checkout)' : 'Without installation: ' + naira(p.price)
}
// ---- spin rewards
window.SPC = null;

async function spLoad() {
  if (!sess || !SUPA_URL) return;
  try {
    const s = await rest('rpc/spin_status', { method: 'POST', body: '{}' });
    window.SPC = (s && s.claims && s.claims[0]) || null
  } catch (e) {}
  spNudge();
  if (window.spSum) window.spSum()
}

function spNudge() {
  document.querySelectorAll('.spn').forEach(x => x.remove());
  const c = window.SPC;
  if (!c) return;
  const t = lines().reduce((s, l) => s + (l.p ? l.p.price * l.qty : 0), 0), n = c.min_order - t, h = `<div class="spn"><b>🎁 You won: ${esc(c.name)} + free delivery</b><div class="bar"><b style="width:${Math.min(100,t/c.min_order*100)}%"></b></div><span>${n>0?'Your cart needs '+naira(c.min_order)+' or more to claim it. Add '+naira(n)+' more.':'You qualify. Select it at checkout.'}</span></div>`;
  [$('#pc'), $('#co .dkb')].forEach(b => {
    if (b) b.insertAdjacentHTML('beforebegin', h)
  })
}
// ---- cart
const cqty = () => cart.filter(c => !c.ask).reduce((s, c) => s + c.qty, 0), lines = () => cart.map((c, i) => ({ ...c, i })).filter(c => !c.ask && !c.off && P(c.id)).map(c => ({ ...c, p: P(c.id) }));

// ---- size and colour options (products.sizes / products.colors)
let pv = { size: '', color: '' };
const optsOf = p => {
  const r = (p && p.raw) || {}, f = a => Array.isArray(a) ? a.map(x => String(x).trim()).filter(Boolean) : [];
  return { sizes: f(r.sizes), colors: f(r.colors) }
}, optTxt = c => [c && c.size ? 'Size: ' + c.size : '', c && c.color ? 'Color: ' + c.color : ''].filter(Boolean).join(' · '),
  vvSame = (x, id, s) => x.id === id && (x.size || '') === s.size && (x.color || '') === s.color,
  vvMerge = a => {
    const m = {};
    a.forEach(i => { m[i.id] = (m[i.id] || 0) + i.qty });
    return Object.keys(m).map(id => ({ id, qty: m[id] }))
  };

function vvOptHtml(d, id) {
  const f = a => Array.isArray(a) ? a.map(x => String(x).trim()).filter(Boolean) : [], S = f(d && d.sizes), C = f(d && d.colors);
  pv = { size: S.length == 1 ? S[0] : '', color: C.length == 1 ? C[0] : '' };
  if (!S.length && !C.length) return '';
  const grp = (k, label, arr) => arr.length ? `<div class="vg"><span class="vl">${label}: <em data-sel="${k}">${esc(pv[k])}</em></span><div class="chips">${arr.map(v => `<button type="button" class="ch${pv[k] === v ? ' on' : ''}" data-k="${k}" data-v="${esc(v)}" onclick="vvPick('${k}',this)">${k == 'color' && window.CSS && CSS.supports('color', v) ? `<i class="sw" style="background:${esc(v)}"></i>` : ''}${esc(v)}</button>`).join('')}</div></div>` : '';
  return `<div class="vopt" id="vopt" data-id="${esc(id)}">${grp('size', 'Size', S)}${grp('color', 'Color', C)}</div>`
}

function vvPick(k, b) {
  pv[k] = b.dataset.v;
  $$('#vopt [data-k="' + k + '"]').forEach(x => x.classList.toggle('on', x === b));
  const l = $('#vopt [data-sel="' + k + '"]');
  if (l) l.textContent = pv[k];
  $('#vopt').classList.remove('need')
}

/* Returns the shopper's size/colour choice for a product, or null (and tells them) when a required choice is missing.
   Products without options pass straight through. Off the product page we send the shopper there to choose. */
function vvChoose(id) {
  const o = optsOf(P(id)), none = { size: '', color: '', line: {} };
  if (!o.sizes.length && !o.colors.length) return none;
  const box = document.getElementById('vopt');
  if (!box || box.dataset.id !== id) {
    toast('Please choose ' + (o.sizes.length && o.colors.length ? 'a size and color' : o.sizes.length ? 'a size' : 'a color') + ' on the product page');
    setTimeout(() => { location.href = purl(id) }, 900);
    return null
  }
  const miss = o.sizes.length && !pv.size ? 'size' : o.colors.length && !pv.color ? 'color' : '';
  if (miss) {
    toast('Please choose a ' + miss);
    box.classList.add('need');
    box.scrollIntoView({ block: 'center', behavior: 'smooth' });
    return null
  }
  return { size: pv.size, color: pv.color, line: { ...(pv.size ? { size: pv.size } : {}), ...(pv.color ? { color: pv.color } : {}) } }
}

function save() {
  lsSet('vvc', cart);
  draw();
  cartPage();
  spNudge()
}

function draw() {
  $('#cc').textContent = cart.length;
  const sel = cart.filter(c => !c.off && !c.ask), tot = sel.reduce((s, c) => s + (P(c.id) ? P(c.id).price * c.qty : 0), 0);
  $('#items').innerHTML = cart.length ? cart.map((c, i) => {
    const p = c.ask ? null : P(c.id);
    return `<div class="dit"><button type="button" class="dck${c.off?'':' on'}" onclick="vvSel(${i})" aria-label="Select item"></button>${p?`<a class="dimg" href="${purl(c.id)}"><img src="${p.img}" alt=""></a>`:'<span class="dimg"></span>'}<div class="dinf"><a class="dnm" href="${p?purl(c.id):'#'}">${esc(p?p.name:c.name)}</a><small>${p?esc(p.brand||p.cat||''):'Price request'}</small>${optTxt(c)?`<small class="vo">${esc(optTxt(c))}</small>`:''}${p?`<b class="dpr">${naira(p.price)}</b><div class="dq"><button type="button" onclick="vvSetQty(${i},-1)" aria-label="Less">‹</button><b>${c.qty}</b><button type="button" onclick="vvSetQty(${i},1)" aria-label="More">›</button></div>`:''}</div><button type="button" class="ddl" onclick="vvDel(${i})" aria-label="Remove"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 10v6M14 10v6"/></svg></button></div>`
  }).join('') : '<p class="emp">Your cart is empty.</p>';
  const d = $('#dsub');
  if (d) d.textContent = naira(tot);
  const a = $('#dall');
  if (a) a.classList.toggle('on', cart.length > 0 && cart.every(c => !c.off))
}

function vvSel(i) {
  cart[i].off = !cart[i].off;
  save()
}

function vvSelAll() {
  const on = cart.every(c => !c.off);
  cart.forEach(c => {
    c.off = on
  });
  save()
}

function vvCheckout() {
  if (!cart.some(c => !c.off && !c.ask)) {
    toast(cart.length ? 'Select at least one item' : 'Your cart is empty');
    return
  }
  const _t = lines().reduce((s, l) => s + l.p.price * l.qty, 0);
  if (_t < MIN_ORDER) {
    toast('Minimum order is ' + naira(MIN_ORDER) + '. Add ' + naira(MIN_ORDER - _t) + ' more to check out.');
    return
  }
  location.href = '/checkout'
}

function vvPts() {
  if (!sess || !SUPA_URL) return;
  rest('rpc/my_points', { method: 'POST', body: '{}' }).then(b => {
    b = Math.min(500, Math.max(0, +b || 0));
    document.querySelectorAll('.vpc').forEach(x => x.remove());
    const a = $('#an');
    if (a && b > 0) {
      const l = $('#acct');
      if (l) l.title = 'You have ' + b + ' Value Points'
    }
  }).catch(() => {})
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
  const sel = vvChoose(id);
  if (!sel) return false;
  const c = cart.find(x => vvSame(x, id, sel));
  c ? (c.qty = Math.min(10, c.qty + q), c.off = false) : cart.push({ id, qty: q, ...sel.line });
  save();
  toast('Added to cart');
  return true
}

function vvBuyNow(id) {
  const sel = vvChoose(id);
  if (!sel) return;
  const b = $('#buy');
  lsSet('vvp', {
    mode: b.dataset.mode || 'full',
    months: +(b.dataset.months || 12)
  });
  cart.forEach(x => {
    x.off = true
  });
  const c = cart.find(x => vvSame(x, id, sel));
  c ? (c.qty = pq, c.off = false) : cart.push({ id, qty: pq, ...sel.line });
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
  const total = L.reduce((s, l) => s + l.p.price * l.qty, 0), n = L.reduce((s, l) => s + l.qty, 0), noI = L.some(l => NOINST.includes(l.p.cat)), big = L.some(l => l.p.price >= MIN_INST), okI = !noI && big && total >= MIN_INST_CART && n <= MAX_INST_ITEMS, mx = capBy(total), ms = [3, 6, 12, 18, 24].filter(m => m <= mx), pl = lsGet('vvp', {});
  return {
    total,
    n,
    okI,
    ms,
    ws: WEEKS.filter(w => w <= wkMax(mx)),
    mode: pl.mode == 'inst' && okI ? 'inst' : 'full',
    m: ms.includes(pl.months) ? pl.months : mx,
    why: noI ? 'Instalments are not available for groceries and similar items.' : !big ? 'Instalments are only for items of ' + naira(MIN_INST) + ' or more.' : total < MIN_INST_CART ? 'Add ' + naira(MIN_INST_CART - total) + ' more to your cart to unlock instalments.' : 'Instalments allow up to ' + MAX_INST_ITEMS + ' items per order.'
  }
}

function cartPage() {
  const el = $('#cp');
  if (!el) return;
  if (!window._cpr) {
    window._cpr = 1;
    cart.forEach(c => {
      delete c.off
    });
    lsSet('vvc', cart);
    draw()
  }
  const L = lines();
  if (!L.length) {
    el.innerHTML = '<div class="empty"><h2>Your cart is empty</h2><p class="lead">Add something you love, or check your wishlist.</p><a class="btn" href="/shop">Continue shopping</a> <a class="btn ghost" href="/wishlist">View wishlist</a></div>';
    return
  }
  const q = plan0(L), I = q.mode == 'inst';
  el.innerHTML = `<div class="ck-g"><div class="tbl"><div class="th"><span>Product</span><span>${I?'Monthly':'Price'}</span><span>Quantity</span><span>${I?'Monthly total':'Total'}</span></div>${L.map(l=>{const i=l.i,u=I?mo(l.p.price,q.m):l.p.price;return `<div class="tr2"><div class="pr2"><img src="${l.p.img}" alt=""><div><a href="${purl(l.id)}"><b>${esc(l.p.name)}</b></a>${optTxt(l)?`<br><small class="vo">${esc(optTxt(l))}</small>`:''}<br><small class="g">In stock</small><br>${l.p.inst?`<label class="insl"><input type="checkbox" onchange="vvInsC('${esc(l.id)}',this.checked)" ${insOn(l.id)?'checked':''}> Add installation (+${naira(l.p.inst*l.qty)})</label><br>`:''}<button class="lk" onclick="vvDel(${i})">Remove</button> <button class="lk" onclick="vvLater(${i})">Save for later</button></div></div><span>${naira(u)}</span><span class="qt"><button onclick="vvSetQty(${i},-1)">−</button><b>${l.qty}</b><button onclick="vvSetQty(${i},1)">+</button></span><b class="o">${naira(u*l.qty)}</b></div>`}).join('')}<div class="row"><a class="btn ghost" href="/shop">Continue shopping</a><button class="btn ghost" onclick="vvClear()">Clear cart</button></div></div>
 <aside class="sum"><h2>Order summary</h2><div class="sl"><span>Items</span><b>${q.n}</b></div>${I?`<div class="sl"><span>Monthly payment</span><b>${naira(mo(q.total,q.m))}</b></div><div class="sl"><span>Months</span><b>${q.m}</b></div>`:`<div class="sl"><span>Subtotal</span><b>${naira(q.total)}</b></div>`}<div class="sl"><span>Delivery</span><b>${q.total>=DLV.free_min?'Free in Uyo':'Fee by distance, shown at checkout'}</b></div>${(()=>{const n=insLines(L).reduce((s,x)=>s+x.fee,0);return n?`<div class="sl"><span>Installation</span><b>${naira(n)}</b></div>`:''})()}<h3>Choose your payment option</h3>
 <label class="opt"><input type="radio" name="pm" value="full" ${I?'':'checked'}><span><b>Pay in full</b><br>${naira(q.total)}, price locked.</span></label>
 <label class="opt ${q.okI?'':'dis'}"><input type="radio" name="pm" value="inst" ${I?'checked':''} ${q.okI?'':'disabled'}><span><b>Pay in instalments</b><br>${q.okI?'Choose 3 to '+q.ms[q.ms.length-1]+' months':q.why}</span></label>
 ${I?`<label>Number of months <select id="cm">${q.ms.map(m=>`<option ${m==q.m?'selected':''}>${m}</option>`)}</select></label>`:''}${q.total<MIN_ORDER?'<p class="note" style="color:#b42318;font-weight:600">Minimum order is '+naira(MIN_ORDER)+'. Add '+naira(MIN_ORDER-q.total)+' more to check out.</p><a class="btn" href="/shop" id="pc">Add more items</a>':'<a class="btn" href="/checkout" id="pc">Proceed to checkout</a>'}<p class="note">Payment is online through Paystack. An account is needed to order.</p></aside></div>`;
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
  if (vvAddId(id, 1) && wl.includes(id)) vvHeart(id)
}
// ---- product buy panel
function vvBuy() {
  const el = $('#buy');
  if (!el) return;
  const p = P(el.dataset.pid), ok = p.price >= MIN_INST && !NOINST.includes(p.cat), ms = [3, 6, 12, 18, 24].filter(m => m <= capFor(p));
  el.dataset.mode = 'full';
  el.dataset.months = ms[ms.length - 1];
  el.innerHTML = `<div class="tabs"><button class="on" data-m="full">Pay in full</button><button data-m="inst" ${ok?'':'disabled'}>Pay in instalments</button></div><div class="amt" id="amt"></div><label id="mrow" hidden>How many months? <select id="mo">${ms.map(m=>`<option ${m==ms[ms.length-1]?'selected':''}>${m}</option>`)}</select></label><p class="note" id="bn"></p>`;
  const up = () => {
    const inst = el.dataset.mode == 'inst', m = +$('#mo').value;
    el.dataset.months = m;
    $('#mrow').hidden = !inst;
    $('#amt').innerHTML = inst ? `${naira(mo(p.price,m))}<small> per month for ${m} months</small>` : `${naira(p.price)}<small> fixed price</small>`;
    $('#bn').textContent = inst ? 'Your full instalment agreement is shown to you before your first payment. Instalments apply once your cart totals ' + naira(MIN_INST_CART) + ' or more. You can pay monthly or weekly at checkout.' : (ok ? 'Price is locked when you pay in full.' : NOINST.includes(p.cat) ? 'Instalments are not available for groceries. Full payment only.' : 'Instalments are only for items of ' + naira(MIN_INST) + ' or more. This item is full payment only.')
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
  return `<div class="pc">${vvNew(p.raw)?'<span class="nb">New arrival</span>':''}<button class="heart" data-id="${id}" onclick="vvHeart('${id}')" aria-label="Save to wishlist"><i>♡</i></button><a href="${purl(id)}"><img src="${p.img}" alt="${esc(p.name)}" loading="lazy"><div><small>${esc(p.brand)}</small><h3>${esc(p.name)}</h3><p>${esc(p.short)}…</p><span class="pr">${naira(p.price)}${p.price>=MIN_INST&&!(NOINST||[]).includes(p.cat)?'<small>Instalments available</small>':''}</span></div></a></div>`
};

function shopInit() {
  const sf = $('#sf');
  if (!sf) return;
  const ids = Object.keys(VV_PRODUCTS), uniq = a => [...new Set(a.filter(Boolean))].sort(), cats = uniq(ids.map(i => P(i).cat)), brands = uniq(ids.map(i => P(i).brand)), qs = new URLSearchParams(location.search), tm = i => {
    const r = P(i).raw;
    return r && r.created_at ? Date.parse(r.created_at) : 0
  };
  const chk = (g, v, c) => `<label class="chk"><input type="checkbox" data-g="${g}" value="${esc(v)}"${c?' checked':''}> ${esc(v)}</label>`, pr = [['Under ₦ 50,000', 0, 50000], ['₦ 50,000 to ₦ 150,000', 50000, 150000], ['₦ 150,000 to ₦ 500,000', 150000, 500000], ['Over ₦ 500,000', 500000, 0]];
  sf.innerHTML = `<h3>Search</h3><input id="fq" class="fq" type="search" placeholder="Search in the shop" value="${esc(qs.get('q')||'')}"><h3>Category</h3><div class="fl">${cats.map(c=>chk('c',c,qs.get('cat')===c)).join('')}</div><h3>Brand</h3><div class="fl">${brands.map(b=>chk('b',b)).join('')}</div><h3>Price (₦)</h3><div class="pf"><input id="pmin" type="number" placeholder="Min" min="0"><input id="pmax" type="number" placeholder="Max" min="0"></div><div class="pch">${pr.map(([l,a,b])=>`<button type="button" data-a="${a}" data-b="${b}">${l}</button>`).join('')}</div><h3>Show only</h3><label class="chk"><input type="checkbox" id="fnew"> New arrivals</label><label class="chk"><input type="checkbox" id="finst"> Available on instalments</label><button type="button" class="btn ghost fclr" id="fclr">Clear all filters</button>`;
  const ss = $('#ss');
  ss.innerHTML = '<option value="">Sort: Recommended</option><option value="new">Newest first</option><option value="lo">Price: low to high</option><option value="hi">Price: high to low</option><option value="az">Name: A to Z</option>';
  if (!$('#ftog')) {
    const b = document.createElement('button');
    b.type = 'button';
    b.id = 'ftog';
    b.className = 'btn ghost ftog';
    b.textContent = 'Filters';
    b.onclick = () => sf.classList.toggle('open');
    sf.parentNode.insertBefore(b, sf)
  }
  const run = () => {
    const cs = $$('#sf input[data-g=c]:checked').map(x => x.value), bs = $$('#sf input[data-g=b]:checked').map(x => x.value), a = +$('#pmin').value || 0, b = +$('#pmax').value || 1e12, q = $('#fq').value.trim().toLowerCase(), nw = $('#fnew').checked, ins = $('#finst').checked, s = ss.value;
    let r = ids.filter(i => {
      const p = P(i);
      return (!cs.length || cs.includes(p.cat)) && (!bs.length || bs.includes(p.brand)) && p.price >= a && p.price <= b && (!q || (p.name + ' ' + p.brand + ' ' + (p.short || '')).toLowerCase().includes(q)) && (!nw || vvNew(p.raw)) && (!ins || (p.price >= MIN_INST && !(NOINST || []).includes(p.cat)))
    });
    if (s == 'lo') r.sort((x, y) => P(x).price - P(y).price);
    else if (s == 'hi') r.sort((x, y) => P(y).price - P(x).price);
    else if (s == 'az') r.sort((x, y) => P(x).name.localeCompare(P(y).name));
    else if (s == 'new') r.sort((x, y) => tm(y) - tm(x));
    else r.sort((x, y) => vvPin(x) - vvPin(y));
    $('#sc').textContent = `Showing ${r.length} of ${ids.length} products`;
    $('#sg').innerHTML = r.length ? r.map(pcard).join('') : '<p class="lead">No products match. Clear the filters.</p>';
    wdraw()
  };
  sf.addEventListener('input', run);
  ss.oninput = run;
  $$('.pch button').forEach(x => x.onclick = () => {
    $('#pmin').value = +x.dataset.a || '';
    $('#pmax').value = +x.dataset.b || '';
    run()
  });
  $('#fclr').onclick = () => {
    $$('#sf input[type=checkbox]').forEach(x => x.checked = false);
    $('#fq').value = '';
    $('#pmin').value = '';
    $('#pmax').value = '';
    ss.value = '';
    run()
  };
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
        let d = nextUrl();
        if (!new URLSearchParams(location.search).get('next')) try {
          const r = await rest('admins?select=role&user_id=eq.' + sess.user.id);
          if (r[0] && r[0].role == 'supplier') d = '/supplier'
        } catch (e) {}
        location.href = d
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
const loadOrders = async () => OC || (OC = await rest('orders?select=id,tracking_code,payment_plan,tenure_months,monthly_amount,pay_frequency,tenure_weeks,min_payment,base_total,created_at,phone,order_items(product_id,name,qty),instalments(id,due_no,due_date,amount,status,late_fee),payments(reference,amount,status,created_at),tracking_events(stage,created_at)&order=created_at.desc'));
const lastEv = o => (o.tracking_events || []).slice().sort((a, b) => a.created_at < b.created_at ? -1 : 1).pop(), stat = o => {
  const e = lastEv(o);
  return e ? (ST[e.stage] || 'Processing') : 'Processing'
}, chip = o => {
  const s = stat(o);
  return `<span class="chip ${s=='Delivered'?'ok':/Shipped|Out/.test(s)?'bl':'am'}">${s}</span>`
};

const dt = d => new Date(d).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });

function plan(o) {
  const I = (o.instalments || []).slice().sort((a, b) => a.due_no - b.due_no), wk = o.pay_frequency == 'weekly',
    tot = I.reduce((s, i) => s + +i.amount + (wk ? +(i.late_fee || 0) : 0), 0),
    paid = wk ? (o.payments || []).filter(p => p.status == 'success').reduce((s, p) => s + +p.amount, 0) : I.filter(i => i.status == 'paid').reduce((s, i) => s + +i.amount, 0),
    nx = I.find(i => i.status != 'paid'), rem = Math.max(0, tot - paid);
  return {
    I,
    tot,
    paid,
    rem,
    nx,
    wk,
    min: wk ? Math.min(+o.min_payment || 0, rem) : 0,
    pct: tot ? Math.min(100, Math.round(paid / tot * 100)) : 0,
    left: I.filter(i => i.status != 'paid').length
  }
}

const img = o => {
  const it = (o.order_items || [])[0];
  return it && P(it.product_id) ? `<img src="${P(it.product_id).img}" alt="">` : ''
};

const orderRow = o => `<div class="orow">${img(o)}<div><b>Order ${esc(o.tracking_code)}</b> ${chip(o)}<br><small>${dt(o.created_at)} · ${(o.order_items||[]).map(i=>esc(i.name)+(i.qty>1?' ×'+i.qty:'')).join(', ')}</small></div><div class="ra"><b>${o.payment_plan=='full'?naira(o.base_total):o.pay_frequency=='weekly'?naira(o.min_payment)+'<small> /week min</small>':naira(o.monthly_amount)+'<small> /month</small>'}</b><a class="btn ghost" href="/track?code=${esc(o.tracking_code)}&phone=${encodeURIComponent(o.phone)}">Track</a></div></div>`;
const planCard = o => {
  const p = plan(o);
  return `<div class="plc"><div class="pr2">${img(o)}<div><b>${(o.order_items||[]).map(i=>esc(i.name)).join(', ')}</b><br><small>Order ${esc(o.tracking_code)} · ${p.wk?o.tenure_weeks+' weeks':o.tenure_months+' months'}</small></div></div><div class="bar"><i style="width:${p.pct}%"></i></div><div class="sl"><span>Paid so far</span><b class="g">${naira(p.paid)}</b></div><div class="sl"><span>Remaining balance</span><b class="o">${naira(p.rem)}</b></div><div class="sl"><span>Payments left</span><b>${p.left} of ${p.I.length}</b></div>${p.nx&&p.wk?flexBox(o,p):p.nx?`<div class="sl"><span>Next payment</span><b>${naira(p.nx.amount)} on ${dt(p.nx.due_date)}</b></div>`:'<p class="note g">Fully paid. Your product is released.</p>'}</div>`
};

const flexBox = (o, p) => {
  const mn = p.min, od = p.I.filter(i => i.status != 'paid' && new Date(i.due_date) < new Date(new Date().toDateString())).length;
  return `<div class="flex"><div class="sl"><span>Weekly minimum</span><b>${naira(mn)}</b></div>${od?`<p class="note o">${od} week${od>1?'s are':' is'} overdue. Please pay at least the minimum to stay on track.</p>`:''}<label>How much do you want to pay now?<input type="number" id="fx-${o.id}" min="${mn}" max="${p.rem}" value="${mn}" step="0.01" inputmode="decimal"></label><div class="row"><button type="button" class="btn ghost" onclick="document.getElementById('fx-${o.id}').value=${mn}">Minimum</button><button type="button" class="btn ghost" onclick="document.getElementById('fx-${o.id}').value=${p.rem}">Pay everything</button><button type="button" class="btn" onclick="vvPayFlex('${o.id}')">Pay now</button></div><p class="note">Pay more in weeks you can. Your item is released once your balance reaches ₦ 0.</p></div>`
};

async function vvPayFlex(oid) {
  const el = document.getElementById('fx-' + oid), amt = Math.round(+el.value * 100) / 100;
  if (!(amt > 0)) return toast('Enter an amount');
  const ref = 'FLX' + Date.now();
  try {
    await rest('rpc/start_flexible_payment', {
      method: 'POST',
      body: JSON.stringify({ p_order: oid, p_amount: amt, p_reference: ref })
    })
  } catch (e) {
    let m = '';
    try { m = JSON.parse(e.message).message } catch (x) {}
    return toast(m || 'Could not start payment')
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

const vvPin = i => {
  const r = (P(i) || {}).raw;
  return r && r.pinned ? (+r.pin_sort || 1) : 1e9
};

function vvGalHtml(a, alt) {
  return `<div class="gal2"><div class="gmain"><img id="gm" src="${esc(a[0])}" alt="${esc(alt)}" onclick="vvZoom(this)">${a.length>1?`<button type="button" class="gnav gp" onclick="gmNav(-1)" aria-label="Previous photo">‹</button><button type="button" class="gnav gn" onclick="gmNav(1)" aria-label="Next photo">›</button><span class="gct" id="gct">1 / ${a.length}</span>`:''}</div>${a.length>1?`<div class="th3">${a.map((s,i)=>`<img src="${esc(s)}" alt="Photo ${i+1}" class="${i?'':'on'}" onclick="gmSet(this)">`).join('')}</div>`:''}</div>`
}

function gmNav(d) {
  const a = $$('.th3 img');
  if (a.length < 2) return;
  let i = a.findIndex(x => x.classList.contains('on'));
  gmSet(a[(i + d + a.length) % a.length])
}

function gmSwipe() {
  const g = $('#gm');
  if (!g) return;
  let x0 = null;
  g.addEventListener('touchstart', e => {
    x0 = e.touches[0].clientX
  }, { passive: true });
  g.addEventListener('touchend', e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 40) gmNav(dx < 0 ? 1 : -1);
    x0 = null
  })
}

function galStatic() {
  const g = document.querySelector('.pd>.gal');
  if (!g || document.getElementById('gm')) return;
  const a = [...g.querySelectorAll('img')].map(i => i.getAttribute('src')).filter(Boolean);
  if (!a.length) return;
  const alt = (g.querySelector('img') || {}).alt || '';
  g.outerHTML = vvGalHtml(a, alt);
  gmSwipe()
}

function heroTop() {
  const h = document.querySelector('a.feat');
  if (!h) return;
  const pins = Object.keys(VV_PRODUCTS).filter(i => {
    const r = P(i).raw;
    return P(i).db && r && r.pinned
  }).sort((a, b) => vvPin(a) - vvPin(b)).slice(0, 6);
  if (!pins.length) return;
  const w = document.createElement('div');
  w.className = 'feat fs';
  w.innerHTML = `<div class="fs-t">${pins.map(i=>{const p=P(i);return `<a class="fs-i" href="${purl(i)}">${vvNew(p.raw)?'<span class="nb">New arrival</span>':''}<img src="${esc(p.img)}" alt="${esc(p.name)}"><strong>${esc(p.name)}</strong><span>${esc(p.short||'')}</span><b class="fs-p">${naira(p.price)}</b></a>`}).join('')}</div>${pins.length>1?`<div class="fs-d">${pins.map((_,k)=>`<i class="${k?'':'on'}"></i>`).join('')}</div>`:''}`;
  h.replaceWith(w);
  if (pins.length < 2) return;
  const t = w.querySelector('.fs-t'), ds = [...w.querySelectorAll('.fs-d i')];
  let k = 0, hold = false;
  t.addEventListener('scroll', () => {
    k = Math.round(t.scrollLeft / t.clientWidth);
    ds.forEach((d, j) => d.classList.toggle('on', j == k))
  }, { passive: true });
  ['touchstart', 'mouseenter'].forEach(e => w.addEventListener(e, () => {
    hold = true
  }, { passive: true }));
  ['touchend', 'mouseleave'].forEach(e => w.addEventListener(e, () => {
    hold = false
  }, { passive: true }));
  setInterval(() => {
    if (hold || document.hidden) return;
    k = (k + 1) % pins.length;
    t.scrollTo({ left: k * t.clientWidth, behavior: 'smooth' })
  }, 4500)
}

function advPop(L) {
  setTimeout(() => {
    try {
      const seen = lsGet('vvadv', {}), now = Date.now(), n = L.find(x => x.popup && !(seen[x.id] > now - 864e5));
      if (!n || document.querySelector('.advp,.demo-pay,.vmod')) return;
      const u = n.image_path ? `${SUPA_DIRECT}/storage/v1/object/public/site-media/${esc(n.image_path)}` : '', d = document.createElement('div');
      d.className = 'demo-pay advp';
      d.innerHTML = `<div class="adpop"><button type="button" class="adx" aria-label="Close">×</button>${u?`<img src="${u}" alt="${esc(n.title)}">`:''}<h3>${esc(n.title)}</h3>${n.body?`<p>${esc(n.body)}</p>`:''}${n.link_url?`<a class="btn" href="${esc(n.link_url)}">Shop now</a>`:''}</div>`;
      document.body.appendChild(d);
      const cl = () => {
        seen[n.id] = now;
        lsSet('vvadv', seen);
        d.remove()
      };
      d.querySelector('.adx').onclick = cl;
      d.onclick = e => {
        if (e.target === d) cl()
      }
    } catch (e) {}
  }, 1200)
}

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
    v.insertAdjacentHTML('beforeend', `<div class="sum" style="margin-top:18px"><h2>My Value Points</h2><div class="stats"><div><b>${b}</b><span>Points balance</span></div></div><p class="note">Earn 10 points for every ₦ 1,000 you pay. Your balance is capped at 500 points. Redeem your points for rewards below. Photo and video reviews (+100) and referrals (+200) are coming soon.</p><h3>Rewards</h3>${rw.filter(r=>r.code!='discount_5000'&&!(+r.cost==750&&/deliver|ship/i.test(r.name))).map(r=>`<div class="sl"><span><b>${esc(r.name)}</b><br><small>${r.cost} points</small></span>${b>=r.cost?`<button class="btn ghost" onclick="vvRedeem('${esc(r.code)}')">Redeem</button>`:`<small>${r.cost-b} more points</small>`}</div>`).join('')}<h3>Recent activity</h3>${hs.length?hs.map(h=>`<div class="sl"><span>${esc(L[h.reason]||h.reason)}<br><small>${dt(h.created_at)}</small></span><b class="${h.points>0?'g':'o'}">${h.points>0?'+':''}${h.points}</b></div>`).join(''):'<p class="note">No points yet. They appear after your payment is confirmed.</p>'}</div>`)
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
  if (view == 'dash' || view == 'points') vpCard(v);
  if (view == 'orders') v.innerHTML = `<div class="sum">${O.map(orderRow).join('')||'<p class="note">No orders yet. <a href="/shop">Start shopping</a>.</p>'}</div>`;
  if (view == 'plans') {
    v.innerHTML = IP.length ? `<div class="stats"><div><b>${naira(IP.reduce((s,o)=>s+plan(o).paid,0))}</b><span>Paid so far</span></div><div><b>${naira(IP.reduce((s,o)=>s+plan(o).rem,0))}</b><span>Remaining balance</span></div><div><b>${IP.filter(o=>plan(o).left).length}</b><span>Active plans</span></div></div><div class="plans">${IP.map(o=>planCard(o)+`<table class="spec sch"><tr><th>#</th><th>Due</th><th>Amount</th><th>Status</th><th></th></tr>${plan(o).I.map((i,k,a)=>`<tr><td>${i.due_no}</td><td>${dt(i.due_date)}</td><td>${naira(+i.amount+(+i.late_fee||0))}</td><td>${i.status=='paid'?'<span class="chip ok">Paid</span>':new Date(i.due_date)<new Date(new Date().toDateString())?'<span class="chip rd">Overdue</span>':'<span class="chip am">Upcoming</span>'}</td><td>${o.pay_frequency!='weekly'&&i.status!='paid'&&a.find(x=>x.status!='paid')===i?`<button class="btn ghost" onclick="vvPayInst('${i.id}',${i.amount})">Pay now</button>`:''}</td></tr>`).join('')}</table>`).join('')}</div>` : '<div class="empty"><h2>No instalment plans yet</h2><p class="lead">Choose "Pay in instalments" at checkout on items from ₦ 10,000.</p><a class="btn" href="/installment-plan">How instalments work</a></div>'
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
  if (o.spin) {
    try {
      await rest('rpc/spin_reserve', {
        method: 'POST',
        body: JSON.stringify({ p_claim: o.spin, p_order: ref })
      })
    } catch (e) {
      return toast('Your Spin reward is no longer available. Please refresh checkout.')
    }
  }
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
          frequency: o.freq || 'monthly',
          weeks: o.weeks || 0,
          pay_now: o.freq == 'weekly' ? o.now : null,
          items: vvMerge(o.items),
          signed_name: o.signed,
          points: o.points || 0,
          use_discount: !!o.usedisc,
          spin_claim: o.spin || null,
          reference: ref
        }
      })
    });
    if (j && j.code) code = j.code;
    try {
      await rest('rpc/save_order_extras', {
        method: 'POST',
        body: JSON.stringify({ p_reference: ref, p_code: code, p_area: o.area || '', p_km: o.km || 0, p_uyo: !!o.uyo, p_free: !!o.dfree, p_items: vvMerge(o.items), p_install: (o.il || []).map(x => ({ id: x.id, qty: x.qty })) })
      })
    } catch (_) {}
  } catch (e) {
    return toast('Could not place your order. Please try again.')
  }
  psPay({
    email: o.email,
    amount: o.now,
    ref,
    done: () => {
      if (o.spin) rest('rpc/spin_confirm', {
        method: 'POST',
        body: JSON.stringify({ p_claim: o.spin })
      }).catch(() => {});
      const L = lsGet('vvo', []);
      L.push({
        code,
        phone: o.phone,
        plan: o.plan,
        at: Date.now(),
        events: [{ stage: 'placed' }, { stage: 'payment_confirmed' }]
      });
      lsSet('vvo', L);
      cart = cart.filter(c => c.off);
      cart.forEach(c => {
        delete c.off
      });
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
  const _t0 = L.reduce((s, l) => s + l.p.price * l.qty, 0);
  if (_t0 < MIN_ORDER) {
    el.innerHTML = '<div class="empty"><h2>Minimum order is ' + naira(MIN_ORDER) + '</h2><p class="lead">Your order is ' + naira(_t0) + '. Add ' + naira(MIN_ORDER - _t0) + ' more to check out.</p><a class="btn" href="/shop">Add more items</a> <a class="btn ghost" href="/cart">Back to cart</a></div>';
    return
  }
  const q = plan0(L), m0 = sess.user.user_metadata || {}, nm = (m0.full_name || '').split(' ');
  let step = 1, mode = q.mode, M = q.m;
  el.innerHTML = `<ol class="stp"><li id="s1" class="on"><i>1</i>Shipping</li><li id="s2"><i>2</i>Payment</li><li id="s3"><i>3</i>Review</li></ol><div class="ck-g"><form id="cf">
 <div id="p1"><h2>Shipping address</h2><p class="note">We deliver only within Akwa Ibom State.</p><div class="g2"><input name="fn" placeholder="First name" value="${esc(nm[0]||'')}" required><input name="ln" placeholder="Last name" value="${esc(nm.slice(1).join(' '))}" required></div><div class="g2"><input name="phone" type="tel" placeholder="Phone number" value="${esc(m0.phone||'')}" required><input name="email" type="email" placeholder="Email address" value="${esc(sess.user.email)}" required></div><input name="street" placeholder="Street address" required><div class="g2"><input name="state" value="Akwa Ibom" readonly aria-label="State" required><input name="city" placeholder="City / area" value="Uyo" required></div><div class="dlv"><label>Delivery area<select name="area" id="dla" required><option value="">Choose your area</option>${DLV.areas.map((a,i)=>`<option value="${i}">${esc(a.n)}</option>`).join('')}<option value="x">Other (I will enter the distance)</option></select></label><label id="dlkmw" hidden>Distance from our shop in km<input id="dlkm" type="number" min="0.5" max="200" step="0.5" placeholder="e.g. 8"></label><button type="button" class="btn ghost" id="dlgeo">Use my location to work out the distance</button><p class="note" id="dlnote">Orders of ${naira(DLV.free_min)} and above are delivered free in Uyo. Below that, delivery is charged by distance.</p></div><textarea name="notes" placeholder="Order notes (optional)" rows="3"></textarea><button type="button" class="btn" id="n1">Continue to payment</button></div>
 <div id="p2" hidden><h2>Choose your payment option</h2><label class="opt"><input type="radio" name="plan" value="full" ${mode=='full'?'checked':''}><span><b>Pay in full</b><br>${naira(q.total)} for ${q.n} item${q.n>1?'s':''}, fixed price, locked when you pay.</span></label><label class="opt ${q.okI?'':'dis'}"><input type="radio" name="plan" value="inst" ${mode=='inst'?'checked':''} ${q.okI?'':'disabled'}><span><b>Pay in instalments</b><br>${q.okI?'Pay monthly or weekly. You pay your first instalment today.':q.why}</span></label><label id="mrow" hidden>Number of months <select id="mo">${q.ms.map(m=>`<option ${m==M?'selected':''}>${m}</option>`)}</select></label><label id="frow" hidden>Payment schedule <select id="fq2"><option value="m">Monthly</option><option value="w">Weekly (pay what you can)</option></select></label><label id="wrow" hidden>Number of weeks <select id="wk">${q.ws.map(w=>`<option ${w==q.ws[q.ws.length-1]?'selected':''}>${w}</option>`)}</select></label><p class="note" id="wnote" hidden></p><div id="vpbox" hidden></div><div id="spbox" hidden></div><div class="row"><button type="button" class="btn ghost" id="b2">Back</button><button type="button" class="btn" id="n2">Review order</button></div></div>
 <div id="p3" hidden><h2>Review and pay</h2><div id="rv"></div><div id="ag" class="ag" hidden></div><label class="chk"><input type="checkbox" id="tc" required> I agree to the <a href="/terms" target="_blank">Terms and Conditions</a> and Privacy Policy</label><div class="row"><button type="button" class="btn ghost" id="b3">Back</button><button class="btn" id="go">Pay</button></div></div></form>
 <aside class="sum"><h2>Order summary</h2>${L.map(l=>`<div class="it"><img src="${l.p.img}" alt=""><span>${esc(l.p.name)}${optTxt(l)?`<br><small class="vo">${esc(optTxt(l))}</small>`:''}<br><small>Qty ${l.qty}</small>${l.p.inst?`<br><label class="insl"><input type="checkbox" class="insck" data-id="${esc(l.id)}" ${insOn(l.id)?'checked':''}> Add installation (+${naira(l.p.inst*l.qty)})</label>`:''}</span></div>`).join('')}<div id="sm"></div><a class="lk" href="/cart">Edit cart</a></aside></div>`;
  const f = $('#cf'), go = n => {
    step = n;
    [1, 2, 3].forEach(i => {
      $('#p' + i).hidden = i != n;
      $('#s' + i).className = i < n ? 'done' : i == n ? 'on' : ''
    });
    scrollTo(0, 0)
  }, cur = () => f.plan.value, mm = () => +$('#mo').value;
  const DS = { km: null, uyo: true, area: '' }, dlvNow = sc => dlvCalc(q.total, DS.km, DS.uyo, !!sc && sc.kind != 'voucher'), dlvPost = (c, i) => {
    const sl = $$('#sm .sl'), last = sl[sl.length - 1];
    if (!last) return;
    let h = `<div class="sl"><span>Delivery</span><b>${esc(c.dlw)}</b></div>`;
    c.il.forEach(x => h += `<div class="sl"><span>Installation: ${esc(x.name)}</span><b>${naira(x.fee)}</b></div>`);
    last.insertAdjacentHTML('beforebegin', h);
    if (i) last.querySelector('b').textContent = naira((+last.querySelector('b').textContent.replace(/[^0-9.]/g, '') || 0) + c.dl + c.ins)
  };
  const VP_MIN = 500, VP = { bal: 0, disc: false }, SPo = () => {
    const c = window.SPC;
    return c && q.total >= c.min_order ? c : null
  }, spOn = () => {
    const c = SPo(), x = $('#sp');
    return c && x && x.checked && (c.kind != 'voucher' || cur() == 'full') ? c : null
  }, calc = () => {
    const full = cur() == 'full', sc = spOn();
    let b = q.total, rd = 0, pp = 0, pd = 0, sv = 0;
    if (sc && sc.kind == 'voucher') sv = Math.min(sc.amount, b * 0.5);
    if (full && !sc) {
      /* ₦5,000 discount reward removed */
      if ($('#vp') && $('#vp').checked && VP.bal >= VP_MIN) {
        pp = Math.min(VP.bal, Math.floor((b - rd) * 0.2 / 1.5));
        pd = pp * 1.5
      }
    }
    const dq = dlvNow(sc), il = insLines(L), ins = il.reduce((t, x) => t + x.fee, 0), dl = dq.fee || 0;
    return { rd, pp, pd, sv, sc, dl, dlw: dq.why, il, ins, pay: b - rd - pd - sv + dl + ins }
  };
  const spRender = () => {
    const b = $('#spbox'), c = window.SPC;
    if (!c) {
      b.hidden = true;
      return
    }
    const ok = SPo(), v = c.kind == 'voucher', keep = $('#sp') && $('#sp').checked;
    b.hidden = false;
    b.innerHTML = `<label class="chk"><input type="checkbox" id="sp" ${ok?'':'disabled'} ${keep&&ok?'checked':''}> Use my Spin reward: <b>${esc(c.name)}</b> <small>${ok?(v&&cur()!='full'?'(vouchers work on pay-in-full orders)':(cur()=='inst'?'(gift is delivered with your item after 100% payment)':'(replaces Value Points and other rewards on this order)')):'(your whole cart must total '+naira(c.min_order)+' or more'+(cur()=='inst'?'. Installments start at ₦ 20,000, so add more items to reach it':'')+')'}</small></label>`;
    $('#sp').onchange = sum
  };
  const sum = () => {
    spRender();
    const so = !!spOn();
    [$('#vp'), $('#vd')].forEach(x => {
      if (x) {
        if (so) x.checked = false;
        x.disabled = so
      }
    });
    const i = cur() == 'inst', fwk = i && $('#fq2').value == 'w', w = +$('#wk').value, m = mm(), c = calc(), gl = c.sc && c.sc.kind != 'voucher' ? `<div class="sl"><span>Free gift</span><b>${esc(c.sc.name)}</b></div>` : '';
    $('#mrow').hidden = !i || fwk;
    $('#frow').hidden = !i || !q.ws.length;
    $('#wrow').hidden = !fwk;
    $('#wnote').hidden = !fwk;
    if (fwk) $('#wnote').textContent = 'Pay at least ' + naira(wkMin(q.total, w)) + ' each week. In a week you have more, pay more, or clear the whole balance at once. Your item is released after 100% payment.';
    $('#vpbox').hidden = i || !VP.disc;
    const smSet = h => {
      $('#sm').innerHTML = h;
      dlvPost(c, i)
    };
    smSet(i && fwk ? `<div class="sl"><span>Weekly minimum</span><b>${naira(wkMin(q.total,w))}</b></div><div class="sl"><span>Weeks</span><b>${w}</b></div><div class="sl"><span>Total payable</span><b>${naira(wkTotal(q.total,w))}</b></div>${gl}<div class="sl"><span>Pay today</span><b class="o">${naira(wkMin(q.total,w))}</b></div>` : i ? `<div class="sl"><span>Monthly payment</span><b>${naira(mo(q.total,m))}</b></div><div class="sl"><span>Months</span><b>${m}</b></div>${gl}<div class="sl"><span>Pay today</span><b class="o">${naira(mo(q.total,m))}</b></div>` : `<div class="sl"><span>Subtotal</span><b>${naira(q.total)}</b></div>${c.rd?`<div class="sl"><span>Discount reward</span><b>-${naira(c.rd)}</b></div>`:''}${c.pp?`<div class="sl"><span>Value Points (${c.pp} pts)</span><b>-${naira(c.pd)}</b></div>`:''}${c.sv?`<div class="sl"><span>Spin voucher</span><b>-${naira(c.sv)}</b></div>`:''}${gl}<div class="sl"><span>Pay today</span><b class="o">${naira(c.pay)}</b></div>`)
  };
  $$('input[name=plan]').forEach(r => r.onchange = sum);
  $('#mo').onchange = sum;
  $('#fq2').onchange = sum;
  $('#wk').onchange = sum;
  $$('.insck').forEach(x => x.onchange = () => {
    vvInsSet(x.dataset.id, x.checked);
    sum()
  });
  const dla = $('#dla'), dlkm = $('#dlkm'), dset = () => {
    const v = dla.value, x = v == 'x';
    $('#dlkmw').hidden = !x;
    dlkm.required = x;
    if (v === '') { DS.km = null; DS.area = '' }
    else if (x) { DS.km = +dlkm.value || null; DS.uyo = DS.km != null && DS.km <= DLV.uyo_km; DS.area = 'Other, ' + (dlkm.value || '?') + ' km' }
    else { const a = DLV.areas[+v]; DS.km = a.km; DS.uyo = !!a.uyo; DS.area = a.n }
  };
  dla.onchange = dlkm.oninput = () => {
    dset();
    sum()
  };
  $('#dlgeo').onclick = () => {
    const nt = $('#dlnote');
    if (!navigator.geolocation) { nt.textContent = 'Your phone cannot share its location. Pick your area instead.'; return }
    nt.textContent = 'Finding your location…';
    navigator.geolocation.getCurrentPosition(pos => {
      const r = Math.PI / 180, a = pos.coords.latitude * r, b = DLV.shop[0] * r, dl = (DLV.shop[1] - pos.coords.longitude) * r,
        h = Math.sin((b - a) / 2) ** 2 + Math.cos(a) * Math.cos(b) * Math.sin(dl / 2) ** 2,
        km = Math.max(0.5, Math.round(2 * 6371 * Math.asin(Math.sqrt(h)) * DLV.road * 2) / 2);
      dla.value = 'x';
      dlkm.value = km;
      dset();
      nt.textContent = 'About ' + km + ' km by road from our shop. You can change the distance if it looks wrong.';
      sum()
    }, () => { nt.textContent = 'Could not get your location. Pick your area instead.' }, { enableHighAccuracy: false, timeout: 10000 })
  };
  window.spSum = sum;
  sum();
  (async () => {
    try {
      const[b, d] = await Promise.all([rest('rpc/my_points', { method: 'POST', body: '{}' }), Promise.resolve([])]);
      VP.bal = Math.min(500, Math.max(0, +b || 0));
      VP.disc = (d || []).length > 0;
      $('#vpbox').innerHTML = '' + (VP.disc ? `<label class="chk"><input type="checkbox" id="vd"> Apply my ₦ 5,000 discount reward</label>` : '');
      $$('#vpbox input').forEach(x => x.onchange = sum);
      sum()
    } catch (e) {}
  })();
  const ok = id => [...$(id).querySelectorAll('input,textarea,select')].every(x => x.reportValidity());
  $('#n1').onclick = () => ok('#p1') && go(2);
  $('#b2').onclick = () => go(1);
  $('#b3').onclick = () => go(2);
  const order = () => {
    const i = cur() == 'inst', m = mm(), fw = i && $('#fq2').value == 'w', w = +$('#wk').value, fd = new FormData(f), addr = fd.get('street') + ', ' + fd.get('city') + ', ' + 'Akwa Ibom' + (fd.get('notes') ? ' | Note: ' + fd.get('notes') : '');
    const o = {
      name: fd.get('fn') + ' ' + fd.get('ln'),
      phone: fd.get('phone'),
      email: fd.get('email'),
      addr,
      plan: cur(),
      months: i && !fw ? m : 0,
      freq: fw ? 'weekly' : 'monthly',
      weeks: fw ? w : 0,
      items: L.map(l => ({ id: l.id, qty: l.qty, name: l.p.name, size: l.size || '', color: l.color || '' })),
      total: fw ? wkTotal(q.total, w) : i ? q.total * (1 + RATE[m]) : q.total,
      monthly: i && !fw ? mo(q.total, m) : 0,
      wmin: fw ? wkMin(q.total, w) : 0
    };
    const c = calc();
    o.now = (fw ? o.wmin : i ? o.monthly : c.pay) + (i ? c.dl + c.ins : 0);
    o.dl = c.dl;
    o.ins = c.ins;
    o.il = c.il;
    o.km = DS.km;
    o.uyo = DS.uyo;
    o.dfree = !!(c.sc && c.sc.kind != 'voucher');
    o.area = DS.area;
    o.addr += c.dl ? ' | Delivery fee: ' + naira(c.dl) + ' (' + DS.area + ', ' + DS.km + ' km)' : ' | Delivery: free (' + (DS.area || 'Uyo') + ')';
    c.il.forEach(x => o.addr += ' | Installation: ' + x.name + ' x' + x.qty + ' ' + naira(x.fee))
    const vo = o.items.filter(x => x.size || x.color);
    if (vo.length) o.addr += ' | Options: ' + vo.map(x => x.name + ' (' + optTxt(x) + ') x' + x.qty).join('; ');
    o.points = i ? 0 : c.pp;
    o.usedisc = i ? false : c.rd > 0;
    o.spin = c.sc ? c.sc.id : null;
    o.spname = c.sc ? c.sc.name : '';
    o.spv = c.sv;
    if (c.sc) o.addr += ' | Spin reward: ' + c.sc.name + (c.sv ? ' (-' + naira(c.sv) + ')' : '') + ' [claim #' + c.sc.id + ']';
    return o
  };
  $('#n2').onclick = () => {
    const o = order(), i = cur() == 'inst';
    $('#rv').innerHTML = `<div class="sl"><span>Ship to</span><b>${esc(o.name)}, ${esc(o.addr.split(' | ')[0])}</b></div><div class="sl"><span>Phone</span><b>${esc(o.phone)}</b></div><div class="sl"><span>Payment</span><b>${i?(o.freq=='weekly'?'Instalments, '+o.weeks+' weeks (pay what you can, minimum '+naira(o.wmin)+' a week)':'Instalments, '+o.months+' months'):'Pay in full'}</b></div>${o.points?`<div class="sl"><span>Value Points used</span><b>${o.points} pts</b></div>`:''}${o.usedisc?`<div class="sl"><span>Discount reward</span><b>₦ 5,000 off</b></div>`:''}${o.spin?`<div class="sl"><span>Spin reward</span><b>${esc(o.spname)}${o.spv?' (-'+naira(o.spv)+')':''}</b></div>`:''}<div class="sl"><span>Delivery</span><b>${o.dl?naira(o.dl)+' ('+esc(o.area)+')':'Free'}</b></div>${(o.il||[]).map(x=>`<div class="sl"><span>Installation: ${esc(x.name)}</span><b>${naira(x.fee)}</b></div>`).join('')}<div class="sl"><span>Pay today</span><b class="o">${naira(o.now)}</b></div>`;
    $('#ag').hidden = !i;
    if (i) $('#ag').innerHTML = `<h3>Your instalment agreement</h3><ul>${o.freq=='weekly'?`<li>Total payable: <b>${naira(o.total)}</b> over ${o.weeks} weeks</li><li>Weekly minimum: <b>${naira(o.wmin)}</b>. You may pay more in any week, or clear the whole balance at once.</li><li>Pay today (first week): <b>${naira(o.wmin)}</b></li><li>Late fee: ${naira(LATE_FEE_W)} for each week the minimum is missed (after 2 days). See Terms 5.</li>`:`<li>Total payable: <b>${naira(o.total)}</b> over ${o.months} months</li><li>Monthly payment: <b>${naira(o.monthly)}</b></li><li>Pay today (first instalment): <b>${naira(o.monthly)}</b></li><li>Late payment fee: ${naira(LATE_FEE)}. Two missed months in a row is a default (see Terms 5).</li>`}<li>Your item is released after 100% payment.</li></ul><input id="sg" placeholder="Type your full name to sign" required>`;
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
  el.innerHTML = `<nav class="crumb"><a href="/">Home</a> / <a href="/shop">Shop</a> / ${esc(d.name)}</nav><div class="pd">${vvGalHtml(im.length?im:[p.img],d.name)}<div class="info"><button class="heart big" data-id="${q}" onclick="vvHeart(this.dataset.id)"><i>♡</i> <span>Save to wishlist</span></button><small>${esc(d.brand||'')}</small>${vvNew(d)?'<span class="nb nb-l">New arrival</span>':''}<h1>${esc(d.name)}</h1><p>${esc(d.short_description||'')}</p><div id="buy" data-pid="${q}"></div>${p.inst?instBox(id,p):''}${vvOptHtml(d,q)}<div class="qty"><button type="button" onclick="vvQ(-1)">−</button><b id="q1">1</b><button type="button" onclick="vvQ(1)">+</button></div><div class="row"><button class="btn" onclick="vvBuyNow('${q}')">Buy now</button><button class="btn ghost" onclick="vvAddId('${q}')">Add to Cart</button></div><ul class="trust"><li>Track your order</li><li>Pay in full or instalments</li><li>Delivery across Akwa Ibom</li></ul></div></div><div class="pd2"><div>${d.description?`<h2>About this product</h2><p>${esc(d.description)}</p>`:''}${ft.length?`<h2>Key features</h2><ul class="ft-l">${ft.map(f=>`<li>${esc(f)}</li>`).join('')}</ul>`:''}</div><div>${sp.length?`<h2>Specifications</h2><table class="spec">${sp.map(([k,v])=>`<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>`:''}</div></div>`;
  vvBuy();
  wdraw();
  gmSwipe()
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
    el.innerHTML = `<div class="empty"><span class="chip ${s=='approved'?'ok':s=='rejected'?'rd':'am'}">${s=='approved'?'Approved':s=='rejected'?'Not approved':'Pending review'}</span><h2>${s=='approved'?'Welcome, '+esc(app.business_name):s=='rejected'?'Your application was not approved':'Application received'}</h2><p class="lead">${s=='approved'?'Your Vendor ID is <b>'+esc(app.vendor_code)+'</b>. You can now upload your products. Management reviews each product before it goes live.':s=='rejected'?esc(app.review_note||'Please contact us for details.')+' You can correct the form and submit again.':'Management is reviewing your form and documents. We will contact you on the phone number or email you gave.'}</p>${s=='approved'?'<a class="btn" href="/supplier">Go to the supplier portal</a>':s=='rejected'?'<button class="btn" id="re">Edit and resubmit</button>':''}</div>`;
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
      panel();
      if (window.vendorDone) window.vendorDone()
    } catch (x) {
      m(x.message.replace(/^.*"message":"([^"]+)".*$/, '$1'))
    }
    b.disabled = false
  }
}
// ---- theme, install app, announcements and adverts
function vvTheme() {
  const t = 'light';
  document.documentElement.dataset.theme = t;
  try {
    localStorage.setItem('vvt', t)
  } catch (e) {}
  const m = document.querySelector('meta[name=theme-color]');
  if (m) m.content = t == 'light' ? '#f2f6f0' : '#07100b'
}

let dip = null;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  dip = e;
  const i = $('#inst');
  if (i && !standalone()) i.hidden = false
});

addEventListener('appinstalled', () => {
  const i = $('#inst');
  if (i) i.hidden = true
});

async function vvInstall() {
  if (dip) {
    dip.prompt();
    try {
      await dip.userChoice
    } catch (e) {}
    dip = null;
    $('#inst').hidden = true
  } else toast('On iPhone: tap the Share button, then "Add to Home Screen".', 6000)
}

function instShow() {
  const i = $('#inst');
  if (i && !standalone() && /iphone|ipad|ipod/i.test(navigator.userAgent)) i.hidden = false
}

if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));

async function cms() {
  const a = $('#ann');
  if (!a || !SUPA_URL) return;
  const an = {
    headers: { Authorization: 'Bearer ' + SUPA_KEY }
  };
  try {
    const L = await rest('announcements?select=*&order=created_at.desc&limit=5', an);
    if (L.length) {
      a.hidden = false;
      {
        const it = L.map(x => `<span class="annc ${x.kind}"><b>${esc(x.title)}</b><span>${esc(x.body)}</span></span>`).join('');
        a.innerHTML = `<div class="mq" role="marquee" aria-label="Announcements"><div class="mq-t">${it}${it}</div></div>`;
      }
      const seen = lsGet('vvann', []), n = L.find(x => x.popup && !seen.includes(x.id));
      if (n) {
        const d = document.createElement('div');
        d.className = 'demo-pay';
        d.innerHTML = `<div class="annp ${n.kind}">${n.image_path?`<img class="annp-i" src="${SUPA_DIRECT}/storage/v1/object/public/site-media/${esc(n.image_path)}" alt="">`:''}<h3>${esc(n.title)}</h3><p>${esc(n.body)}</p><button class="btn" id="ao">OK, got it</button></div>`;
        document.body.appendChild(d);
        $('#ao').onclick = () => {
          lsSet('vvann', [...seen, n.id]);
          d.remove()
        }
      }
    }
  } catch (e) {}
  try {
    const L = await rest('adverts?select=*&order=sort.asc,created_at.desc&limit=6', an);
    if (L.length) {
      const b = $('#ads');
      b.hidden = false;
      b.innerHTML = `<div class="adg">${L.map(x=>{const h=`${x.image_path?`<img src="${SUPA_DIRECT}/storage/v1/object/public/site-media/${esc(x.image_path)}" alt="${esc(x.title)}" loading="lazy">`:''}<div><b>${esc(x.title)}</b>${x.body?`<p>${esc(x.body)}</p>`:''}</div>`;return x.link_url?`<a class="adc" href="${esc(x.link_url)}">${h}</a>`:`<div class="adc">${h}</div>`}).join('')}</div>`;
      advPop(L)
    }
  } catch (e) {}
}
// ---- search, misc
function vvSearch(e) {
  e.preventDefault();
  const q = $('#q').value.trim().toLowerCase();
  if (!q) return false;
  const hits = Object.keys(VV_PRODUCTS).filter(i => (P(i).name + ' ' + (P(i).brand || '')).toLowerCase().includes(q)).slice(0, 12).map(i => [P(i).name, purl(i)]);
  let b = $('.res');
  if (!b) {
    b = document.createElement('div');
    b.className = 'res';
    $('.search').appendChild(b)
  }
  b.innerHTML = hits.length ? hits.map(r => `<a href="${r[1]}">${esc(r[0])}</a>`).join('') : `<a href="/shop?q=${encodeURIComponent(q)}">No match here. Try the shop filters.</a>`;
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
  const a = $$('.th3 img');
  a.forEach(x => x.classList.toggle('on', x == t));
  const c = $('#gct');
  if (c) c.textContent = (a.indexOf(t) + 1) + ' / ' + a.length;
  try {
    t.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  } catch (e) {}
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
  const k = 'vvr' + sess.user.id;
  let v = null;
  try { v = sessionStorage.getItem(k) } catch (e) {}
  if (v === null) {
    try {
      const r = await rest('admins?select=role&user_id=eq.' + sess.user.id);
      v = r[0] ? r[0].role : ''
      try { sessionStorage.setItem(k, v) } catch (e2) {}
    } catch (e) {
      v = '' // a failed lookup is not remembered, so the Staff area link can appear on the next load
    }
  }
  const l = $('#admlink');
  if (l && v) {
    l.href = v == 'supplier' ? '/supplier' : '/admin';
    l.textContent = v == 'supplier' ? 'Supplier portal' : 'Admin console';
    l.hidden = false
  }
}

function dbGrids() {
  const d = Object.keys(VV_PRODUCTS).filter(i => P(i).db && !P(i).st).sort((a, b) => vvPin(a) - vvPin(b)), n = $('#newp');
  if (n && d.length) {
    n.hidden = false;
    n.querySelector('.pgrid').innerHTML = d.slice(0, 8).map(pcard).join('')
  }
  const c = $('#dbc');
  if (c) {
    const l = Object.keys(VV_PRODUCTS).filter(i => P(i).cat === c.dataset.cat).sort((a, b) => vvPin(a) - vvPin(b));
    c.hidden = false;
    const g = c.querySelector('.pgrid');
    if (l.length) {
      g.innerHTML = l.map(pcard).join('');
      if (!c.querySelector('.flk')) c.querySelector('h2').insertAdjacentHTML('afterend', '<p><a class="btn ghost flk" href="/shop?cat=' + encodeURIComponent(c.dataset.cat) + '">Filter and sort these products</a></p>')
    } else g.outerHTML = '<p class="lead">New products are being added to this category. <a href="/shop">Browse everything available now</a>.</p>'
  }
}

async function init() {
  window._dbp = loadDb().then(() => {
    window._dbDone = 1
  });
  await Promise.race([window._dbp, new Promise(r => setTimeout(r, 2500))]);
  const late = !window._dbDone;
  if (!late) {
    cart = cart.filter(c => c.ask || P(c.id));
    wl = wl.filter(P)
  }
  $$('.pr[data-pid]').forEach(s => {
    const p = P(s.dataset.pid);
    if (p) s.firstChild.nodeValue = naira(p.price)
  });
  dbGrids();
  draw();
  wdraw();
  instShow();
  heroTop();
  cms();
  vvBuy();
  prodPage();
  galStatic();
  trkInit();
  authInit();
  shopInit();
  cartPage();
  wlPage();
  if (late) window._dbp.then(() => {
    cart = cart.filter(c => c.ask || P(c.id));
    wl = wl.filter(P);
    $$('.pr[data-pid]').forEach(s => {
      const p = P(s.dataset.pid);
      if (p && s.firstChild) s.firstChild.nodeValue = naira(p.price)
    });
    save();
    vvBuy();
    wlPage()
  })
}(async () => {
  await init();
  await ensureSess();
  acctBtn();
  vvPts();
  spLoad();
  chkAdmin();
  if ($('#ck')) await Promise.race([window._dbp, new Promise(r => setTimeout(r, 8000))]);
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
