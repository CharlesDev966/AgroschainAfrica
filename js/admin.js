const ADM_CATS = [{
  "name": "Electronics",
  "subs": ["Televisions & Home Theatre", "Fans & Air Cooling", "Air Conditioners", "Refrigerators & Freezers", "Small Kitchen Electronics", "Laundry & Ironing", "Power & Solar", "Lighting & TV Accessories"]
}, {
  "name": "Cookware & Kitchen Appliances",
  "subs": ["Pots & Pans Set", "Pressure & Rice Cookers", "Blenders & Processors", "Microwave, Air Fryer & Ovens", "Breakfast Makers", "Kettles & Flasks", "Knives, Boards & Utensils", "Storage, Cleaning & Gas"]
}, {
  "name": "Home Appliances",
  "subs": ["Air Conditioning & Cooling", "Refrigeration", "Laundry & Cleaning", "Kitchen Appliances", "Water & Air Solutions", "Power & Safety"]
}, {
  "name": "Phones, Tablets & Accessories",
  "subs": ["Smartphones - iPhone & Samsung", "Smartphones - Other Brands", "Tablets & iPads", "Power Banks & Chargers", "Earbuds & Speakers", "Smart Watches", "Cables & Storage", "Cases, Holders & Photography"]
}, {
  "name": "Computing",
  "subs": ["Laptops", "Desktops & Gaming PCs", "Monitors & Projectors", "Mice, Keyboards & Desk", "Bags, Chargers & Batteries", "Storage Devices", "Networking & Power", "Printers & Office", "Accessories & Maintenance"]
}, {
  "name": "Furniture",
  "subs": ["Living Room - Sofas", "Living Room - Tables & Storage", "Dining & Bar", "Bedroom - Beds & Mattresses", "Bedroom - Wardrobes & Dressing", "Office Furniture", "Plastic & Outdoor", "Decor & Storage"]
}, {
  "name": "Fashion",
  "subs": ["Men's Clothing", "Men's Underwear & Accessories", "Women's Clothing", "Women's Underwear & Accessories", "Footwear - Men & Women", "Bags & Luggage", "Watches, Glasses & Jewelry", "Perfume & Fabrics"]
}, {
  "name": "Baby Products",
  "subs": ["Diapers & Wipes", "Bathing & Skincare", "Feeding & Nursing", "Clothing & Accessories", "Gear & Furniture", "Toys & Learning", "Maternity"]
}, {
  "name": "Gaming",
  "subs": ["PlayStation", "Xbox & Nintendo", "Gaming PCs & Chairs", "Monitors & Peripherals", "VR & Streaming", "Board Games & Storage"]
}, {
  "name": "Sport & Outdoors",
  "subs": ["Fitness - Cardio", "Fitness - Strength & Yoga", "Football & Team Sports", "Boxing & Combat", "Camping & Hiking", "Swimming & Water", "Cycling, Skating & Safety"]
}, {
  "name": "Books & Stationery",
  "subs": ["Exams & Dictionaries", "Self-Help & Novels", "Academic & Kids Books", "Exercise & Note Books", "Pens & Pencils", "Math & Calculators", "Office Supplies", "Boards & School Bags"]
}, {
  "name": "Smart Gadget",
  "subs": ["Smart Watches & Bands", "Smart TV & Speakers", "Smart Lighting", "Smart Security", "Smart Home Control", "Cleaning & Health Gadgets", "Smart Projectors & VR", "Trackers & Car Smart", "Smart Living Others"]
}, {
  "name": "Automobile",
  "subs": ["Tires & Batteries", "Oils & Fluids", "Wash & Care", "Electronics & Security", "Tools & Emergency", "Exterior & Roof", "Audio & Interior"]
}, {
  "name": "Health & Beauty",
  "subs": ["Body Lotion & Oils", "Soaps & Oral Care", "Deodorants & Body Spray", "Hair Care & Extensions", "Makeup", "Skincare", "Perfumes & Fragrance", "Nails", "Health Devices & Supplements"]
}, {
  "name": "Groceries & Supermarket",
  "subs": ["Rice, Beans & Swallow", "Pasta & Noodles", "Cooking Oils", "Tomato, Seasoning & Spices", "Proteins - Fresh & Frozen", "Milk, Beverages & Breakfast", "Snacks & Confectionery", "Drinks - Soft, Energy & Alcoholic", "Cleaning & Household", "Fresh Tubers, Vegetables & Fruits"]
}, {
  "name": "More Items",
  "subs": ["Home Essentials", "Kitchen & Cooler", "Safety & Security", "Tools & Workshop", "Building Materials", "Garden & Farm", "Pets & Animal Feed", "Solar & Power", "Kids Outdoor & Party"]
}];

