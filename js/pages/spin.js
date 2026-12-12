/* Used by: spin/index.html
   Extracted from an inline <script> block. */

const SUPA_DIRECT = 'https://asgboqvwrbeaeylexryt.supabase.co', SUPA_URL = 'https://asgboqvwrbeaeylexryt.supabase.co', SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFzZ2JvcXZ3cmJlYWV5bGV4cnl0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIyNDA3ODMsImV4cCI6MjEwNzgxNjc4M30.q4q--vjLHw4_8ykhpGrdJ6xLevT3Hg5VYxtOTTDMKd8';
const $ = s => document.querySelector(s), esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), naira = n => '₦ ' + Math.round(n).toLocaleString('en-NG');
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

const CAP = 500; // most Stars anyone can hold; reaching it wins the prize
let sess = lsGet('vvs', null), S = null, rot = 0, busy = false;
const vvf = (p, o) => fetch(SUPA_URL + p, o).catch(() => fetch(SUPA_DIRECT + p, o));

async function ensureSess() {
  if (sess && Date.now() > sess.exp && sess.rt) {
    try {
      const r = await vvf('/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        headers: { apikey: SUPA_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: sess.rt })
      }), j = await r.json();
      if (!r.ok) throw 0;
      sess = {
        at: j.access_token,
        rt: j.refresh_token,
        exp: Date.now() + (j.expires_in || 3600) * 1000 - 60000,
        user: j.user
      };
      lsSet('vvs', sess)
    } catch (e) {
      sess = null;
      lsSet('vvs', null)
    }
  }
  return sess
}

