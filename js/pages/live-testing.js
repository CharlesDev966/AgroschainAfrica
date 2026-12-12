/* Used by: live-testing.html
   Extracted from an inline <script> block. */

const VV_PRODUCTS = {
  "qasa-rechargeable-fan-16": {
    "name": "QASA Rechargeable Fan 16\"",
    "price": 85000,
    "cat": "Electronics",
    "img": "/img/qasa-2.jpg"
  },
  "ox-rechargeable-standing-fan-18": {
    "name": "Ox Rechargeable Standing Fan 18\"",
    "price": 65000,
    "cat": "Electronics",
    "img": "/img/ox-1.jpg"
  },
  "rechargeable-table-fan-12": {
    "name": "Rechargeable Table Fan 12\"",
    "price": 28000,
    "cat": "Electronics",
    "img": "/img/table-1.jpg"
  },
  "wall-fan-18": {
    "name": "Wall Fan 18\"",
    "price": 32000,
    "cat": "Electronics",
    "img": "/img/wall-2.jpg"
  },
  "binatone-ceiling-fan-56": {
    "name": "Binatone Ceiling Fan 56\"",
    "price": 45000,
    "cat": "Electronics",
    "img": "/img/ceiling-1.jpg"
  }
};
// ===== ValueVille MALL settings =====
const VV_DEMO = true; // true = sample prices + simulated Paystack. Set false when live.
const PAYSTACK_KEY = ''; // paste your Paystack PUBLIC key (pk_live_...) here
const SUPA_URL = 'https://asgboqvwrbeaeylexryt.supabase.co', SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFzZ2JvcXZ3cmJlYWV5bGV4cnl0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIyNDA3ODMsImV4cCI6MjEwNzgxNjc4M30.q4q--vjLHw4_8ykhpGrdJ6xLevT3Hg5VYxtOTTDMKd8'; // Supabase project URL + anon key
const RATE = { 3: .06, 6: .12, 12: .24, 18: .34, 24: .45 }; // PLACEHOLDER instalment markups per tenure. Replace with your real rates.
const MIN_INST = 10000, MIN_INST_CART = 15000, MAX_INST_ITEMS = 5, LATE_FEE = 1000;
// =====================================
const $ = s => document.querySelector(s), naira = n => '₦' + Math.round(n).toLocaleString('en-NG');
const maxM = c => 12, mo = (p, m) => p * (1 + RATE[m]) / m;
let cart = [];
try {
  cart = JSON.parse(localStorage.getItem('vvc') || '[]')
} catch (e) {}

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

function save() {
  lsSet('vvc', cart);
  draw()
}

function toast(m) {
  const t = $('#toast');
  t.textContent = m;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2600)
}

function draw() {
  $('#cc').textContent = cart.length;
  $('#items').innerHTML = cart.length ? cart.map((c, i) => `<div class="it">${c.img?`<img src="${c.img}" alt="">`:''}<span>${c.name}<br><small>${c.ask?'Price request':naira(c.price)}</small></span><button onclick="vvDel(${i})" aria-label="Remove">×</button></div>`).join('') : '<p class="emp">Your cart is empty.</p>'
}

function vvCart(o) {
  const d = $('#drawer');
  d.classList.toggle('open', o);
  d.setAttribute('aria-hidden', !o)
}

function vvAddId(id) {
  const p = VV_PRODUCTS[id];
  if (cart.some(c => c.id === id)) return toast('Already in your cart');
  cart.push({
    id,
    name: p.name,
    img: p.img,
    price: p.price,
    cat: p.cat
  });
  save();
  toast('Added to cart')
}

function vvBuyNow(id) {
  const b = $('#buy');
  lsSet('vvp', {
    mode: b.dataset.mode || 'full',
    months: +(b.dataset.months || 12)
  });
  if (!cart.some(c => c.id === id)) {
    const p = VV_PRODUCTS[id];
    cart.push({
      id,
      name: p.name,
      img: p.img,
      price: p.price,
      cat: p.cat
    })
  }
  save();
  location.href = '/checkout'
}

function vvAsk(n) {
  cart.push({ id: n, name: n, ask: 1 });
  save();
  vvCart(true)
}

