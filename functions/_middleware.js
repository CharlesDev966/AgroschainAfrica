// Runs on every page request (see _routes.json for what is skipped).
//  1. /product?id=...  -> puts the product's own name, price, text and photo into the
//     Open Graph tags, so WhatsApp, Facebook, Telegram and X show a real preview.
//     (These apps do not run JavaScript, so the tags must be in the HTML we send.)
//  2. Every page -> og:image / og:url / canonical that point at the old Vercel or
//     valuevillemall.com address are switched to the address the page is opened on.
import { supa } from '../cf/shared.js';

const OLD_HOSTS = /^https?:\/\/(valuevillemall\.vercel\.app|valuevillemall\.com|www\.valuevillemall\.com)/i;
const naira = n => '₦' + Math.round(Number(n) || 0).toLocaleString('en-NG');
const clip = (s, n) => {
  s = String(s || '').replace(/\s+/g, ' ').trim();
  return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s;
};

async function loadProduct(id, env) {
  if (!id || id.length > 120) return null;
  const { url, key } = supa(env);
  const q = url + '/rest/v1/products?select=id,name,brand,price,short_description,description,image_paths,active' +
    '&id=eq.' + encodeURIComponent(id) + '&limit=1';
  const r = await fetch(q, {
    headers: { apikey: key, Authorization: 'Bearer ' + key },
    cf: { cacheTtl: 120, cacheEverything: true }
  });
  if (!r.ok) return null;
  const rows = await r.json().catch(() => []);
  const p = rows && rows[0];
  if (!p || p.active === false) return null;
  const path = (p.image_paths || [])[0];
  return {
    id: p.id,
    title: p.name + ' | ValueVille MALL',
    desc: clip((p.price ? naira(p.price) + ' · ' : '') + (p.short_description || p.description || 'Shop at ValueVille MALL, Uyo.'), 200),
    image: path ? url + '/storage/v1/object/public/product-images/' + path.split('/').map(encodeURIComponent).join('/') : ''
  };
}

export async function onRequest(context) {
  const { request, env } = context;
  const res = await context.next();
  try {
    if (request.method !== 'GET' || !(res.headers.get('content-type') || '').includes('text/html')) return res;

    const url = new URL(request.url), origin = url.origin;
    let prod = null;
    if (/^\/product\/?$/.test(url.pathname)) {
      try { prod = await loadProduct(url.searchParams.get('id'), env); } catch (e) {}
    }
    const pageUrl = prod ? origin + '/product?id=' + encodeURIComponent(prod.id) : origin + url.pathname;
    const fix = v => (v && OLD_HOSTS.test(v) ? v.replace(OLD_HOSTS, origin) : v);

    const meta = {
      'og:title': prod && prod.title, 'twitter:title': prod && prod.title,
      'og:description': prod && prod.desc, 'twitter:description': prod && prod.desc, 'description': prod && prod.desc,
      'og:image': prod && prod.image, 'twitter:image': prod && prod.image
    };
    const dropImageSize = !!(prod && prod.image);   // product photos are not 1200x630, so drop the logo's size tags
    const seen = {};

    let rw = new HTMLRewriter()
      .on('title', { element(el) { if (prod) el.setInnerContent(prod.title); } })
      .on('meta', {
        element(el) {
          const k = el.getAttribute('property') || el.getAttribute('name');
          if (!k) return;
          if (dropImageSize && /^og:image:(width|height|type|alt)$/.test(k)) return el.remove();
          if (meta[k]) { el.setAttribute('content', meta[k]); seen[k] = 1; return; }
          if (k === 'og:url') { el.setAttribute('content', pageUrl); seen[k] = 1; return; }
          const c = el.getAttribute('content');
          if (c && /^og:image$|^twitter:image$/.test(k)) el.setAttribute('content', fix(c));
        }
      })
      .on('link[rel="canonical"]', {
        element(el) { el.setAttribute('href', prod ? pageUrl : fix(el.getAttribute('href'))); }
      })
      .on('head', {
        element(el) {
          // At the end of <head>, add any tag the page did not already have.
          el.onEndTag(end => {
            const esc = v => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
            let html = '';
            const add = (k, v, attr) => { if (v && !seen[k]) html += '<meta ' + (attr || 'property') + '="' + k + '" content="' + esc(v) + '">'; };
            if (prod) {
              Object.keys(meta).forEach(k => add(k, meta[k], (k === 'description' || k.indexOf('twitter:') === 0) ? 'name' : 'property'));
            }
            add('og:url', pageUrl);
            if (html) end.before(html, { html: true });
          });
        }
      });

    const out = new Response(rw.transform(res).body, res);
    out.headers.set('Cache-Control', prod ? 'public, max-age=300' : (res.headers.get('Cache-Control') || 'public, max-age=0, must-revalidate'));
    return out;
  } catch (e) {
    return res;
  }
}