async function rpc(n, b) {
  await ensureSess();
  if (!sess) throw new Error('Please log in');
  const r = await vvf('/rest/v1/rpc/' + n, {
    method: 'POST',
    headers: {
      apikey: SUPA_KEY,
      Authorization: 'Bearer ' + sess.at,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(b || {})
  }), t = await r.text();
  if (!r.ok) {
    let m = t;
    try {
      m = JSON.parse(t).message
    } catch (e) {}
    throw new Error(m)
  }
  return JSON.parse(t)
}

const SL = [['p10', '10', '#0d4a2f'], ['p20', '20', '#075c36'], ['p30', '30', '#0d4a2f'], ['p50', '50', '#075c36'], ['p100', '100', '#c2410c'], ['none', 'Try again', '#64748b'], ['extra', 'Extra spin', '#075c36'], ['x2', '2× bonus', '#c2410c']];

function drawWheel() {
  const c = $('#wh'), x = c.getContext('2d'), R = 340, a = Math.PI / 4;
  SL.forEach((s, i) => {
    const st = i * a - Math.PI / 2;
    x.beginPath();
    x.moveTo(R, R);
    x.arc(R, R, R, st, st + a);
    x.fillStyle = s[2];
    x.fill();
    x.strokeStyle = '#fff';
    x.lineWidth = 3;
    x.stroke();
    x.save();
    x.translate(R, R);
    x.rotate(st + a / 2);
    x.fillStyle = '#fff';
    x.font = '700 34px system-ui,sans-serif';
    x.textAlign = 'right';
    x.textBaseline = 'middle';
    x.fillText(s[1], R - 30, 0);
    x.restore()
  })
}

function paint() {
  S.stars = Math.min(CAP, Math.max(0, +S.stars || 0));
  $('#st').textContent = S.stars + ' / ' + CAP;
  $('#sk').textContent = S.streak;
  const n = S.streak ? ((S.streak - 1) % 7) + 1 : 0;
  $('#dy').innerHTML = [1, 2, 3, 4, 5, 6, 7].map(d => `<i class="${d<=n?'on':''}">${d==7?'Day 7 +50':'Day '+d}</i>`).join('');
  const b = $('#go');
  b.disabled = S.spins_left < 1;
  b.textContent = S.spins_left > 0 ? 'Spin now' + (S.spins_left > 1 ? ' (' + S.spins_left + ' spins)' : '') : 'Come back tomorrow';
  $('#sm').textContent = S.spins_left > 0 ? 'Your free daily spin is ready.' : 'You have used today\'s spin. Your streak is safe.';
  const GIFT = 'gift_1500', RA = S.rewards || [], RO = RA.filter(r => r.code == GIFT), R = (RO.length ? RO : RA).map(r => ({ ...r, cost: Math.min(CAP, r.cost) })), nx = R.find(r => r.cost > S.stars) || R[R.length - 1];
  let h = '';
  (S.claims || []).forEach(c => {
    h += `<div class="un"><b>You won: ${esc(c.name)} + free delivery</b><br>Valid until ${new Date(c.expires_at).toLocaleDateString('en-NG',{day:'numeric',month:'short'})}. Select it at checkout on a paid order of ${naira(c.min_order)}+.</div>`
  });
  if (nx) h += `<p class="note"><b>${Math.min(S.stars,nx.cost)} / ${nx.cost}</b> Stars for ${esc(nx.name)}${S.stars<nx.cost?' ('+(nx.cost-S.stars)+' to go)':''}</p><div class="bar"><b style="width:${Math.min(100,S.stars/nx.cost*100)}%"></b></div>`;
  $('#nx').innerHTML = h;
  $('#rwl').innerHTML = R.map(r => `<div class="rw"><span><b>${esc(r.name)}</b><small>${r.cost.toLocaleString()} Stars to win. Comes with free delivery. Needs a paid order of ${naira(r.min_order)}+.</small></span><button class="btn sm ${S.stars>=r.cost?'':'ghost'}" ${S.stars>=r.cost?'':'disabled'} onclick="claim('${esc(r.code)}')">Claim prize</button></div>`).join('')
}

async function load() {
  if (!(await ensureSess())) {
    const b = $('#go');
    b.disabled = false;
    b.textContent = 'Log in to spin';
    b.onclick = () => location.href = '/login?next=/spin';
    $('#sm').textContent = 'Free account needed. It takes a minute.';
    return
  }
  try {
    S = await rpc('spin_status');
    paint();
    $('#go').onclick = spin
  } catch (e) {
    $('#go').textContent = 'Spin unavailable';
    $('#sm').textContent = e.message
  }
}

function show(t, m, jp) {
  $('#rt').textContent = t;
  $('#rb').textContent = m;
  $('#res').className = 'on' + (jp ? ' jp' : '')
}

$('#rk').onclick = () => {
  $('#res').className = ''
};

async function spin() {
  if (busy || S.spins_left < 1) return;
  busy = true;
  $('#go').disabled = true;
  try {
    const r = await rpc('daily_spin'), i = SL.findIndex(s => s[0] == r.slice), ctr = i * 45 + 22.5, jit = Math.random() * 24 - 12, tg = (((360 - ctr + jit) % 360) + 360) % 360, d = (((tg - rot % 360) % 360) + 360) % 360;
    rot += 1800 + d;
    $('#wh').style.transform = 'rotate(' + rot + 'deg)';
    const rm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    setTimeout(async () => {
      S.stars = r.stars;
      S.streak = r.streak;
      S.spins_left = r.spins_left;
      try {
        S = await rpc('spin_status')
      } catch (e) {}
      paint();
      busy = false;
      const t = r.won + r.bonus;
      let T, M;
      if (r.slice == 'p100') {
        T = 'JACKPOT! +' + t + ' Stars';
        M = 'That is the biggest win on the wheel.'
      } else if (t > 0) {
        T = '+' + t + ' Stars';
        M = (r.doubled ? 'Doubled by yesterday\'s 2× bonus. ' : '') + (r.bonus ? 'Includes your +50 day-7 streak bonus. ' : '') + 'Come back tomorrow to keep your streak.'
      } else if (r.slice == 'extra') {
        T = 'Extra spin!';
        M = 'You get 2 spins tomorrow.'
      } else if (r.slice == 'x2') {
        T = '2× bonus!';
        M = 'Tomorrow\'s spin is doubled.'
      } else {
        T = 'Oops! Try again tomorrow';
        M = r.bonus ? 'But your day-7 streak gave you +50 Stars.' : 'No Stars this time, but your streak is safe.'
      }
      if (r.slice == 'extra' || r.slice == 'x2') M += (t > 0 ? ' +' + t + ' Stars today.' : '');
      if (S.stars >= CAP) {
        T = 'You reached 500 Stars!';
        M = 'Claim your free item and free delivery below.'
      }
      show(T, M, r.slice == 'p100')
    }, rm ? 50 : 4400)
  } catch (e) {
    busy = false;
    $('#go').disabled = false;
    show('Cannot spin', e.message)
  }
}

async function claim(c) {
  if (!confirm('Claim your prize? You get a free item worth ₦1,500 plus free delivery. Your Stars will be deducted. Place a paid order of ₦15,000 or more within 14 days to receive it.')) return;
  try {
    await rpc('spin_claim', { p_code: c });
    S = await rpc('spin_status');
    paint();
    show('You won!', 'Add items worth ₦15,000 or more to your cart and select your free item at checkout within 14 days. Delivery is free.')
  } catch (e) {
    show('Cannot unlock', e.message)
  }
}

drawWheel();
load();