function vvDel(i) {
  cart.splice(i, 1);
  save();
  ckInit()
}
// ---- product page buy panel
function vvBuy() {
  const el = $('#buy');
  if (!el) return;
  const p = VV_PRODUCTS[el.dataset.pid], ok = p.price >= MIN_INST, ms = [3, 6, 12, 18, 24].filter(m => m <= maxM(p.cat));
  el.dataset.mode = 'full';
  el.dataset.months = ms[ms.length - 1];
  el.innerHTML = `<div class="tabs"><button class="on" data-m="full">Pay in full</button><button data-m="inst" ${ok?'':'disabled'}>Pay in instalments</button></div><div class="amt" id="amt"></div><label id="mrow" hidden>How many months? <select id="mo">${ms.map(m=>`<option ${m==ms[ms.length-1]?'selected':''}>${m}</option>`)}</select></label><p class="note" id="bn"></p>`;
  const up = () => {
    const inst = el.dataset.mode == 'inst', m = +$('#mo').value;
    el.dataset.months = m;
    $('#mrow').hidden = !inst;
    $('#amt').innerHTML = inst ? `${naira(mo(p.price,m))}<small> per month for ${m} months</small>` : `${naira(p.price)}<small> fixed price</small>`;
    $('#bn').textContent = inst ? 'Your full instalment agreement is shown to you before your first payment. Instalments apply once your cart totals ' + naira(MIN_INST_CART) + ' or more.' : (ok ? 'Price is locked when you pay in full.' : 'Instalments start from a ₦10,000 order. This item is full payment only.') + (VV_DEMO ? ' (Demo price)' : '')
  };
  el.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
    el.dataset.mode = b.dataset.m;
    el.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x == b));
    up()
  });
  $('#mo').onchange = up;
  up()
}
// ---- checkout
function ckInit() {
  const el = $('#ck');
  if (!el) return;
  const items = cart.filter(c => !c.ask && c.price);
  if (!items.length) {
    el.innerHTML = '<p class="lead">Your cart has no payable items yet. <a href="/">Continue shopping</a>.</p>';
    return
  }
  const total = items.reduce((s, c) => s + c.price, 0), okI = items.some(c => c.price >= MIN_INST) && total >= MIN_INST_CART && items.length <= MAX_INST_ITEMS, mx = total >= 1000000 ? 12 : total >= 150000 ? 6 : 3, ms = [3, 6, 12, 18, 24].filter(m => m <= mx), pl = lsGet('vvp', {});
  el.innerHTML = `<div class="ck-g"><form id="cf"><h2>Your details</h2><input name="name" placeholder="Full name" required><input name="phone" type="tel" placeholder="Phone number" required><input name="email" type="email" placeholder="Email address" required><input name="addr" placeholder="Delivery address (area, city)" required>
 <h2>How would you like to pay?</h2><label class="opt"><input type="radio" name="plan" value="full" checked><span><b>Pay in full</b><br>Fixed price, locked when you pay.</span></label>
 <label class="opt ${okI?'':'dis'}"><input type="radio" name="plan" value="inst" ${okI?'':'disabled'}><span><b>Pay in instalments</b><br>${okI?'Choose your months and pay monthly.':total<MIN_INST?'Instalments need an item of ₦10,000+ and a cart of ₦15,000+.':'Instalments allow up to 2 items per order.'}</span></label>
 <label id="mrow" hidden>Number of months <select id="mo" name="months">${ms.map(m=>`<option ${m==(pl.months||12)?'selected':''}>${m}</option>`)}</select></label>
 <div id="ag" class="ag" hidden></div><button class="btn" id="go">Continue</button><p class="note">Payment is made online through Paystack. By paying you agree to our <a href="/terms" target="_blank">Terms and Conditions</a>.</p></form>
 <aside class="sum"><h2>Order summary</h2>${items.map(c=>`<div class="it"><img src="${c.img}" alt=""><span>${c.name}</span></div>`).join('')}<div id="sm"></div></aside></div>`;
  const f = $('#cf'), sel = () => f.plan.value, m = () => +$('#mo').value, agree = () => {
    $('#ag').hidden = true
  };
  if (sess) {
    const m = sess.user.user_metadata || {};
    f.name.value = m.full_name || '';
    f.phone.value = m.phone || '';
    f.email.value = sess.user.email || ''
  }
  const up = () => {
    const i = sel() == 'inst';
    $('#mrow').hidden = !i;
    agree();
    $('#sm').innerHTML = i ? `<p class="big">${naira(mo(total,m()))}<small> per month for ${m()} months</small></p><p class="note">You pay your first instalment today.</p>` : `<p class="big">${naira(total)}</p><p class="note">Fixed price. Pay once, price locked.</p>`;
    $('#go').textContent = i ? 'Review agreement' : 'Pay ' + naira(total) + ' with Paystack'
  };
  f.querySelectorAll('input[name=plan]').forEach(r => r.onchange = up);
  $('#mo').onchange = up;
  if (pl.mode == 'inst' && okI) f.plan.value = 'inst';
  up();
  f.onsubmit = e => {
    e.preventDefault();
    const i = sel() == 'inst', fd = new FormData(f), o = {
      name: fd.get('name'),
      phone: fd.get('phone'),
      email: fd.get('email'),
      addr: fd.get('addr'),
      plan: sel(),
      months: i ? m() : 0,
      items: items.map(c => ({ id: c.id, name: c.name, price: c.price })),
      total: i ? total * (1 + RATE[m()]) : total,
      monthly: i ? mo(total, m()) : 0
    };
    o.now = i ? o.monthly : total;
    if (i && !sess) {
      toast('Please log in or sign up to pay in instalments');
      setTimeout(() => location.href = '/signup?next=/checkout', 900);
      return
    }
    if (i && $('#ag').hidden) {
      $('#ag').hidden = false;
      $('#ag').innerHTML = `<h3>Your instalment agreement</h3><ul><li>Total payable: <b>${naira(o.total)}</b> over ${m()} months</li><li>Monthly payment: <b>${naira(o.monthly)}</b></li><li>Pay today (first instalment): <b>${naira(o.monthly)}</b></li><li>Late payment fee: ${naira(LATE_FEE)}. Two missed months in a row is a default (see Terms 5).</li><li>Your item is released after 100% payment.</li></ul><input id="sg" placeholder="Type your full name to sign" required><label class="chk"><input type="checkbox" id="ac" required> I have read and accept the instalment agreement and Terms</label>`;
      $('#go').textContent = 'Sign and pay ' + naira(o.monthly);
      return
    }
    if (i && ($('#sg').value.trim().length < 3 || !$('#ac').checked)) return toast('Please sign and accept to continue');
    o.signed = i ? $('#sg').value.trim() : '';
    vvPay(o)
  }
}