(async () => {
  const A = $('#adm');
  if (!A) return;
  await ensureSess();
  if (!sess) {
    location.href = '/login?next=' + location.pathname;
    return
  }
  let role = null;
  try {
    const r = await rest('admins?select=role&user_id=eq.' + sess.user.id);
    role = r[0] && r[0].role
  } catch (e) {}
  /* The supplier portal (/supplier) is open to every signed-in person, management included.
     The admin console (/admin) stays staff-only. */
  const SP = location.pathname.startsWith('/supplier'), isMgt = role === 'management';
  if (!SP && !role) {
    A.innerHTML = '<div class="empty"><h2>Staff only</h2><p class="lead">This account has no staff access.</p><a class="btn" href="/">Back to the mall</a></div>';
    return
  }
  if (!SP && !isMgt) {
    location.replace('/supplier');
    return
  }
  const MG = isMgt && !SP;
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), pubU = (b, p) => SUPA_DIRECT + '/storage/v1/object/public/' + b + '/' + p, safe = n => Date.now() + '-' + n.replace(/[^a-zA-Z0-9._-]/g, '_');
  /* Upload to Supabase Storage. Errors are turned into plain sentences (the HTTP status stays in the text so the callers' checks still work),
     a stalled upload times out instead of hanging, and one dropped connection is retried once. */
  const upMsg = (bucket, st, txt) => {
    let m = '';
    try { const j = JSON.parse(txt); m = j.message || j.error || j.msg || '' } catch (e) { m = String(txt || '').slice(0, 120) }
    if (st == 404 || /bucket not found/i.test(txt)) return 'The storage bucket "' + bucket + '" does not exist yet. Run supabase/storage-setup.sql in Supabase (HTTP ' + st + ').';
    if (st == 413 || /too large|exceeded/i.test(txt)) return 'That file is too large for storage. Use a smaller file (HTTP ' + st + ').';
    if (st == 415 || /invalid_mime_type|unsupported media/i.test(txt)) return 'Storage does not accept this file type. Use JPG, PNG or WebP, or MP4 for video (HTTP ' + st + ').';
    if (st == 401 || st == 403 || /jwt|expired|row-level security|unauthori[sz]ed/i.test(txt)) return 'Your login expired or you are not allowed to upload here. Log in again and retry (HTTP ' + st + ').';
    return 'Upload failed (HTTP ' + st + '): ' + (m || 'unknown error')
  };
  const up1 = (bucket, path, file, prog) => new Promise((res, rej) => {
    const x = new XMLHttpRequest();
    x.open('POST', SUPA_URL + '/storage/v1/object/' + bucket + '/' + path);
    x.setRequestHeader('apikey', SUPA_KEY);
    x.setRequestHeader('Authorization', 'Bearer ' + sess.at);
    x.setRequestHeader('x-upsert', 'true');
    const ext = (file.name || path).split('.').pop().toLowerCase(), MT = { mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', '3gp': 'video/3gpp', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif' };
    x.setRequestHeader('Content-Type', file.type || MT[ext] || 'application/octet-stream');
    x.timeout = 5 * 60 * 1000;
    x.upload.onprogress = e => prog && e.lengthComputable && prog(Math.round(e.loaded / e.total * 100));
    x.onload = () => x.status < 300 ? res(path) : rej(new Error(upMsg(bucket, x.status, x.responseText)));
    x.onerror = () => { const e = new Error('Network error while uploading. Check your connection.'); e.net = 1; rej(e) };
    x.ontimeout = () => rej(new Error('The upload took too long and was stopped. Check your connection or use a smaller file.'));
    x.send(file)
  });
  const up = async (bucket, path, file, prog) => {
    try { return await up1(bucket, path, file, prog) } catch (e) { if (e.net) return up1(bucket, path, file, prog); throw e }
  };
  const shrink = (f, mx) => new Promise((res, rej) => {
    if (!f.type.startsWith('image/')) return res(f);
    const i = new Image(), u = URL.createObjectURL(f);
    i.onload = () => {
      const s = Math.min(1, (mx || 1200) / Math.max(i.width, i.height)), c = document.createElement('canvas');
      c.width = Math.round(i.width * s);
      c.height = Math.round(i.height * s);
      const x = c.getContext('2d');
      x.fillStyle = '#fff';
      x.fillRect(0, 0, c.width, c.height);
      x.drawImage(i, 0, 0, c.width, c.height);
      c.toBlob(b => {
        URL.revokeObjectURL(u);
        res(b ? new File([b], f.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : f)
      }, 'image/jpeg', .82)
    };
    i.onerror = () => { URL.revokeObjectURL(u); rej(new Error('Could not read the photo "' + f.name + '". Use a JPG, PNG or WebP photo. On iPhone: Settings > Camera > Formats > Most Compatible.')) };
    i.src = u
  });
  const rpc = async (n, b) => {
    await ensureSess();
    return rest('rpc/' + n, { method: 'POST', body: JSON.stringify(b) })
  }, bar = (id, v) => {
    const b = $(id);
    b.hidden = false;
    b.firstChild.style.width = v + '%'
  };
  const upsert = (t, rows) => rest(t, {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify(rows)
  });
  const D = v => v ? new Date(v).toISOString().slice(0, 10) : '';
  let needForm = false;
  if (!MG) {
    try {
      const r = await rest('vendor_applications?select=status&user_id=eq.' + sess.user.id);
      needForm = !r[0] || r[0].status == 'rejected'
    } catch (e) {}
  }
  const TABS = MG ? [['d', 'Dashboard'], ['r', 'Review'], ['p', 'Products'], ['x', 'Prices'], ['o', 'Orders'], ['i', 'Installations'], ['c', 'Customers'], ['n', 'Announcements'], ['a', 'Adverts'], ['m', 'Reels'], ['h', 'Support'], ['w', 'Reviews'], ['t', 'Team'], ['u', 'Audit log'], ['s', 'Settings']] : needForm ? [['v', 'Vendor registration']] : [['p', 'My products'], ['v', 'Registration']];
  A.innerHTML = `<p class="note">Signed in as <b>${esc(sess.user.email)}</b> · ${MG?'Management':'Supplier'}${isMgt&&SP?' · <a href="/admin">Open admin console</a>':''}</p><div class="tabs3">${TABS.map((t,i)=>`<button data-t="${t[0]}" class="${i?'':'on'}">${t[1]}</button>`).join('')}</div>${TABS.map((t,i)=>`<div id="t${t[0]}" ${i?'hidden':''}></div>`).join('')}`;
  if (MG) $('.tabs3').insertAdjacentHTML('beforeend', '<a class="invlink" href="/inventory">Inventory &amp; receipts</a>');
  const show = t => {
    $$('.tabs3 button').forEach(x => x.classList.toggle('on', x.dataset.t == t));
    TABS.forEach(x => $('#t' + x[0]).hidden = x[0] != t);
    scrollTo(0, 0)
  };
  $$('.tabs3 button').forEach(b => b.onclick = () => show(b.dataset.t));
  const tabCount = (k, t, n) => {
    const b = $$('.tabs3 button').find(x => x.dataset.t == k);
    if (b) b.innerHTML = esc(t) + ' <i>' + n + '</i>'
  };
  const tabLabel = (k, t) => {
    const b = $$('.tabs3 button').find(x => x.dataset.t == k);
    if (b) b.textContent = t
  };
  if (!MG) {
    $('#tv').append($('#vd'), $('#vf'));
    window.vendorDone = () => setTimeout(() => location.reload(), 1500);
    window.vendorInit();
    if (needForm) {
      A.insertAdjacentHTML('afterbegin', '<p class="lead">Welcome to ValueVille. Please complete this registration form first. Once you submit it, you can upload your products.</p>');
      return
    }
  }
  let keep = [], PL = [], SM = {};
  const cats = ADM_CATS, ST2 = {
    pending: ['am', 'Pending review'],
    approved: ['ok', 'Live'],
    rejected: ['rd', 'Rejected']
  };
  const chipP = d => d.status == 'approved' && !d.active ? '<span class="chip am">Hidden</span>' : `<span class="chip ${ST2[d.status][0]}">${ST2[d.status][1]}</span>`;
  // ===== PRODUCTS (both roles)
  $('#tp').innerHTML = `<form id="pf" class="af2"><h2 id="ph">${MG?'Add a product':'Submit a product for approval'}</h2>${MG?'':'<p class="note">Management reviews every product before it appears on the site. You will see its status below.</p>'}<div class="g2"><label>Name*<input name="name" required></label><label>Product ID (used in the web address)*<input name="id" required pattern="[a-z0-9\\-]+"></label></div><div class="g2"><label>Brand<input name="brand"></label><label>Price (₦)*<input name="price" type="text" inputmode="decimal" placeholder="e.g. 30,000" autocomplete="off" required></label></div><div class="g2"><label>Category*<select name="category" required>${cats.map(c=>`<option>${esc(c.name)}</option>`).join('')}</select></label><label>Sub-category<select name="sub"></select></label></div>${MG?'<div class="g2"><label>Stock<input name="stock" type="number" min="0" value="1"></label><label class="chk"><input type="checkbox" name="active" checked> Visible in the shop</label></div><div class="g2"><label class="chk"><input type="checkbox" name="is_new"> New arrival (orange badge; products also show as new for their first 4 months)</label><label class="chk"><input type="checkbox" name="pinned"> Show at the top of the homepage</label></div><label>Top-of-homepage order (1 shows first)<input name="pin_sort" type="number" min="1" value="1"></label><div class="insf"><label class="chk"><input type="checkbox" name="requires_install"> This item needs installation (solar panels, inverters, and similar)</label><div class="g2"><label>Installation price the customer sees (₦)<input name="install_fee" type="text" inputmode="decimal" placeholder="e.g. 45,000"></label><label>Installer share (₦, paid out to the installer)<input name="installer_payout" type="text" inputmode="decimal" placeholder="e.g. 30,000"></label></div><p class="note">Installation is not part of the product price. Customers see it separately and choose to add it. The difference between the two amounts is ValueVille income.</p></div>':''}
${MG?`<div class="vfields"><label>Sizes (optional)<input name="sizes" placeholder="S, M, L, XL   or   40, 41, 42"></label><label>Colors (optional)<input name="colors" placeholder="Black, White, Red"></label><p class="note">Customers must pick one of each before they can add this product to the cart. Separate with commas. Leave empty if the product has no options.</p></div>`:''}
<details class="aidet"><summary>Description, features, specifications and SEO tags (written by AI. Open to review or edit)</summary><label>Short description<textarea name="short" rows="2"></textarea></label><label>Full description<textarea name="desc" rows="4"></textarea></label><label>Key features (one per line)<textarea name="feats" rows="4"></textarea></label><label>Specifications (one per line, like  Power: 60W)<textarea name="specs" rows="4"></textarea></label><label>SEO tags (separate with commas)<input name="tags"></label></details>
<label>Photos: show the product clearly so customers know what they are buying. Add front, back, side and in use (at least ${MG?1:4}, jpg, png or webp). The first photo is the main image. Large photos are resized automatically.<input type="file" name="imgs" accept="image/*" multiple></label><div id="cur" class="curimgs"></div><div id="pp" class="bar" hidden><i></i></div><div class="row"><button class="btn">${MG?'Save product (goes live)':'Submit for approval'}</button><button type="button" class="btn ghost" id="pcl">Clear form</button></div><p id="pm" class="note"></p></form><h2>${MG?'All products':'Your products'}</h2><div id="plist"></div>`;
  /* Prices are the one thing typed by hand. Accepts 30000, 30,000, ₦30,000.00, N30000, 30k, 1.5m */
  const parsePrice = v => {
    let s = String(v == null ? '' : v).toLowerCase().replace(/₦|ngn|naira|\bn(?=\d)|,|\s/g, ''), mult = 1;
    if (/k$/.test(s)) { mult = 1000; s = s.slice(0, -1) } else if (/m$/.test(s)) { mult = 1e6; s = s.slice(0, -1) }
    const n = parseFloat(s) * mult;
    return isFinite(n) && n > 0 && /^[0-9.]+$/.test(s) ? Math.round(n * 100) / 100 : null
  };
  // Main categories: the built-in ones in ADM_CATS plus any the owner added (tree.__extra). tree.__hidden = hidden from menus.
  const admMeta = { hidden: [] };
  const admApplyTree = tr => {
    ADM_CATS.forEach(c => { if (Array.isArray(tr[c.name])) c.subs = tr[c.name].slice() });
    admMeta.hidden = (Array.isArray(tr.__hidden) ? tr.__hidden : []).filter(n => typeof n == 'string' && n);
    (Array.isArray(tr.__extra) ? tr.__extra : []).forEach(n => {
      if (typeof n == 'string' && n && !ADM_CATS.some(c => c.name == n)) ADM_CATS.push({ name: n, subs: Array.isArray(tr[n]) ? tr[n].slice() : [], custom: true })
    })
  };
  const admCatMap = (only, names) => {
    const map = {};
    ADM_CATS.forEach(c => { map[c.name] = c.name == only ? names : (c.subs || []) });
    map.__extra = ADM_CATS.filter(c => c.custom).map(c => c.name);
    map.__hidden = admMeta.hidden.slice();
    return map
  };
  try {
    const rt0 = await rest('store_settings?select=value&key=eq.category_tree'), tr = rt0[0] && rt0[0].value;
    if (tr) admApplyTree(tr)
  } catch (e) {}
  const pf = $('#pf'), admFillCats = () => {
    const cur = pf.category.value;
    pf.category.innerHTML = cats.filter(c => MG || !admMeta.hidden.includes(c.name)).map(c => `<option value="${esc(c.name)}">${esc(c.name)}${admMeta.hidden.includes(c.name) ? ' (hidden from menus)' : ''}</option>`).join('');
    if (cats.some(c => c.name == cur)) pf.category.value = cur
  }, subs = () => {
    const c = cats.find(x => x.name == pf.category.value);
    pf.sub.innerHTML = '<option value="">None</option>' + ((c && c.subs) || []).map(s => `<option>${esc(s)}</option>`).join('')
  };
  admFillCats();
  pf.category.onchange = subs;
  subs();
  pf.name.oninput = () => {
    if (!pf.id.dataset.lock) pf.id.value = slug(pf.name.value)
  };
  pf.id.oninput = () => pf.id.dataset.lock = 1;
  const curDraw = () => $('#cur').innerHTML = keep.map((p, i) => `<span><img src="${pubU('product-images',p)}" alt=""><button type="button" onclick="admRm(${i})" aria-label="Remove">×</button></span>`).join('');
  window.admRm = i => {
    keep.splice(i, 1);
    curDraw()
  };
  const clear = () => {
    pf.reset();
    keep = [];
    curDraw();
    delete pf.id.dataset.lock;
    pf.id.readOnly = false;
    $('#ph').textContent = MG ? 'Add a product' : 'Submit a product for approval';
    subs()
  };
  $('#pcl').onclick = clear;
  // ===== QUICK ADD WITH AI: drop photos + description, the form fills itself and saves
  $('#tp').insertAdjacentHTML('afterbegin', `<div class="af2" id="aiq" style="border:1.5px dashed #0b5228;border-radius:14px;padding:16px;margin-bottom:18px"><h2 style="margin-top:0">✨ Quick add with AI</h2><p class="note">Add the photos and type the price. That is all. The AI writes the name, description, features, specifications and SEO tags by itself, and picks the category. ${MG ? 'Then check it and save.' : 'It is then submitted for approval.'}</p><div class="g2"><label>Product photos<input type="file" id="aiimgs" accept="image/*" multiple></label><label>Price (₦)*<input id="aiprice" type="text" inputmode="decimal" placeholder="e.g. 30,000" autocomplete="off"></label></div><label>Anything the AI should know (optional)<textarea id="aitxt" rows="2" placeholder="Optional. For example: Hisense washing machine 6KG, brand new, 1 year warranty"></textarea></label><div class="aiimg"><h3>Clean up photos with AI</h3><p class="note">Turns your photos into clean studio pictures on a white background: front, back, side and angled. The product is kept exactly as it is (same shape, colour, logos and writing). Look at each picture and redo or untick any that does not look like your product.</p><div class="row"><button type="button" class="btn ghost" id="aicl">Clean up photos (4 views)</button><button type="button" class="btn" id="aiuse" hidden>Use the ticked pictures</button></div><div id="aicg" class="aicg"></div><p id="aicm" class="note"></p></div><label class="chk"><input type="checkbox" id="airev" ${MG ? 'checked' : ''}> Let me check it before it saves</label><div class="row"><button type="button" class="btn" id="aigo">Create listing with AI</button></div><p id="aim" class="note"></p></div>`);
  const b64 = f => new Promise(r => {
    const x = new FileReader();
    x.onload = () => r(String(x.result).split(',')[1]);
    x.readAsDataURL(f)
  });

  // ===== CLEAN UP PHOTOS: white background, four views, product kept as it is
  const VIEWS = [['front', 'Front'], ['back', 'Back'], ['side', 'Side'], ['angle', 'Angled']];
  let CLN = {};
  const clnSrc = () => {
    const a = [...$('#aiimgs').files], b = [...pf.imgs.files];
    return a.length ? a : b
  };
  const clnOne = async (view, src) => {
    const imgs = [];
    for (const f of src.slice(0, 2)) {
      const sh = await shrink(f, 1024);
      imgs.push({ media_type: sh.type, data: await b64(sh) })
    }
    const r = await fetch('/api/ai-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + sess.at },
      body: JSON.stringify({ images: imgs, view })
    });
    const j = await r.json().catch(() => ({}));
    if (r.status == 404 || r.status == 405 || (r.ok && !j.image && !j.error)) throw new Error('The AI service is not deployed on this site yet (/api/ai-image was not found).');
    if (!r.ok) throw new Error(j.error || 'The photo AI is not available right now.');
    return j.image
  };
  const clnDraw = () => {
    $('#aicg').innerHTML = VIEWS.map(([k, n]) => CLN[k] ? `<figure><img src="data:${CLN[k].media_type};base64,${CLN[k].data}" alt="${n} view"><figcaption><label class="chk"><input type="checkbox" data-v="${k}" ${CLN[k].off?'':'checked'}> ${n}</label><button type="button" class="lk" data-redo="${k}">Redo</button></figcaption></figure>` : '').join('');
    $('#aiuse').hidden = !Object.keys(CLN).length
  };
  $('#aicl').onclick = async () => {
    const m = t => $('#aicm').textContent = t, src = clnSrc();
    if (!src.length) return m('Add at least one product photo first.');
    const go = $('#aicl');
    go.disabled = true;
    CLN = {};
    try {
      await ensureSess();
      for (const [k, n] of VIEWS) {
        m('Making the ' + n.toLowerCase() + ' view… (' + (Object.keys(CLN).length + 1) + ' of 4)');
        try { CLN[k] = await clnOne(k, src) } catch (x) { if (!Object.keys(CLN).length) throw x }
        clnDraw()
      }
      m(Object.keys(CLN).length + ' picture' + (Object.keys(CLN).length > 1 ? 's' : '') + ' ready. Check them against your product, then press Use the ticked pictures.')
    } catch (x) {
      m('Could not clean up the photos: ' + x.message)
    } finally {
      go.disabled = false
    }
  };
  $('#aicg').addEventListener('change', e => { if (e.target.dataset.v) CLN[e.target.dataset.v].off = !e.target.checked });
  $('#aicg').addEventListener('click', async e => {
    const k = e.target.dataset.redo;
    if (!k) return;
    const m = t => $('#aicm').textContent = t;
    e.target.disabled = true;
    m('Redoing the ' + k + ' view…');
    try { CLN[k] = await clnOne(k, clnSrc()); m('Done.') } catch (x) { m('Could not redo it: ' + x.message) }
    clnDraw()
  });
  $('#aiuse').onclick = () => {
    const b2f = (c, n) => {
      const bin = atob(c.data), u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      return new File([u], n + '.' + (c.media_type.split('/')[1] || 'png'), { type: c.media_type })
    }, dt = new DataTransfer(), dt2 = new DataTransfer();
    VIEWS.forEach(([k]) => {
      if (CLN[k] && !CLN[k].off) { const f = b2f(CLN[k], 'clean-' + k); dt.items.add(f); dt2.items.add(f) }
    });
    if (!dt.files.length) return $('#aicm').textContent = 'Tick at least one picture.';
    pf.imgs.files = dt.files;
    $('#aiimgs').files = dt2.files;
    $('#aicm').textContent = 'Done. These ' + dt.files.length + ' clean pictures will be saved with the product (the front view is the main photo).'
  };
  $('#aigo').onclick = async () => {
    const m = t => $('#aim').textContent = t, go = $('#aigo'), files = [...$('#aiimgs').files], txt = $('#aitxt').value.trim(), price = parsePrice($('#aiprice').value);
    if (!price) { $('#aiprice').focus(); return m('Type the price first, for example 30,000 or 30k.') }
    if (!files.length && !txt) return m('Add at least one product photo.');
    go.disabled = true;
    m('Reading your product…');
    try {
      await ensureSess();
      const imgs = [];
      for (const f of files.slice(0, 3)) {
        const s = await shrink(f, 1024);
        if (['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(s.type)) imgs.push({ media_type: s.type, data: await b64(s) })
      }
      const r = await fetch('/api/ai-product', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + sess.at },
        body: JSON.stringify({ images: imgs, text: txt, price, categories: cats.filter(c => !admMeta.hidden.includes(c.name)).map(c => ({ name: c.name, subs: c.subs || [] })) })
      });
      const j = await r.json().catch(() => ({}));
      if (r.status == 404 || r.status == 405 || (r.ok && !j.product && !j.error)) throw new Error('The AI service is not deployed on this site yet (/api/ai-product was not found).');
      if (!r.ok) throw new Error(j.error || 'The AI is not available right now.');
      const d = j.product;
      clear();
      pf.name.value = d.name;
      let id = slug(d.name) || 'product-' + Date.now();
      try {
        const ex = await rest('products?select=id&id=eq.' + encodeURIComponent(id));
        if (ex.length) id += '-' + Math.random().toString(36).slice(2, 6)
      } catch (e) {}
      pf.id.value = id;
      pf.id.dataset.lock = 1;
      pf.brand.value = d.brand;
      pf.price.value = price;
      if (d.category) pf.category.value = d.category;
      subs();
      pf.sub.value = d.sub_category;
      pf.short.value = d.short_description;
      pf.desc.value = d.description;
      pf.feats.value = d.features.join('\n');
      pf.specs.value = Object.entries(d.specs).map(([k, v]) => k + ': ' + v).join('\n');
      pf.tags.value = d.tags.join(', ');
      const dt = new DataTransfer();
      files.forEach(f => dt.items.add(f));
      pf.imgs.files = dt.files;
      if (!d.category) return m('Filled in, but I could not tell the category. Please pick it below and press Save.');
      if ($('#airev').checked || d.confidence == 'low') {
        m('Done: "' + d.name + '" in ' + d.category + (d.sub_category ? ' > ' + d.sub_category : '') + '. Check the details below and press Save.');
        pf.scrollIntoView({ behavior: 'smooth' });
        return
      }
      m('Saving "' + d.name + '" in ' + d.category + '…');
      pf.requestSubmit()
    } catch (x) {
      m('Could not do that: ' + x.message)
    } finally {
      go.disabled = false
    }
  };
  window.admEdit = i => {
    const d = PL[i];
    show('p');
    pf.name.value = d.name;
    pf.id.value = d.id;
    pf.id.dataset.lock = 1;
    pf.id.readOnly = true;
    pf.brand.value = d.brand || '';
    pf.price.value = d.price;
    pf.category.value = d.category;
    subs();
    pf.sub.value = d.sub_category || '';
    if (MG) {
      pf.stock.value = d.stock || 0;
      pf.active.checked = d.active;
      pf.is_new.checked = !!d.is_new;
      pf.pinned.checked = !!d.pinned;
      pf.pin_sort.value = d.pin_sort || 1;
      pf.requires_install.checked = !!d.requires_install;
      pf.install_fee.value = d.install_fee || '';
      pf.installer_payout.value = d.installer_payout || ''
    }
    pf.short.value = d.short_description || '';
    pf.desc.value = d.description || '';
    pf.feats.value = (d.features || []).join('\n');
    pf.specs.value = Object.entries(d.specs || {}).map(([k, v]) => k + ': ' + v).join('\n');
    pf.tags.value = (d.tags || []).join(', ');
    if (pf.sizes) { pf.sizes.value = (d.sizes || []).join(', '); pf.colors.value = (d.colors || []).join(', ') }
    keep = [...(d.image_paths || [])];
    curDraw();
    $('#ph').textContent = 'Editing: ' + d.name + (MG ? '' : ' (saving sends it back for approval)');
    scrollTo(0, 0)
  };
  window.admVis = async i => {
    const d = PL[i];
    await rest('products?id=eq.' + encodeURIComponent(d.id), {
      method: 'PATCH',
      body: JSON.stringify({ active: !d.active })
    });
    loadP()
  };
  window.admDelP = async i => {
    const d = PL[i];
    if (!confirm('Delete ' + d.name + ' permanently?')) return;
    try {
      await rest('products?id=eq.' + encodeURIComponent(d.id), { method: 'DELETE' });
      toast('Deleted');
      loadP()
    } catch (e) {
      toast('This product is on past orders. Hide it instead.', 4000)
    }
  };
  window.admRev = async (id, dec) => {
    let n = null;
    if (dec == 'reject') {
      n = prompt('Reason for rejecting (the supplier will see this):');
      if (n === null) return
    }
    try {
      await rpc('admin_review_product', { p_id: id, p_decision: dec, p_note: n });
      toast(dec == 'approve' ? 'Approved. It is live now.' : 'Rejected');
      loadP()
    } catch (x) {
      toast('Failed: ' + x.message.slice(0, 90), 4000)
    }
  };
  const rvDraw = () => {
    if (!MG) return;
    const q = PL.map((d, i) => [d, i]).filter(([d]) => d.status == 'pending');
    tabLabel('r', 'Review' + (q.length ? ' (' + q.length + ')' : ''));
    $('#tr').innerHTML = `<h2>Waiting for your approval</h2>${q.length?q.map(([d,i])=>`<div class="plc"><div class="pr2">${(d.image_paths||[])[0]?`<img src="${pubU('product-images',d.image_paths[0])}" alt="">`:'<div class="ph2">No photo</div>'}<div><b>${esc(d.name)}</b><br><small>${esc(d.category)}${d.sub_category?' › '+esc(d.sub_category):''} · from ${esc((SM[d.submitted_by]||{}).email||'a supplier')}</small></div></div><div class="sl"><span>Photos</span><b class="${(d.image_paths||[]).length<4?'o':'g'}">${(d.image_paths||[]).length}${(d.image_paths||[]).length<4?' (fewer than 4)':''}</b></div><div class="sl"><span>Supplier price</span><b class="o">${naira(d.price)}</b></div><p class="note">${esc((d.short_description||d.description||'').slice(0,220))}</p><div class="row"><button class="btn" onclick="admRev('${esc(d.id)}','approve')">Approve (goes live)</button><button class="btn ghost" onclick="admEdit(${i})">Edit first</button><button class="btn ghost" onclick="admRev('${esc(d.id)}','reject')">Reject</button></div></div>`).join(''):'<p class="note">Nothing waiting. New supplier products will appear here.</p>'}`
  };
  async function loadP() {
    try {
      PL = await rest('products?select=*&order=created_at.desc' + (MG ? '' : '&submitted_by=eq.' + sess.user.id));
    if (window.__mcRedraw) window.__mcRedraw();
      $('#plist').innerHTML = PL.length ? `<table class="spec sch"><tr><th>Product</th><th>Category</th><th>Price</th><th>Status</th><th></th></tr>${PL.map((d,i)=>`<tr><td>${(d.image_paths||[])[0]?`<img class="th2" src="${pubU('product-images',d.image_paths[0])}" alt="">`:''}<b>${esc(d.name)}</b>${d.is_new?' <span class="chip am">New</span>':''}${d.pinned?' <span class="chip ok">Top</span>':''}<br><small>${esc(d.id)}</small></td><td>${esc(d.category)}</td><td>${naira(d.price)}</td><td>${chipP(d)}${d.review_note?`<br><small>${esc(d.review_note)}</small>`:''}</td><td><button class="btn ghost" onclick="admEdit(${i})">Edit</button>${MG&&d.status=='approved'?` <button class="btn ghost" onclick="admVis(${i})">${d.active?'Hide':'Show'}</button>`:''}${MG?` <button class="btn ghost" onclick="admDelP(${i})">Delete</button>`:''}</td></tr>`).join('')}</table>` : '<p class="note">No products yet.</p>';
      rvDraw();
    } catch (e) {
      $('#plist').innerHTML = '<p class="note">Could not load products.</p>'
    }
  }
  pf.onsubmit = async e => {
    e.preventDefault();
    const m = t => { const el = $('#pm'); el.textContent = t; el.style.color = '' };
    m('Saving…');
    try {
      await ensureSess();
      if (!parsePrice(pf.price.value)) throw new Error('Enter the price, for example 30,000.');
      const files = [...pf.imgs.files], tot = keep.length + files.length;
      if (tot < (MG ? 1 : 4)) throw new Error(MG ? 'Add at least one photo.' : 'Please add at least 4 photos: front, back, side and in use.');
      const id = pf.id.value.trim(), added = [];
      let n = 0;
      for (const f0 of files) {
        const f = await shrink(f0);
        added.push(await up('product-images', id + '/' + safe(f.name), f, v => bar('#pp', Math.round((n + v / 100) / files.length * 100))));
        n++
      }
      const specs = {};
      pf.specs.value.split('\n').forEach(l => {
        const k = l.indexOf(':');
        if (k > 0) specs[l.slice(0, k).trim()] = l.slice(k + 1).trim()
      });
      const p = {
        id,
        name: pf.name.value.trim(),
        brand: pf.brand.value.trim(),
        category: pf.category.value,
        sub_category: pf.sub.value,
        price: parsePrice(pf.price.value),
        short_description: pf.short.value.trim(),
        description: pf.desc.value.trim(),
        features: pf.feats.value.split('\n').map(s => s.trim()).filter(Boolean),
        specs,
        tags: pf.tags.value.split(',').map(s => s.trim()).filter(Boolean),
        image_paths: [...keep, ...added]
      };
      if (MG) {
        p.stock = +pf.stock.value || 0;
        p.active = pf.active.checked;
        await rpc('admin_upsert_product', { p });
        const lst = v => [...new Set(String(v || '').split(',').map(x => x.trim()).filter(Boolean))].slice(0, 30), sz = lst(pf.sizes && pf.sizes.value), co = lst(pf.colors && pf.colors.value), old = PL.find(x => x.id === id) || {};
        if (sz.length || co.length || (old.sizes || []).length || (old.colors || []).length) try {
          await rest('products?id=eq.' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify({ sizes: sz, colors: co }) })
        } catch (ve) {
          m('Product saved, but sizes and colors were not saved: ' + (/sizes|colors|column/i.test(String(ve.message)) ? 'run supabase/product-variants.sql in Supabase first.' : ve.message));
          $('#pp').hidden = true;
          clear();
          loadP();
          return
        }
        await rest('products?id=eq.' + encodeURIComponent(id), {
          method: 'PATCH',
          body: JSON.stringify({
            is_new: pf.is_new.checked,
            pinned: pf.pinned.checked,
            pin_sort: +pf.pin_sort.value || 1
          })
        });
        try {
          const fee = parsePrice(pf.install_fee.value) || 0, pay = parsePrice(pf.installer_payout.value) || 0;
          if (pf.requires_install.checked && !fee) throw new Error('Type the installation price.');
          if (pay > fee) throw new Error('The installer share cannot be more than the installation price.');
          await rest('products?id=eq.' + encodeURIComponent(id), {
            method: 'PATCH',
            body: JSON.stringify({ requires_install: pf.requires_install.checked, install_fee: fee, installer_payout: pay })
          })
        } catch (ie) {
          m('Product saved, but installation was not saved: ' + (ie.message.indexOf('requires_install') > -1 || ie.message.indexOf('install_fee') > -1 ? 'run sql/delivery-installation.sql in Supabase first.' : ie.message));
          $('#pp').hidden = true;
          clear();
          loadP();
          return
        }
        m('Saved. It is live in the shop now.')
      } else {
        await rpc('supplier_submit_product', { p });
        m('Submitted. Management will review it before it goes live.')
      }
      $('#pp').hidden = true;
      clear();
      loadP()
    } catch (x) {
      // Turn raw server answers into a plain message, and show it where the person is looking.
      let msg = String((x && x.message) || x);
      try { const j = JSON.parse(msg); msg = j.message || j.error_description || j.msg || j.error || msg } catch (e) {}
      if (/row-level security|permission denied|not authori[sz]ed|42501/i.test(msg)) msg += ' (You may not have permission. Sign out, sign in again as management, then retry.)';
      else if (/jwt|expired|invalid.*token/i.test(msg)) msg += ' (Your sign-in expired. Sign in again, then retry.)';
      else if (/bucket not found/i.test(msg)) msg += ' (The product-images storage bucket is missing in Supabase.)';
      else if (/network|failed to fetch|load failed/i.test(msg)) msg += ' (Check your internet. If it keeps happening, try another browser or turn off ad blockers.)';
      m('Could not save: ' + msg);
      const pm = $('#pm');
      pm.style.color = '#b42318';
      try { pm.scrollIntoView({ block: 'center', behavior: 'smooth' }) } catch (e) {}
    }
  };
  if (!MG) {
    loadP();
    return
  }
  // ===== MANAGEMENT CONSOLE =====
  let ORD = [], CUS = [], APPS = [];
  // ---- Dashboard
  async function loadD() {
    try {
      ORD = await rest('orders?select=id,payment_plan,base_total,created_at,payments(amount,status),instalments(status)&order=created_at.desc&limit=1000');
      try {
        CUS = await rpc('admin_list_customers', {})
      } catch (e) {}
      const pay = ORD.flatMap(o => o.payments || []), rev = pay.filter(p => p.status == 'success').reduce((s, p) => s + +p.amount, 0), pend = pay.filter(p => p.status == 'pending').length, act = ORD.filter(o => o.payment_plan == 'instalment' && (o.instalments || []).some(i => i.status != 'paid')).length, rp = PL.filter(d => d.status == 'pending').length, ra = APPS.filter(a => a.status == 'pending').length;
      let INX = [];
      try { INX = await rest('order_extras?select=install_total,delivery_fee&limit=2000') } catch (e) {}
      const dlv = INX.reduce((t, x) => t + (+x.delivery_fee || 0), 0), jobs = INX.filter(x => +x.install_total > 0).length,
        cards = [['Products', PL.length], ['Orders', ORD.length], ['Customers', CUS.length], ['Confirmed payments', naira(rev)], ['Payments awaiting confirmation', pend], ['Active installment plans', act], ['Products to review', rp], ['Supplier forms to review', ra], ['Installation jobs', jobs], ['Delivery fees collected', naira(dlv)]];
      $('#td').innerHTML = `<h2 class="nd-h">Dashboard</h2><div class="nd-grid">${cards.map(([a,b],k)=>`<div class="nd-card${k%4==1||k%4==2?' tint':''}"><span>${a}</span><b class="${typeof b=='string'?'sm':''}">${b}</b></div>`).join('')}</div><p class="note">Use the tabs above to manage every part of the site.</p>`;
      tabCount('p', 'Products', PL.length);
      tabCount('x', 'Prices', PL.length);
      tabCount('c', 'Customers', CUS.length);
      tabCount('o', 'Orders', ORD.length)
    } catch (e) {
      $('#td').innerHTML = '<p class="note">Could not load the overview.</p>'
    }
  }
  // ---- Customers
  async function loadC() {
    try {
      CUS = await rpc('admin_list_customers', {});
      $('#tc').innerHTML = `<h2>Customers (${CUS.length})</h2>${CUS.length?`<table class="spec sch"><tr><th>Name</th><th>Email</th><th>Phone</th><th>Joined</th><th>Orders</th></tr>${CUS.map(c=>`<tr><td>${esc(c.full_name)}</td><td>${esc(c.email)}</td><td>${esc(c.phone)}</td><td>${dt(c.created_at)}</td><td>${c.orders}</td></tr>`).join('')}</table>`:'<p class="note">No customers yet.</p>'}`
    } catch (e) {
      $('#tc').innerHTML = '<p class="note">Could not load customers. Run the console SQL file.</p>'
    }
  }
  // ---- Support inbox
  window.admSupR = async s => {
    const t = $('#sr' + s.slice(0, 8));
    const v = t.value.trim();
    if (!v) return;
    try {
      await rest('support_messages', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ session_id: s, direction: 'out', name: 'Support', body: v })
      });
      toast('Reply sent');
      loadH()
    } catch (x) {
      toast('Failed: ' + x.message.slice(0, 80))
    }
  };
  window.admSupD = async s => {
    try {
      await rest('support_messages?session_id=eq.' + encodeURIComponent(s) + '&direction=eq.in', {
        method: 'PATCH',
        body: JSON.stringify({ resolved: true })
      });
      loadH()
    } catch (x) {
      toast('Failed')
    }
  };
  async function loadH() {
    try {
      const r = await rest('support_messages?select=*&order=created_at.desc&limit=800'), g = {};
      r.reverse();
      r.forEach(m => (g[m.session_id] = g[m.session_id] || []).push(m));
      const ids = Object.keys(g).sort((a, b) => g[b][g[b].length - 1].created_at.localeCompare(g[a][g[a].length - 1].created_at));
      const nw = ids.filter(s => { const m = g[s]; return m[m.length - 1].direction == 'in' && m.some(x => x.direction == 'in' && !x.resolved) }).length;
      tabLabel('h', 'Support' + (nw ? ' (' + nw + ')' : ''));
      $('#th').innerHTML = '<h2>Customer support</h2><p class="note">Every chat on the site lands here for all management staff, including the questions the chat bot answered by itself. Anyone on the team can reply and the customer sees it in their chat. Replies show who sent them.</p>' + (ids.length ? ids.map(s => {
        const m = g[s], first = m.find(x => x.direction == 'in') || m.find(x => x.direction == 'bot_q') || m[0], last = m[m.length - 1], human = m.some(x => x.direction == 'in' || x.direction == 'out'), open = m.some(x => x.direction == 'in' && !x.resolved), wait = last.direction == 'in' && open;
        return `<div class="plc"><div class="sl"><span><b>${esc(first.name||'Customer')}</b> · ${esc(first.contact||'')}</span><span class="chip ${wait?'am':'ok'}">${!human?'Bot chat':wait?'Needs reply':open?'Replied':'Resolved'}</span></div>${m.map(x=>`<p class="note" ${x.direction.startsWith('bot')?'style="opacity:.7"':''}><b>${({in:'Customer',out:'Support'+(x.replied_by_email?' ('+esc(x.replied_by_email)+')':''),bot_q:'Customer (bot chat)',bot_a:'Assistant bot'})[x.direction]||x.direction}:</b> ${esc(x.body)} <small>${dt(x.created_at)}</small></p>`).join('')}<div class="row"><input id="sr${s.slice(0,8)}" placeholder="Type your reply" style="flex:1;min-width:200px;padding:10px;border:1px solid var(--ln);border-radius:8px;background:var(--sf);color:var(--ink)"><button class="btn" onclick="admSupR('${s}')">Reply</button><button class="btn ghost" onclick="admSupD('${s}')">Mark resolved</button></div></div>`
      }).join('') : '<p class="note">No messages yet.</p>')
    } catch (e) {
      $('#th').innerHTML = '<p class="note">Could not load support messages. Run sql/support-fix.sql once in the Supabase SQL editor, then reload this page.</p><p class="note"><small>Details: ' + esc(String(e && e.message || e).slice(0, 220)) + '</small></p>'
    }
  }
  // ---- Audit log: who changed what, and when (read-only, kept by the database)
  let AUD = [];
  const shortV = v => { let s = v == null ? '' : typeof v == 'string' ? v : JSON.stringify(v); return s.length > 60 ? s.slice(0, 57) + '…' : s },
    auDet = d => {
      if (!d || typeof d != 'object') return '';
      const k = Object.keys(d);
      return k.slice(0, 6).map(x => { const v = d[x]; return x + ': ' + (v && typeof v == 'object' && 'from' in v && 'to' in v ? shortV(v.from) + ' → ' + shortV(v.to) : shortV(v)) }).join(' · ') + (k.length > 6 ? ' …' : '')
    },
    auDraw = () => {
      const q = ($('#auq') ? $('#auq').value : '').toLowerCase(), sc = $('#aus') ? $('#aus').value : '';
      const L = AUD.filter(r => (!sc || r.source == sc) && (!q || [r.user_email, r.entity, r.action, r.entity_id, JSON.stringify(r.detail || '')].join(' ').toLowerCase().includes(q)));
      $('#aul').innerHTML = L.length ? `<div style="overflow-x:auto"><table class="spec sch"><tr><th>When</th><th>Who</th><th>Area</th><th>What</th><th>Details</th></tr>${L.map(r => `<tr><td style="white-space:nowrap">${new Date(r.at).toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td><td>${esc(r.user_email || 'system')}</td><td>${esc(r.source == 'database' ? 'Shop data' : r.source)}</td><td><b>${esc(r.action)}</b> ${esc(r.entity)}${r.entity_id ? ' · ' + esc(r.entity_id) : ''}</td><td>${esc(auDet(r.detail))}</td></tr>`).join('')}</table></div>` : '<p class="note">Nothing matches.</p>'
    };
  async function loadU() {
    const t = $('#tu');
    if (!t) return;
    try {
      AUD = await rest('audit_log?select=*&order=at.desc&limit=500');
      t.innerHTML = '<h2>Audit log</h2><p class="note">Every change made by staff is recorded here with the person\'s login, the time and what changed. Nobody can edit or delete these lines. Showing the latest 500.</p><div class="row"><input id="auq" placeholder="Search by person, product, action…" style="flex:1;min-width:200px;padding:10px;border:1px solid var(--ln);border-radius:8px;background:var(--sf);color:var(--ink)"><select id="aus" style="padding:10px;border:1px solid var(--ln);border-radius:8px;background:var(--sf);color:var(--ink)"><option value="">All areas</option><option value="database">Shop data</option><option value="inventory">Inventory</option></select></div><div id="aul"></div>';
      $('#auq').oninput = auDraw;
      $('#aus').onchange = auDraw;
      auDraw()
    } catch (e) {
      t.innerHTML = '<p class="note">Could not load the audit log. Run sql/audit-and-support.sql once in the Supabase SQL editor, then reload this page.</p>'
    }
  }
  // ---- Customer reviews (approve before they show on the homepage)
  window.admRevA = async (i, v) => {
    try {
      await rest('site_reviews?id=eq.' + i, {
        method: 'PATCH',
        body: JSON.stringify({ approved: v })
      });
      toast(v ? 'Review is live' : 'Review hidden');
      loadW()
    } catch (x) {
      toast('Failed')
    }
  };
  window.admRevD = async i => {
    if (!confirm('Delete this review?')) return;
    try {
      await rest('site_reviews?id=eq.' + i, { method: 'DELETE' });
      loadW()
    } catch (x) {
      toast('Failed')
    }
  };
  async function loadW() {
    const t = $('#tw');
    if (!t) return;
    try {
      const r = await rest('site_reviews?select=*&order=created_at.desc&limit=200');
      t.innerHTML = '<h2>Customer reviews</h2><p class="note">Customers write reviews on the homepage or under My Account. A review shows on the homepage only after you approve it here.</p>' + (r.length ? r.map(x => `<div class="plc"><div class="sl"><span><b>${esc(x.name)}</b> · ${'★'.repeat(x.rating)}${'☆'.repeat(5-x.rating)}</span><span class="chip ${x.approved?'ok':'am'}">${x.approved?'Live':'Waiting for approval'}</span></div><p class="note">${esc(x.body)} <small>${dt(x.created_at)}</small></p><div class="row"><button class="btn" onclick="admRevA(${x.id},${!x.approved})">${x.approved?'Hide':'Approve'}</button><button class="btn ghost" onclick="admRevD(${x.id})">Delete</button></div></div>`).join('') : '<p class="note">No reviews yet.</p>')
    } catch (e) {
      t.innerHTML = '<p class="note">Could not load reviews. Run sql/reviews.sql in Supabase first.</p>'
    }
  }
  // ---- Orders
  const STAGES = [['dispatched', 'Dispatched'], ['out_for_delivery', 'Out for delivery'], ['delivered', 'Delivered']];
  window.admStage = async c => {
    const s = $('#st' + c).value, n = $('#nt' + c).value.trim() || null;
    try {
      await rpc('admin_set_tracking', { p_code: c, p_stage: s, p_note: n, p_location: null });
      toast('Tracking updated');
      loadO()
    } catch (x) {
      toast('Failed: ' + x.message.slice(0, 80))
    }
  };
  window.admPaid = async r => {
    try {
      await rpc('admin_confirm_payment', { p_reference: r });
      toast('Payment confirmed');
      loadO()
    } catch (x) {
      toast('Failed')
    }
  };
  async function loadO() {
    try {
      const r = await rest('orders?select=tracking_code,customer_name,phone,payment_plan,tenure_months,monthly_amount,base_total,created_at,payments(reference,amount,status),tracking_events(stage,created_at)&order=created_at.desc&limit=50');
      $('#to').innerHTML = `<h2>Orders</h2>${r.length?r.map(o=>{const OR=['placed','payment_confirmed','dispatched','out_for_delivery','delivered'],ev=(o.tracking_events||[]).slice().sort((a,b)=>a.created_at<b.created_at?-1:1),nx=OR[Math.max(OR.indexOf(ev.length?ev[ev.length-1].stage:'placed'),0)+1],last=ev.length?(ST[ev[ev.length-1].stage]||'Processing'):'Placed',pend=(o.payments||[]).filter(p=>p.status=='pending');return `<div class="plc"><div class="sl"><span><b>${esc(o.tracking_code)}</b> · ${esc(o.customer_name)} · ${esc(o.phone)}</span><span class="chip am">${last}</span></div><div class="sl"><span>${o.payment_plan=='full'?naira(o.base_total)+' paid in full plan':naira(o.monthly_amount)+' x '+o.tenure_months+' months'}</span><b>${dt(o.created_at)}</b></div>${pend.map(p=>`<div class="sl"><span>Pending payment ${esc(p.reference)} (${naira(p.amount)})</span><button class="btn" onclick="admPaid('${esc(p.reference)}')">Confirm payment</button></div>`).join('')}${nx?`<div class="g2" style="margin-top:8px"><select id="st${o.tracking_code}">${STAGES.map(s=>`<option value="${s[0]}" ${s[0]==nx?'selected':''}>${s[1]}</option>`).join('')}</select><input id="nt${o.tracking_code}" placeholder="Note for the customer (optional)"></div><button class="btn ghost" style="margin-top:8px" onclick="admStage('${o.tracking_code}')">Update tracking (next stage suggested above)</button>`:''}</div>`}).join(''):'<p class="note">No orders yet.</p>'}`
    } catch (e) {
      $('#to').innerHTML = '<p class="note">Could not load orders.</p>'
    }
  }
  // ---- Announcements
  let AN = [];
  $('#tn').innerHTML = `<form id="nf" class="af2"><h2 id="nh">Post an announcement</h2><p class="note">It shows on the homepage and, if ticked, pops up once for each visitor.</p><label>Title*<input name="title" required></label><label>Message*<textarea name="body" rows="3" required></textarea></label><label>Image (optional, shows in the top bar and pop-up)<input type="file" name="img" accept="image/*"></label><div id="nprev"></div><label class="chk"><input type="checkbox" name="rmimg"> Remove current image</label><div class="g2"><label>Type<select name="kind"><option value="info">Information</option><option value="promo">Promotion</option><option value="alert">Important notice</option></select></label><label class="chk"><input type="checkbox" name="popup" checked> Pop up when someone opens the site</label></div><div class="g2"><label>Starts on (optional)<input type="date" name="start"></label><label>Ends on (optional)<input type="date" name="end"></label></div><label class="chk"><input type="checkbox" name="active" checked> Active</label><input type="hidden" name="id"><input type="hidden" name="cur"><div class="row"><button class="btn">Save announcement</button><button type="button" class="btn ghost" id="ncl">Clear</button></div><p id="nm" class="note"></p></form><h2>Announcements</h2><div id="nlist"></div>`;
  const nf = $('#nf');
  $('#ncl').onclick = () => {
    nf.reset();
    nf.id.value = '';
    nf.cur.value = '';
    $('#nprev').innerHTML = '';
    $('#nh').textContent = 'Post an announcement'
  };
  window.admAnE = i => {
    const a = AN[i];
    nf.title.value = a.title;
    nf.body.value = a.body;
    nf.kind.value = a.kind;
    nf.popup.checked = a.popup;
    nf.active.checked = a.active;
    nf.start.value = D(a.start_at);
    nf.end.value = D(a.end_at);
    nf.id.value = a.id;
    nf.cur.value = a.image_path || '';
    $('#nprev').innerHTML = a.image_path ? `<img class="th2" style="width:90px;height:90px" src="${SUPA_DIRECT}/storage/v1/object/public/site-media/${esc(a.image_path)}" alt="">` : '';
    $('#nh').textContent = 'Editing announcement';
    scrollTo(0, 0)
  };
  window.admAnT = async i => {
    await rest('announcements?id=eq.' + AN[i].id, {
      method: 'PATCH',
      body: JSON.stringify({ active: !AN[i].active })
    });
    loadN()
  };
  window.admAnD = async i => {
    if (!confirm('Delete this announcement?')) return;
    await rest('announcements?id=eq.' + AN[i].id, { method: 'DELETE' });
    loadN()
  };
  nf.onsubmit = async e => {
    e.preventDefault();
    const m = t => $('#nm').textContent = t;
    m('Saving…');
    try {
      await ensureSess();
      let img = nf.rmimg.checked ? null : (nf.cur.value || null);
      const f = nf.img.files[0];
      if (f) {
        const z = await shrink(f, 1600);
        img = await up('site-media', 'ads/ann-' + safe(z.name), z)
      }
      const row = {
        title: nf.title.value.trim(),
        body: nf.body.value.trim(),
        kind: nf.kind.value,
        popup: nf.popup.checked,
        active: nf.active.checked,
        start_at: nf.start.value ? nf.start.value + 'T00:00:00+01:00' : null,
        end_at: nf.end.value ? nf.end.value + 'T23:59:59+01:00' : null,
        image_path: img
      };
      const save = r => nf.id.value ? rest('announcements?id=eq.' + nf.id.value, { method: 'PATCH', body: JSON.stringify(r) }) : rest('announcements', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify(r)
      });
      try {
        await save(row)
      } catch (x) {
        if (/image_path/.test(x.message)) {
          delete row.image_path;
          await save(row);
          m('Saved, but images need a one-time database update. Run sql/announcement-images.sql in Supabase.');
          return loadN()
        }
        throw x
      }
      m('Saved.');
      $('#ncl').click();
      loadN()
    } catch (x) {
      m('Could not save: ' + String(x.message).slice(0, 90))
    }
  };
  async function loadN() {
    try {
      AN = await rest('announcements?select=*&order=created_at.desc');
      const now = Date.now(), stt = a => !a.active ? ['am', 'Off'] : a.start_at && new Date(a.start_at) > now ? ['bl', 'Scheduled'] : a.end_at && new Date(a.end_at) < now ? ['am', 'Ended'] : ['ok', 'Live'];
      $('#nlist').innerHTML = AN.length ? `<table class="spec sch"><tr><th>Announcement</th><th>Pop-up</th><th>Status</th><th></th></tr>${AN.map((a,i)=>{const s=stt(a);return `<tr><td>${a.image_path?`<img class="th2" src="${SUPA_DIRECT}/storage/v1/object/public/site-media/${esc(a.image_path)}" alt="">`:''}<b>${esc(a.title)}</b><br><small>${esc(a.body.slice(0,80))}</small></td><td>${a.popup?'Yes':'No'}</td><td><span class="chip ${s[0]}">${s[1]}</span></td><td><button class="btn ghost" onclick="admAnE(${i})">Edit</button> <button class="btn ghost" onclick="admAnT(${i})">${a.active?'Turn off':'Turn on'}</button> <button class="btn ghost" onclick="admAnD(${i})">Delete</button></td></tr>`}).join('')}</table>` : '<p class="note">No announcements yet.</p>'
    } catch (e) {
      $('#nlist').innerHTML = '<p class="note">Could not load. Run the console SQL file.</p>'
    }
  }
  // ---- Customer reels (homepage "Loved by customers")
  let RL = [];
  $('#tm').innerHTML = `<form id="rf" class="af2"><h2>Add a customer reel</h2><p class="note">Shows in the "Loved by customers" strip on the homepage. Only add real photos or videos sent by buyers who agreed. Keep videos under 50 MB (about a minute from a phone).</p><label>Video or photo*<input type="file" name="f" accept="video/*,image/*" required></label><label>Buyer name (first name is fine)<input name="buyer" maxlength="40"></label><label>Caption<input name="cap" maxlength="140"></label><label>Product id (optional, the product shown on the card)<input name="pid" list="rpl"></label><datalist id="rpl">${typeof VV_PRODUCTS != 'undefined' ? Object.keys(VV_PRODUCTS).map(k => `<option value="${esc(k)}">${esc(VV_PRODUCTS[k].name)}</option>`).join('') : ''}</datalist><button class="btn dkb">Add reel</button> <span id="rm" class="note"></span></form><div id="rlist"></div>`;
  $('#rf').onsubmit = async e => {
    e.preventDefault();
    const f = $('#rf'), m = t => $('#rm').textContent = t, file = f.f.files[0];
    if (!file) return;
    if (file.size > 50 * 1048576) return m('That file is over 50 MB. Trim or compress it first.');
    try {
      await ensureSess();
      m('Uploading… 0%');
      const z = await shrink(file, 1400), path = await up('site-media', 'reels/' + safe(z.name || file.name), z, p => m('Uploading… ' + p + '%'));
      await rest('site_reels', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ kind: file.type.startsWith('video/') ? 'video' : 'image', media_path: path, buyer: f.buyer.value.trim() || null, caption: f.cap.value.trim() || null, product_id: f.pid.value.trim() || null }) });
      f.reset();
      m('Added.');
      loadR()
    } catch (x) {
      m(/site_reels/.test(x.message) ? 'Run sql/reels.sql in Supabase first.' : /415|invalid_mime_type|unsupported media/i.test(x.message) ? 'Storage rejected this file type (415). Run sql/reels.sql in Supabase to allow videos, or use an MP4 file.' : /413|too large|exceeded/i.test(x.message) ? 'File is too large for storage. Run sql/reels.sql in Supabase, or compress the video.' : 'Could not save: ' + String(x.message).slice(0, 90))
    }
  };
  window.admRlT = async i => { await rest('site_reels?id=eq.' + RL[i].id, { method: 'PATCH', body: JSON.stringify({ active: !RL[i].active }) }); loadR() };
  window.admRlD = async i => { if (!confirm('Delete this reel?')) return; await rest('site_reels?id=eq.' + RL[i].id, { method: 'DELETE' }); loadR() };
  async function loadR() {
    try {
      RL = await rest('site_reels?select=*&order=created_at.desc');
      $('#rlist').innerHTML = RL.length ? `<table class="spec sch"><tr><th>Reel</th><th>Status</th><th></th></tr>${RL.map((r, i) => `<tr><td><b>${esc(r.buyer || 'No name')}</b> · ${r.kind}<br><small>${esc(r.caption || '')}</small></td><td><span class="chip ${r.active ? 'ok' : 'am'}">${r.active ? 'Live' : 'Off'}</span></td><td><button class="btn ghost" onclick="admRlT(${i})">${r.active ? 'Turn off' : 'Turn on'}</button> <button class="btn ghost" onclick="admRlD(${i})">Delete</button></td></tr>`).join('')}</table>` : '<p class="note">No reels yet.</p>'
    } catch (e) {
      $('#rlist').innerHTML = '<p class="note">Could not load. Run sql/reels.sql in Supabase.</p>'
    }
  }
  loadR();
  // ---- Adverts
  let AD = [];
  $('#ta').innerHTML = `<form id="af3" class="af2"><h2 id="ah">Add an advert</h2><p class="note">Adverts appear as banner cards on the homepage.</p><label>Title*<input name="title" required></label><label>Text<textarea name="body" rows="2"></textarea></label><label>Link when tapped (optional, like /shop or https://...)<input name="link"></label><label>Image (wide banner works best)<input type="file" name="img" accept="image/*"></label><div class="g2"><label>Order on page (1 shows first)<input type="number" name="sort" value="1"></label><label class="chk"><input type="checkbox" name="active" checked> Active</label></div><label class="chk"><input type="checkbox" name="popup"> Also show as a pop-up when someone opens the site (once a day per visitor)</label><div class="g2"><label>Starts on (optional)<input type="date" name="start"></label><label>Ends on (optional)<input type="date" name="end"></label></div><input type="hidden" name="id"><input type="hidden" name="cur"><div class="row"><button class="btn">Post advert</button><button type="button" class="btn ghost" id="acl">Clear</button></div><p id="am2" class="note"></p></form><h2>Adverts</h2><div id="alist"></div>`;
  const af3 = $('#af3');
  $('#acl').onclick = () => {
    af3.reset();
    af3.id.value = '';
    af3.cur.value = '';
    $('#ah').textContent = 'Add an advert'
  };
  window.admAdE = i => {
    const a = AD[i];
    af3.title.value = a.title;
    af3.body.value = a.body || '';
    af3.link.value = a.link_url || '';
    af3.sort.value = a.sort;
    af3.active.checked = a.active;
    af3.popup.checked = !!a.popup;
    af3.start.value = D(a.start_at);
    af3.end.value = D(a.end_at);
    af3.id.value = a.id;
    af3.cur.value = a.image_path || '';
    $('#ah').textContent = 'Editing advert';
    scrollTo(0, 0)
  };
  window.admAdT = async i => {
    await rest('adverts?id=eq.' + AD[i].id, {
      method: 'PATCH',
      body: JSON.stringify({ active: !AD[i].active })
    });
    loadA()
  };
  window.admAdD = async i => {
    if (!confirm('Delete this advert?')) return;
    await rest('adverts?id=eq.' + AD[i].id, { method: 'DELETE' });
    loadA()
  };
  af3.onsubmit = async e => {
    e.preventDefault();
    const m = t => $('#am2').textContent = t;
    m('Saving…');
    try {
      await ensureSess();
      let img = af3.cur.value || null;
      const f = af3.img.files[0];
      if (f) {
        const s = await shrink(f, 1600);
        img = await up('site-media', 'ads/' + safe(s.name), s)
      }
      const row = {
        title: af3.title.value.trim(),
        body: af3.body.value.trim() || null,
        link_url: af3.link.value.trim() || null,
        image_path: img,
        sort: +af3.sort.value || 0,
        active: af3.active.checked,
        popup: af3.popup.checked,
        start_at: af3.start.value ? af3.start.value + 'T00:00:00+01:00' : null,
        end_at: af3.end.value ? af3.end.value + 'T23:59:59+01:00' : null
      };
      af3.id.value ? await rest('adverts?id=eq.' + af3.id.value, { method: 'PATCH', body: JSON.stringify(row) }) : await rest('adverts', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify(row)
      });
      m('Posted.');
      $('#acl').click();
      loadA()
    } catch (x) {
      m('Could not save: ' + x.message.slice(0, 90))
    }
  };
  async function loadA() {
    try {
      AD = await rest('adverts?select=*&order=sort.asc,created_at.desc');
      $('#alist').innerHTML = AD.length ? `<table class="spec sch"><tr><th>Advert</th><th>Status</th><th></th></tr>${AD.map((a,i)=>`<tr><td>${a.image_path?`<img class="th2" src="${pubU('site-media',a.image_path)}" alt="">`:''}<b>${esc(a.title)}</b><br><small>${esc(a.link_url||'')}</small></td><td><span class="chip ${a.active?'ok':'am'}">${a.active?'Live':'Off'}</span>${a.popup?' <span class="chip">Pop-up</span>':''}</td><td><button class="btn ghost" onclick="admAdE(${i})">Edit</button> <button class="btn ghost" onclick="admAdT(${i})">${a.active?'Turn off':'Turn on'}</button> <button class="btn ghost" onclick="admAdD(${i})">Delete</button></td></tr>`).join('')}</table>` : '<p class="note">No adverts yet.</p>'
    } catch (e) {
      $('#alist').innerHTML = '<p class="note">Could not load. Run the console SQL file.</p>'
    }
  }
  // ---- Settings
  $('#ts').innerHTML = `<form id="stf" class="af2"><h2>Instalment and store settings</h2><div class="g2"><label>Minimum price of one item for installments (₦, never below 20,000)<input name="min" type="number" min="20000"></label><label>Minimum cart total for installments (₦, never below 20,000)<input name="mincart" type="number" min="20000"></label><label>Late payment fee (₦)<input name="late" type="number" min="0"></label></div><h2>Top notice (orange bar at the top of every page)</h2><p class="note">Shows on the storefront in orange with white text. Leave both boxes empty or untick to hide it.</p><label class="chk"><input type="checkbox" name="tnon"> Show the top notice</label><div class="g2"><label>Bold start (optional)<input name="tnb" maxlength="80" placeholder="Free delivery in Uyo"></label><label>Message<input name="tnt" maxlength="220" placeholder="on every order. Pay in full, or in installments."></label></div><h2>Delivery and installation</h2><p class="note">There is no minimum order. Orders of the free-delivery amount and above are delivered free in Uyo. Below that the customer pays: base fee + rate per km × distance, never below the lowest fee or above the highest.</p><div class="g2"><label>Free delivery in Uyo from (₦)<input name="dfree" type="number" min="0"></label><label>Base fee (₦)<input name="dbase" type="number" min="0"></label><label>Rate per km (₦, set it from your bike fuel cost)<input name="dkm" type="number" min="0"></label><label>Lowest delivery fee (₦)<input name="dmin" type="number" min="0"></label><label>Highest delivery fee (₦)<input name="dmax" type="number" min="0"></label><label>Shop latitude<input name="slat" type="number" step="any"></label><label>Shop longitude<input name="slng" type="number" step="any"></label></div><label>Delivery areas, one per line: Area name | km from the shop | uyo or outside<textarea name="dareas" rows="8"></textarea></label><h3>Instalment markup per tenure (percent added to the price)</h3><div class="g2">${[3,6,12,18,24].map(m=>`<label>${m} months (%)<input name="r${m}" type="number" min="0" step="any"></label>`).join('')}</div><h3>No instalments for these categories</h3><div class="vg">${cats.map(c=>`<label class="chk"><input type="checkbox" name="ni" value="${esc(c.name)}"> ${esc(c.name)}</label>`).join('')}</div><button class="btn">Save settings</button><p id="sm" class="note"></p></form>`;
  const DEF_AREAS = [{ n: 'Uyo: Town centre', km: 2, uyo: 1 }, { n: 'Uyo: Ikot Ekpene Road', km: 4, uyo: 1 }, { n: 'Uyo: Aka Road', km: 3, uyo: 1 }, { n: 'Uyo: Use Offot', km: 4, uyo: 1 }, { n: 'Uyo: Nwaniba Road', km: 5, uyo: 1 }, { n: 'Uyo: Ewet Housing', km: 6, uyo: 1 }, { n: 'Uyo: Shelter Afrique', km: 7, uyo: 1 }, { n: 'Uyo: Itam', km: 10, uyo: 1 }, { n: 'Abak', km: 40, uyo: 0 }, { n: 'Ikot Ekpene', km: 35, uyo: 0 }, { n: 'Oron', km: 60, uyo: 0 }, { n: 'Eket', km: 80, uyo: 0 }];
  const dlvRows = f => [
    { key: 'delivery_free_min', value: Math.max(+f.dfree.value || 0, 0) }, { key: 'delivery_base', value: +f.dbase.value || 0 },
    { key: 'delivery_per_km', value: +f.dkm.value || 0 }, { key: 'delivery_min', value: +f.dmin.value || 0 }, { key: 'delivery_max', value: +f.dmax.value || 10000 },
    { key: 'shop_location', value: [+f.slat.value || 5.0377, +f.slng.value || 7.9128] },
    { key: 'delivery_areas', value: f.dareas.value.split('\n').map(l => l.split('|').map(x => x.trim())).filter(a => a[0] && +a[1] > 0).map(a => ({ n: a[0], km: +a[1], uyo: /^uyo/i.test(a[2] || '') ? 1 : 0 })) }
  ];
  async function loadS() {
    try {
      const st = await rest('store_settings?select=*'), rt = await rest('interest_rates?select=*'), f = $('#stf'), g = k => (st.find(x => x.key == k) || {}).value;
      f.min.value = Math.max(+g('min_instalment') || 0, 20000);
      f.mincart.value = Math.max(+g('min_instalment_cart') || 0, 20000);
      f.dfree.value = g('delivery_free_min') ?? 20000;
      f.dbase.value = g('delivery_base') ?? 500;
      f.dkm.value = g('delivery_per_km') ?? 150;
      f.dmin.value = g('delivery_min') ?? 500;
      f.dmax.value = g('delivery_max') ?? 10000;
      f.slat.value = (g('shop_location') || [5.0377, 7.9128])[0];
      f.slng.value = (g('shop_location') || [5.0377, 7.9128])[1];
      f.dareas.value = (g('delivery_areas') || DEF_AREAS).map(a => a.n + ' | ' + a.km + ' | ' + (a.uyo ? 'uyo' : 'outside')).join('\n');
      f.late.value = g('late_fee') ?? 1000;
      const tn = g('top_note') || { on: true, b: 'Free delivery in Uyo', t: 'on every order. Pay in full, or in installments on items from \u20a6\u00a020,000 over 3 to 12 months.' };
      f.tnon.checked = tn.on !== false; f.tnb.value = tn.b || ''; f.tnt.value = tn.t || '';
      rt.forEach(r => {
        if (f['r' + r.tenure_months]) f['r' + r.tenure_months].value = r.markup_pct
      });
      const ni = g('no_instalment_cats') || ['Groceries & Supermarket'];
      $$('#stf input[name=ni]').forEach(c => c.checked = ni.includes(c.value))
    } catch (e) {
      $('#sm').textContent = 'Could not load settings. Run the console SQL file.'
    }
  }
  $('#stf').onsubmit = async e => {
    e.preventDefault();
    const f = $('#stf');
    try {
      await upsert('store_settings', [{ key: 'min_instalment', value: Math.max(+f.min.value || 0, 20000) }, { key: 'min_instalment_cart', value: Math.max(+f.mincart.value || 0, 20000) }, { key: 'late_fee', value: +f.late.value }, ...dlvRows(f), { key: 'top_note', value: { on: f.tnon.checked, b: f.tnb.value.trim(), t: f.tnt.value.trim() } }, {
        key: 'no_instalment_cats',
        value: $$('#stf input[name=ni]:checked').map(c => c.value)
      }]);
      await upsert('interest_rates', [3, 6, 12, 18, 24].map(m => ({ tenure_months: m, markup_pct: +f['r' + m].value || 0 })));
      $('#sm').textContent = 'Saved. The site uses these settings straight away.'
    } catch (x) {
      $('#sm').textContent = 'Could not save.'
    }
  };
  // ---- Team and departments
  window.admDoc = async p => {
    const w = window.open('', '_blank');
    try {
      const r = await fetch(SUPA_URL + '/storage/v1/object/sign/vendor-docs/' + p, {
        method: 'POST',
        headers: {
          apikey: SUPA_KEY,
          Authorization: 'Bearer ' + sess.at,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ expiresIn: 300 })
      }), j = await r.json();
      w.location = SUPA_URL + '/storage/v1' + j.signedURL
    } catch (e) {
      w.close();
      toast('Could not open the file')
    }
  };
  window.admVen = async (u, dec) => {
    let n = null;
    if (dec == 'reject') {
      n = prompt('Reason for rejecting (the supplier will see this):');
      if (n === null) return
    }
    try {
      const r = await rpc('admin_review_vendor', { p_user: u, p_decision: dec, p_note: n });
      toast(dec == 'approve' ? 'Approved. Vendor ID ' + r : 'Rejected');
      loadV()
    } catch (x) {
      toast('Failed: ' + x.message.slice(0, 80))
    }
  };
  async function loadV() {
    try {
      APPS = await rest('vendor_applications?select=*&order=created_at.desc');
      const n = APPS.filter(a => a.status == 'pending').length;
      tabLabel('t', 'Team' + (n ? ' (' + n + ')' : ''));
      $('#vlist').innerHTML = APPS.length ? APPS.map(a => `<div class="plc"><div class="sl"><span><b>${esc(a.business_name)}</b> · ${esc(a.owner_name)}</span><span class="chip ${a.status=='approved'?'ok':a.status=='rejected'?'rd':'am'}">${a.status=='approved'?'Verified '+esc(a.vendor_code):a.status=='rejected'?'Rejected':'Pending'}</span></div><div class="sl"><span>${esc(a.phone)} · ${esc(a.email)}</span><small>${dt(a.created_at)}</small></div><p class="note">${esc(a.address)}, ${esc(a.city_state)}${a.business_type?' · '+esc(a.business_type):''}${a.cac_number?' · CAC '+esc(a.cac_number):''}${a.years_in_business!=null?' · '+a.years_in_business+' yrs':''}</p><p class="note"><b>Sells:</b> ${Object.entries(a.categories||{}).map(([m,s])=>esc(m)+' ('+s.map(esc).join(', ')+')').join('; ')}${a.other_products?'<br><b>Other:</b> '+esc(a.other_products):''}</p><details><summary>Bank details and documents</summary><p class="note">${esc(a.bank_name)} · ${esc(a.account_name)} · ${esc(a.account_number)}</p><div class="row">${Object.entries(a.docs||{}).map(([k,p])=>`<button class="btn ghost" onclick="admDoc('${esc(p)}')">View ${k=='id'?'ID':k=='photo'?'passport photo':'CAC certificate'}</button>`).join('')}</div><p class="note">Signed: ${esc(a.signed_name)}, ${dt(a.signed_at)}</p></details>${a.status=='pending'?`<div class="row"><button class="btn" onclick="admVen('${a.user_id}','approve')">Verify (assign Vendor ID)</button><button class="btn ghost" onclick="admVen('${a.user_id}','reject')">Reject</button></div>`:''}</div>`).join('') : '<p class="note">No supplier forms yet.</p>'
    } catch (e) {
      $('#vlist').innerHTML = '<p class="note">Could not load.</p>'
    }
  }
  $('#tt').innerHTML = `<h2>Departments</h2><p class="note">A department is a title with an access level. <b>Management</b> departments (for example General Manager) open this admin console. <b>Supplier</b> departments open the supplier portal.</p><form id="df" class="af2"><div class="g2"><label>New department name*<input id="dn" required placeholder="e.g. General Manager"></label><label>Access level<select id="dl"><option value="management">Management (admin console)</option><option value="supplier">Supplier (supplier portal)</option></select></label></div><button class="btn">Add department</button><p id="dm" class="note"></p></form><div id="dlist"></div><h2>Add a team member or supplier</h2><form id="sf2" class="af2"><p class="note">They must already have an account on the website. After you add them, they log in and are taken to their area automatically.</p><div class="g2"><label>Email*<input id="se" type="email" required></label><label>Department*<select id="sd" required></select></label></div><button class="btn">Add</button><p id="sm2" class="note"></p></form><h2>Team</h2><div id="slist"></div><h2 id="vh">Supplier forms</h2><div id="vlist"></div>`;
  let DEP = [];
  window.admDelD = async id => {
    if (!confirm('Delete this department?')) return;
    try {
      await rpc('admin_delete_department', { p_id: id });
      loadT()
    } catch (x) {
      toast(x.message.match(/"message":"([^"]+)"/)?.[1] || 'Could not delete', 4000)
    }
  };
  window.admSetD = async (u, d) => {
    try {
      const s = SM[u];
      await rpc('admin_add_staff', { p_email: s.email, p_dept: d });
      toast('Updated');
      loadT()
    } catch (x) {
      toast(x.message.match(/"message":"([^"]+)"/)?.[1] || 'Failed', 4000)
    }
  };
  window.admRmS = async u => {
    if (!confirm('Remove this person\'s access?')) return;
    try {
      await rpc('admin_remove_staff', { p_user: u });
      loadT()
    } catch (x) {
      toast(x.message.match(/"message":"([^"]+)"/)?.[1] || 'Failed', 4000)
    }
  };
  async function loadT() {
    try {
      DEP = await rest('departments?select=*&order=created_at');
      const r = await rpc('admin_list_staff', {});
      r.forEach(x => SM[x.user_id] = x);
      $('#dlist').innerHTML = `<table class="spec sch"><tr><th>Department</th><th>Access</th><th></th></tr>${DEP.map(d=>`<tr><td>${esc(d.name)}</td><td><span class="chip ${d.level=='management'?'ok':'bl'}">${d.level=='management'?'Management':'Supplier'}</span></td><td>${d.is_system?'':`<button class="btn ghost" onclick="admDelD('${d.id}')">Delete</button>`}</td></tr>`).join('')}</table>`;
      $('#sd').innerHTML = DEP.map(d => `<option value="${d.id}">${esc(d.name)} (${d.level})</option>`).join('');
      $('#slist').innerHTML = `<table class="spec sch"><tr><th>Email</th><th>Department</th><th></th></tr>${r.map(x=>`<tr><td>${esc(x.email)}${x.user_id==sess.user.id?' (you)':''}</td><td><select onchange="admSetD('${x.user_id}',this.value)">${x.department_id?'':'<option value="">No department</option>'}${DEP.map(d=>`<option value="${d.id}" ${d.id==x.department_id?'selected':''}>${esc(d.name)}</option>`).join('')}</select></td><td>${x.user_id==sess.user.id?'':`<button class="btn ghost" onclick="admRmS('${x.user_id}')">Remove</button>`}</td></tr>`).join('')}</table>`
    } catch (e) {
      $('#slist').innerHTML = '<p class="note">Could not load the team. Run the console SQL file.</p>'
    }
  }
  $('#df').onsubmit = async e => {
    e.preventDefault();
    try {
      await rpc('admin_save_department', {
        p_name: $('#dn').value.trim(),
        p_level: $('#dl').value
      });
      $('#dm').textContent = 'Added.';
      $('#df').reset();
      loadT()
    } catch (x) {
      $('#dm').textContent = 'Could not add.'
    }
  };
  $('#sf2').onsubmit = async e => {
    e.preventDefault();
    const m = t => $('#sm2').textContent = t;
    try {
      await rpc('admin_add_staff', {
        p_email: $('#se').value.trim(),
        p_dept: $('#sd').value
      });
      m('Added. They can log in now.');
      $('#sf2').reset();
      loadT()
    } catch (x) {
      m((x.message.match(/"message":"([^"]+)"/) || [])[1] || 'Could not add. Check the email.')
    }
  };

  // ---- Manage subcategories (management only): add, rename, reorder and remove. Saved for the whole site.
  if (MG) {
    let SC = ADM_CATS[0].name, W = [];
    const enc = encodeURIComponent, cnt = (cat, s) => PL.filter(d => d.category == cat && (d.sub_category || '') == s).length, smsg = t => $('#scm').textContent = t;
    const wload = () => {
      const c = ADM_CATS.find(x => x.name == SC);
      W = ((c && c.subs) || []).map(n => ({ orig: n, name: n, del: false, to: '' }));
      sdraw()
    };
    const sdraw = () => {
      $('#scl').innerHTML = W.map((w, i) => {
        const n = w.orig ? cnt(SC, w.orig) : 0;
        if (w.del) return `<div class="scr del"><span><s>${esc(w.name)}</s>${n?` · ${n} product${n>1?'s':''} will move to <select data-i="${i}">${'<option value="">No subcategory</option>'+W.filter(x=>!x.del&&x.name.trim()).map(x=>`<option value="${esc(x.name.trim())}" ${w.to==x.name.trim()?'selected':''}>${esc(x.name)}</option>`).join('')}</select>`:''}</span><button type="button" class="btn s ghost" data-undo="${i}">Undo</button></div>`;
        return `<div class="scr"><div class="mv"><button type="button" data-up="${i}" aria-label="Move up" ${i?'':'disabled'}>↑</button><button type="button" data-dn="${i}" aria-label="Move down" ${i<W.length-1?'':'disabled'}>↓</button></div><input data-i="${i}" value="${esc(w.name)}" maxlength="60" aria-label="Subcategory name"><small>${n} item${n==1?'':'s'}</small><button type="button" class="btn s ghost" data-rm="${i}" aria-label="Remove ${esc(w.name)}">✕</button></div>`
      }).join('') || '<p class="note">No subcategories yet. Add the first one below.</p>'
    };
    $('#ts').insertAdjacentHTML('beforeend', `<details class="af2 scbox" id="scbox"><summary>Manage subcategories</summary><p class="note">Pick a main category, then add, rename, reorder or remove its subcategories. Changes show in the shop menu, the category pages, the shop filter, the AI listing and the product form. Renaming a subcategory also renames it on every product that uses it.</p><label>Main category<select id="scc">${ADM_CATS.map(c=>`<option>${esc(c.name)}</option>`).join('')}</select></label><div id="scl"></div><div class="scadd"><input id="scn" placeholder="New subcategory name" maxlength="60"><button type="button" class="btn ghost" id="sca">Add</button></div><div class="row"><button type="button" class="btn" id="scs">Save subcategories</button><button type="button" class="btn ghost" id="scd">Discard changes</button></div><p id="scm" class="note"></p></details>`);
    $('#scc').onchange = e => { SC = e.target.value; smsg(''); wload() };
    $('#scd').onclick = () => { smsg(''); wload() };

    // ---- Manage main categories (management only): add your own, hide any from the menus, rename or delete your own.
    $('#scbox').insertAdjacentHTML('beforebegin', `<details class="af2 scbox" id="mcbox"><summary>Manage main categories</summary><p class="note">Add your own main categories. Built-in categories have their own pages, so they can be hidden from the menus but not renamed or deleted. Categories you add can be renamed or deleted. Their products appear in the shop under the category name. Add subcategories for a new category in "Manage subcategories" below.</p><div id="mcl"></div><div class="scadd"><input id="mcn" placeholder="New main category name" maxlength="40"><button type="button" class="btn ghost" id="mca">Add</button></div><p class="note" id="mcm" role="status"></p></details>`);
    const mcmsg = x => $('#mcm').textContent = x;
    const catSave = async () => {
      const map = admCatMap();
      await upsert('store_settings', [{ key: 'category_tree', value: map }]);
      try { localStorage.setItem('vvct', JSON.stringify(map)) } catch (x) {}
    };
    const mdraw = () => {
      $('#mcl').innerHTML = ADM_CATS.map((c, i) => {
        const n = PL.filter(d => d.category == c.name).length, hid = admMeta.hidden.includes(c.name);
        return `<div class="scr"><input data-mi="${i}" value="${esc(c.name)}" maxlength="40" ${c.custom ? '' : 'disabled'} aria-label="Main category name"><small>${n} item${n == 1 ? '' : 's'} · ${c.custom ? 'yours' : 'built-in'}${hid ? ' · hidden from menus' : ''}</small>${c.custom ? `<button type="button" class="btn s ghost" data-mr="${i}">Rename</button>` : ''}<button type="button" class="btn s ghost" data-mh="${i}">${hid ? 'Show' : 'Hide'}</button>${c.custom ? `<button type="button" class="btn s ghost" data-md="${i}">Delete</button>` : ''}</div>`
      }).join('')
    };
    const catRefresh = pick => {
      admFillCats();
      subs();
      const keep = pick || SC;
      $('#scc').innerHTML = ADM_CATS.map(c => `<option>${esc(c.name)}</option>`).join('');
      SC = ADM_CATS.some(c => c.name == keep) ? keep : ADM_CATS[0].name;
      $('#scc').value = SC;
      mdraw();
      wload()
    };
    mdraw();
    window.__mcRedraw = mdraw;
    $('#mca').onclick = async () => {
      const nn = $('#mcn').value.trim().replace(/\s+/g, ' ');
      if (nn.length < 2) return mcmsg('Type the category name (at least 2 letters).');
      if (nn.slice(0, 2) == '__') return mcmsg('That name cannot be used.');
      if (ADM_CATS.some(c => c.name.toLowerCase() == nn.toLowerCase())) return mcmsg('That name is already used.');
      ADM_CATS.push({ name: nn, subs: [], custom: true });
      try {
        mcmsg('Saving...');
        await catSave();
        $('#mcn').value = '';
        catRefresh(nn);
        mcmsg('Added "' + nn + '". It is now in the product form and the shop menus. Add its subcategories below.')
      } catch (x) {
        ADM_CATS.pop();
        mcmsg('Could not save. Check your connection and try again. ' + String(x.message || '').slice(0, 120))
      }
    };
    $('#mcl').onclick = async e => {
      const b = e.target.closest('button');
      if (!b) return;
      const at = k => b.dataset[k] != null ? ADM_CATS[+b.dataset[k]] : null;
      try {
        if (b.dataset.mh != null) {
          const c = at('mh'), i = admMeta.hidden.indexOf(c.name);
          if (i > -1) admMeta.hidden.splice(i, 1); else admMeta.hidden.push(c.name);
          mcmsg('Saving...');
          await catSave();
          catRefresh();
          mcmsg(i > -1 ? c.name + ' is showing in the menus again.' : c.name + ' is hidden from the menus. Its products still show in the shop.')
        } else if (b.dataset.mr != null) {
          const c = at('mr'), nn = $('#mcl').querySelector('input[data-mi="' + b.dataset.mr + '"]').value.trim().replace(/\s+/g, ' ');
          if (nn.length < 2 || nn == c.name) return mcmsg('Type the new name in the box first.');
          if (nn.slice(0, 2) == '__' || ADM_CATS.some(x => x != c && x.name.toLowerCase() == nn.toLowerCase())) return mcmsg('That name cannot be used.');
          if (!confirm('Rename "' + c.name + '" to "' + nn + '"? Its products move to the new name.')) return;
          mcmsg('Renaming...');
          const old = c.name;
          if (PL.some(d => d.category == old)) await rest('products?category=eq.' + enc(old), { method: 'PATCH', body: JSON.stringify({ category: nn }) });
          PL.forEach(d => { if (d.category == old) d.category = nn });
          c.name = nn;
          admMeta.hidden = admMeta.hidden.map(h => h == old ? nn : h);
          await catSave();
          catRefresh(SC == old ? nn : SC);
          mcmsg('Renamed to "' + nn + '".')
        } else if (b.dataset.md != null) {
          const c = at('md'), n = PL.filter(d => d.category == c.name).length, others = ADM_CATS.filter(x => x != c);
          let to = null;
          if (n) {
            const a = prompt('"' + c.name + '" has ' + n + ' product' + (n > 1 ? 's' : '') + '. Type the name of the category to move them to:\n' + others.map(x => x.name).join(', '));
            if (a == null) return;
            to = (others.find(x => x.name.toLowerCase() == a.trim().toLowerCase()) || {}).name;
            if (!to) return mcmsg('Nothing was deleted. That category name does not exist.')
          } else if (!confirm('Delete "' + c.name + '"?')) return;
          mcmsg('Deleting...');
          if (n) {
            await rest('products?category=eq.' + enc(c.name), { method: 'PATCH', body: JSON.stringify({ category: to, sub_category: '' }) });
            PL.forEach(d => { if (d.category == c.name) { d.category = to; d.sub_category = '' } })
          }
          const gone = c.name;
          ADM_CATS.splice(ADM_CATS.indexOf(c), 1);
          admMeta.hidden = admMeta.hidden.filter(h => h != gone);
          await catSave();
          catRefresh();
          mcmsg('Deleted "' + gone + '".' + (n ? ' Its products moved to "' + to + '".' : ''))
        }
      } catch (x) {
        mcmsg('Could not save. Check your connection and try again. ' + String(x.message || '').slice(0, 120));
        catRefresh()
      }
    };
    const add = () => {
      const v = $('#scn').value.trim();
      if (!v) return;
      if (W.some(w => !w.del && w.name.trim().toLowerCase() == v.toLowerCase())) return smsg('That subcategory is already in the list.');
      W.push({ orig: '', name: v, del: false, to: '' });
      $('#scn').value = '';
      smsg('');
      sdraw()
    };
    $('#sca').onclick = add;
    $('#scn').onkeydown = e => { if (e.key == 'Enter') { e.preventDefault(); add() } };
    $('#scl').addEventListener('input', e => { const i = e.target.dataset.i; if (i !== undefined && e.target.tagName == 'INPUT') W[+i].name = e.target.value });
    $('#scl').addEventListener('change', e => { if (e.target.tagName == 'SELECT') W[+e.target.dataset.i].to = e.target.value });
    $('#scl').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      const d = b.dataset, mv = (i, j) => { [W[i], W[j]] = [W[j], W[i]]; sdraw() };
      if (d.up !== undefined) mv(+d.up, +d.up - 1);
      else if (d.dn !== undefined) mv(+d.dn, +d.dn + 1);
      else if (d.rm !== undefined) {
        const w = W[+d.rm];
        if (w.orig) { w.del = true; w.to = ''; sdraw() } else { W.splice(+d.rm, 1); sdraw() }
      } else if (d.undo !== undefined) { W[+d.undo].del = false; sdraw() }
    });
    $('#scs').onclick = async () => {
      const live = W.filter(w => !w.del), names = live.map(w => w.name.trim());
      if (names.some(n => !n)) return smsg('A subcategory name cannot be empty.');
      if (new Set(names.map(n => n.toLowerCase())).size != names.length) return smsg('Two subcategories have the same name.');
      const go = $('#scs');
      go.disabled = true;
      smsg('Saving…');
      try {
        await ensureSess();
        const mvP = async (from, to) => {
          await rest('products?category=eq.' + enc(SC) + '&sub_category=eq.' + enc(from), { method: 'PATCH', body: JSON.stringify({ sub_category: to }) });
          PL.forEach(d => { if (d.category == SC && d.sub_category == from) d.sub_category = to })
        };
        for (const w of W) {
          if (!w.orig) continue;
          if (w.del && cnt(SC, w.orig)) await mvP(w.orig, w.to || '');
          else if (!w.del && w.name.trim() != w.orig) await mvP(w.orig, w.name.trim())
        }
        const map = admCatMap(SC, names);
        await upsert('store_settings', [{ key: 'category_tree', value: map }]);
        ADM_CATS.find(c => c.name == SC).subs = names;
        try { localStorage.setItem('vvct', JSON.stringify(map)) } catch (x) {}
        const cur = pf.sub.value;
        subs();
        if (names.includes(cur)) pf.sub.value = cur;
        smsg('Saved. The shop menus and filters show the new list now.');
        wload()
      } catch (x) {
        smsg('Could not save. Check your connection and try again. ' + String(x.message || '').slice(0, 120))
      }
      go.disabled = false
    };
    wload()
  }

  // ---- Prices: search every product and fix its price. Saved prices show on the site straight away.
  let PQ = '', PC = '', PPG = 1;
  const PE = {};
  $('#tx').innerHTML = `<h2 class="nd-h">Prices</h2><p class="note">Search any product and change its price. A saved price shows on the site straight away. Installation prices are separate: they only show on items marked as needing installation.</p><div class="pxbar"><input id="pxq" type="search" placeholder="Search by name, brand, product ID or category" autocomplete="off"><select id="pxc"><option value="">All categories</option>${cats.map(c=>`<option>${esc(c.name)}</option>`).join('')}</select></div><p id="pxs" class="note"></p><div id="pxl"></div><div class="row"><button type="button" class="btn ghost" id="pxm" hidden>Show more</button><button type="button" class="btn" id="pxa" hidden>Save all changes</button></div><p id="pxmsg" class="note"></p>`;
  const pxRows = () => {
    const q = PQ.trim().toLowerCase();
    return PL.filter(d => (!PC || d.category == PC) && (!q || [d.name, d.id, d.brand, d.category, d.sub_category].some(x => String(x || '').toLowerCase().includes(q))))
  };
  const pxDraw = () => {
    const R = pxRows(), shown = R.slice(0, PPG * 40), nc = Object.keys(PE).length;
    $('#pxs').textContent = R.length + ' of ' + PL.length + ' products' + (nc ? ' · ' + nc + ' unsaved change' + (nc > 1 ? 's' : '') : '');
    $('#pxm').hidden = R.length <= shown.length;
    $('#pxa').hidden = !nc;
    $('#pxa').textContent = 'Save all changes (' + nc + ')';
    $('#pxl').innerHTML = shown.length ? `<div style="overflow-x:auto"><table class="spec sch pxt"><tr><th>Product</th><th>Price now</th><th>New price (₦)</th><th>Needs installation</th><th>Installation (₦)</th><th>Installer share (₦)</th><th></th></tr>${shown.map(d=>{
      const e = PE[d.id] || {}, req = e.req !== undefined ? e.req : !!d.requires_install, v = (k, cur) => esc(e[k] !== undefined ? e[k] : (cur || ''));
      return `<tr data-id="${esc(d.id)}" class="${PE[d.id]?'chg':''}"><td>${(d.image_paths||[])[0]?`<img class="th2" src="${pubU('product-images',d.image_paths[0])}" alt="">`:''}<b>${esc(d.name)}</b><br><small>${esc(d.category)} · ${esc(d.id)}</small></td><td>${naira(d.price)}</td><td><input class="pxi" data-k="price" inputmode="decimal" value="${v('price',d.price)}" aria-label="New price for ${esc(d.name)}"></td><td><input type="checkbox" data-k="req" ${req?'checked':''} aria-label="Needs installation"></td><td><input class="pxi" data-k="fee" inputmode="decimal" value="${v('fee',d.install_fee)}" ${req?'':'disabled'} aria-label="Installation price"></td><td><input class="pxi" data-k="pay" inputmode="decimal" value="${v('pay',d.installer_payout)}" ${req?'':'disabled'} aria-label="Installer share"></td><td><button type="button" class="btn s" data-save="${esc(d.id)}" ${PE[d.id]?'':'disabled'}>Save</button></td></tr>`
    }).join('')}</table></div>` : '<p class="note">No product matches your search.</p>'
  };
  window.pxDraw = pxDraw;
  const pxSave = async ids => {
    const msg = t => $('#pxmsg').textContent = t;
    let ok = 0;
    for (const id of ids) {
      const d = PL.find(x => x.id == id), e = PE[id];
      if (!d || !e) continue;
      const body = {};
      if (e.price !== undefined && e.price !== String(d.price)) {
        const v = parsePrice(e.price);
        if (!v) return msg('Enter a valid price for ' + d.name + ', for example 30,000.');
        body.price = v
      }
      if (e.req !== undefined) body.requires_install = e.req;
      if (e.fee !== undefined) body.install_fee = parsePrice(e.fee) || 0;
      if (e.pay !== undefined) body.installer_payout = parsePrice(e.pay) || 0;
      const req = body.requires_install !== undefined ? body.requires_install : d.requires_install, fee = body.install_fee !== undefined ? body.install_fee : (+d.install_fee || 0), pay = body.installer_payout !== undefined ? body.installer_payout : (+d.installer_payout || 0);
      if (req && !fee) return msg('Type the installation price for ' + d.name + '.');
      if (pay > fee) return msg('The installer share cannot be more than the installation price (' + d.name + ').');
      try {
        await ensureSess();
        if (Object.keys(body).length) await rest('products?id=eq.' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify(body) });
        Object.assign(d, body);
        delete PE[id];
        ok++
      } catch (x) {
        return msg(/install/.test(x.message) ? 'Run sql/delivery-installation.sql in Supabase to save installation prices.' : 'Could not save ' + d.name + '. Try again.')
      }
    }
    msg(ok ? 'Saved ' + ok + ' product' + (ok > 1 ? 's' : '') + '. The site shows the new prices now.' : '');
    pxDraw()
  };
  $('#pxq').oninput = e => { PQ = e.target.value; PPG = 1; pxDraw() };
  $('#pxc').onchange = e => { PC = e.target.value; PPG = 1; pxDraw() };
  $('#pxm').onclick = () => { PPG++; pxDraw() };
  $('#pxa').onclick = () => pxSave(Object.keys(PE));
  $('#pxl').addEventListener('input', e => {
    const t = e.target, tr = t.closest('tr[data-id]');
    if (!tr || !t.dataset.k) return;
    const id = tr.dataset.id;
    PE[id] = PE[id] || {};
    PE[id][t.dataset.k] = t.type == 'checkbox' ? t.checked : t.value;
    if (t.type == 'checkbox') { pxDraw(); return }
    tr.classList.add('chg');
    tr.querySelector('[data-save]').disabled = false;
    const nc = Object.keys(PE).length;
    $('#pxa').hidden = false;
    $('#pxa').textContent = 'Save all changes (' + nc + ')';
    $('#pxs').textContent = pxRows().length + ' of ' + PL.length + ' products · ' + nc + ' unsaved change' + (nc > 1 ? 's' : '')
  });
  $('#pxl').addEventListener('change', e => { if (e.target.type == 'checkbox') pxDraw() });
  $('#pxl').addEventListener('click', e => { const b = e.target.closest('[data-save]'); if (b) pxSave([b.dataset.save]) });
  $$('.tabs3 button').filter(b => b.dataset.t == 'x').forEach(b => b.addEventListener('click', pxDraw));

  // ---- Installations: what customers paid for installation, the installer's share and ValueVille's share
  let INSX = [];
  window.admInsPaid = async id => {
    try {
      await ensureSess();
      await rest('order_extras?id=eq.' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify({ installer_paid: true, installer_paid_at: new Date().toISOString() }) });
      toast('Marked as paid to the installer');
      loadI()
    } catch (x) { toast('Could not update. Try again.') }
  };
  async function loadI() {
    try {
      INSX = await rest('order_extras?select=*&install_total=gt.0&order=created_at.desc&limit=500');
      const sm = k => INSX.reduce((t, x) => t + (+x[k] || 0), 0), owed = INSX.filter(x => !x.installer_paid).reduce((t, x) => t + (+x.installer_total || 0), 0), cards = [['Installation jobs', INSX.length], ['Paid by customers', naira(sm('install_total'))], ['Installer share', naira(sm('installer_total'))], ['ValueVille income', naira(sm('install_total') - sm('installer_total'))], ['Still owed to installers', naira(owed)]];
      $('#ti').innerHTML = `<h2 class="nd-h">Installations</h2><div class="nd-grid">${cards.map(([a,b],k)=>`<div class="nd-card${k%4==1||k%4==2?' tint':''}"><span>${a}</span><b class="${typeof b=='string'?'sm':''}">${b}</b></div>`).join('')}</div>${INSX.length?`<div style="overflow-x:auto"><table class="spec sch"><tr><th>Order</th><th>Date</th><th>Items</th><th>Customer paid</th><th>Installer share</th><th>ValueVille</th><th>Installer</th></tr>${INSX.map(x=>`<tr><td><b>${esc(x.code||x.reference||'')}</b><br><small>${esc(x.area||'')}</small></td><td>${D(x.created_at)}</td><td>${(x.install_lines||[]).map(l=>esc(l.name)+' ×'+l.qty).join('<br>')}</td><td>${naira(x.install_total)}</td><td>${naira(x.installer_total)}</td><td>${naira(x.install_total-x.installer_total)}</td><td>${x.installer_paid?'<span class="chip ok">Paid</span>':`<button type="button" class="btn s" onclick="admInsPaid('${esc(x.id)}')">Mark as paid</button>`}</td></tr>`).join('')}</table></div>`:'<p class="note">No installation orders yet. They appear here when a customer adds installation at checkout.</p>'}`;
      tabCount('i', 'Installations', INSX.length)
    } catch (e) {
      $('#ti').innerHTML = '<h2 class="nd-h">Installations</h2><p class="note">Could not load installations. Run sql/delivery-installation.sql in Supabase once.</p>'
    }
  }
  await loadT();
  await loadV();
  await loadP();
  pxDraw();
  loadI();
  loadD();
  loadC();
  loadO();
  loadH();
  loadU();
  loadW();
  loadN();
  loadA();
  loadS()
})();