async function vvPay(o) {
  const ref = 'VVREF' + Date.now();
  let code = 'VV' + Math.random().toString(36).slice(2, 8).toUpperCase();
  if (SUPA_URL) try {
    const r = await fetch(SUPA_URL + '/rest/v1/rpc/create_order', {
      method: 'POST',
      headers: {
        apikey: SUPA_KEY,
        Authorization: 'Bearer ' + (sess ? sess.at : SUPA_KEY),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        payload: {
          name: o.name,
          phone: o.phone,
          email: o.email,
          address: o.addr,
          plan: o.plan == 'inst' ? 'instalment' : 'full',
          months: o.months,
          items: o.items.map(i => ({ id: i.id, qty: 1 })),
          signed_name: o.signed,
          reference: ref
        }
      })
    });
    const j = await r.json();
    if (j && j.code) code = j.code
  } catch (e) {}
  const fin = () => {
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
    save();
    location.href = '/track?code=' + code + '&phone=' + encodeURIComponent(o.phone) + '&new=1'
  };
  if (PAYSTACK_KEY) {
    const s = document.createElement('script');
    s.src = 'https://js.paystack.co/v1/inline.js';
    s.onload = () => PaystackPop.setup({
      key: PAYSTACK_KEY,
      email: o.email,
      amount: Math.round(o.now * 100),
      currency: 'NGN',
      ref,
      callback: function () {
        fin()
      },
      onClose: function () {}
    }).openIframe();
    document.head.appendChild(s);
    return
  }
  const d = document.createElement('div');
  d.className = 'demo-pay';
  d.innerHTML = `<div><h3>Paystack test checkout</h3><p>Demo mode. Live Paystack keys are pending, so no real money moves.</p><p class="big">${naira(o.now)}</p><button class="btn" id="dp">Simulate successful payment</button><button class="btn ghost" id="dc">Cancel</button></div>`;
  document.body.appendChild(d);
  $('#dp').onclick = fin;
  $('#dc').onclick = () => d.remove()
}
// ---- tracking
const STG = [['placed', 'Order placed'], ['payment_confirmed', 'Payment confirmed'], ['live_testing', 'Live testing'], ['tested_packed', 'Tested and packed'], ['dispatched', 'Dispatched'], ['out_for_delivery', 'Out for delivery'], ['delivered', 'Delivered']];
const dg = s => String(s).replace(/\D/g, '').slice(-10);

function trkInit() {
  const f = $('#tf');
  if (!f) return;
  const q = new URLSearchParams(location.search);
  f.code.value = q.get('code') || '';
  f.phone.value = q.get('phone') || '';
  const show = ev => {
    const done = Math.max(...ev.map(e => STG.findIndex(s => s[0] == e.stage)));
    $('#tr').innerHTML = `<ol class="tl">${STG.map((s,i)=>`<li class="${i<=done?'done':i==done+1?'now':''}"><b>${s[1]}</b></li>`).join('')}</ol>${q.get('new')?'<p class="note">Order received. Keep your tracking code safe.</p>':''}`
  };
  f.onsubmit = async e => {
    e.preventDefault();
    const c = f.code.value.trim().toUpperCase(), p = dg(f.phone.value);
    let ev = null;
    const o = lsGet('vvo', []).find(x => x.code == c && dg(x.phone) == p);
    if (o) ev = o.events;
    if (!ev && SUPA_URL) try {
      const r = await fetch(SUPA_URL + '/rest/v1/rpc/track_order', {
        method: 'POST',
        headers: {
          apikey: SUPA_KEY,
          Authorization: 'Bearer ' + SUPA_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ p_code: c, p_phone: f.phone.value })
      });
      const j = await r.json();
      if (Array.isArray(j) && j.length) ev = j
    } catch (x) {}
    if (!ev) $('#tr').innerHTML = '<p class="lead">We could not find that order. Check your tracking code and phone number.</p>';
    else show(ev)
  };
  if (f.code.value && f.phone.value) f.requestSubmit()
}
// ---- accounts (Supabase Auth)
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let sess = lsGet('vvs', null);

async function ar(path, body) {
  const r = await fetch(SUPA_URL + '/auth/v1' + path, {
    method: 'POST',
    headers: { apikey: SUPA_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.msg || j.error_description || j.message || 'Something went wrong');
  return j
}

function acctBtn() {
  const a = $('#acct');
  if (a) {
    a.textContent = sess ? 'Account' : 'Login';
    a.href = sess ? '/account' : '/login'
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

const nextUrl = () => {
  const n = new URLSearchParams(location.search).get('next');
  return n && n[0] == '/' && n[1] != '/' ? n : '/account'
};

function authInit() {
  const f = $('#af');
  if (!f) return;
  const su = f.dataset.mode == 'signup', msg = t => $('#am').textContent = t;
  const q = location.search;
  f.querySelectorAll('.alt').forEach(a => a.href += q);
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

async function acctInit() {
  const el = $('#ac');
  if (!el) return;
  if (!sess) {
    location.href = '/login?next=/account';
    return
  }
  const u = sess.user, m = u.user_metadata || {};
  el.innerHTML = `<div class="ck-g"><div class="sum"><h2>${esc(m.full_name)||'Your account'}</h2><p class="note">${esc(u.email)}${m.phone?'<br>'+esc(m.phone):''}</p><button class="btn ghost" id="lo">Log out</button></div><div class="sum"><h2>Your orders</h2><div id="ol"><p class="note">Loading…</p></div></div></div>`;
  $('#lo').onclick = () => {
    setSess(null);
    location.href = '/'
  };
  try {
    const r = await fetch(SUPA_URL + '/rest/v1/orders?select=tracking_code,payment_plan,tenure_months,monthly_amount,created_at,phone&order=created_at.desc', {
      headers: { apikey: SUPA_KEY, Authorization: 'Bearer ' + sess.at }
    });
    const o = await r.json();
    $('#ol').innerHTML = Array.isArray(o) && o.length ? o.map(x => `<a class="it" href="/track?code=${esc(x.tracking_code)}&phone=${encodeURIComponent(x.phone)}"><span><b>${esc(x.tracking_code)}</b><br><small>${x.payment_plan=='full'?'Paid in full':naira(x.monthly_amount)+' per month for '+x.tenure_months+' months'} · ${new Date(x.created_at).toLocaleDateString('en-NG')}</small></span><small>Track</small></a>`).join('') : '<p class="note">No orders yet. <a href="/">Start shopping</a>.</p>'
  } catch (e) {
    $('#ol').innerHTML = '<p class="note">Could not load orders.</p>'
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

function vvZoom(i) {
  window.open(i.src, '_blank')
}

draw();
vvBuy();
trkInit();
authInit();
(async () => {
  await ensureSess();
  acctBtn();
  ckInit();
  acctInit()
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
