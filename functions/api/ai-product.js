// POST /api/ai-product  (Cloudflare Pages Function)
// Used by Admin > "Quick add with AI". Reads product photos and a short note, and returns
// the product name, category, sub-category, description, features, specs and SEO tags.
//
// Uses Groq (vision model). Needs one secret in Cloudflare: GROQ_API_KEY
// Optional variable: GROQ_MODEL (default below; change it if Groq retires the model)
import { json, getUser, readJson, cleanImages } from '../../cf/shared.js';

const DEFAULT_MODEL = 'meta-llama/llama-4-scout-17b-16e-instruct';

const SHAPE = `{
  "name": "clear product name with brand and size/model, max 90 characters",
  "brand": "brand name, or empty string if unknown",
  "category": "exactly one main category name from the list, or empty string",
  "sub_category": "exactly one sub-category of that category, or empty string",
  "short_description": "one sentence, max 160 characters",
  "description": "2 to 4 short sentences in simple English",
  "features": ["3 to 6 key features"],
  "specs": {"Spec name": "value, only facts that are visible or stated"},
  "tags": ["5 to 10 lowercase search tags"],
  "confidence": "high, medium or low"
}`;

const str = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
const arr = (v, n, m) => (Array.isArray(v) ? v : []).map(x => str(x, m)).filter(Boolean).slice(0, n);

export async function onRequestPost({ request, env }) {
  try {
    const user = await getUser(request, env);
    if (!user) return json({ error: 'Please sign in again, then try once more.' }, 401);
    const key = env.GROQ_API_KEY || env.GROQ_KEY;
    if (!key) return json({ error: 'The AI is not set up yet. Add the GROQ_API_KEY secret in Cloudflare.' }, 503);

    const body = await readJson(request);
    const images = cleanImages(body.images, 3);
    const text = str(body.text, 4000);
    const price = Number(body.price) || 0;
    if (!images.length && !text) return json({ error: 'Add at least one photo or a description.' }, 400);

    const cats = (Array.isArray(body.categories) ? body.categories : [])
      .map(c => ({ name: str(c && c.name, 80), subs: arr(c && c.subs, 60, 80) }))
      .filter(c => c.name)
      .slice(0, 60);

    const list = cats.map(c => '- ' + c.name + (c.subs.length ? ': ' + c.subs.join(' | ') : '')).join('\n');
    const prompt =
      'You write product listings for ValueVille Mall, an online shop in Uyo, Nigeria.\n' +
      'Look at the photos and the seller note, then reply with ONE JSON object and nothing else, in exactly this shape:\n' + SHAPE + '\n' +
      'Rules:\n' +
      '- Use simple English. Never invent specifications, sizes or brands you cannot see or read.\n' +
      '- If a fact is unknown, leave it out. Set confidence to low if you are unsure what the product is.\n' +
      '- Pick the category and sub-category ONLY from this list (copy the names exactly):\n' + list + '\n' +
      '- The price is ' + (price ? price + ' naira' : 'not given') + '. Do not mention the price in the text.\n' +
      (text ? '\nSeller note:\n' + text : '');

    const content = [{ type: 'text', text: prompt }];
    images.forEach(i => content.push({ type: 'image_url', image_url: { url: 'data:' + i.media_type + ';base64,' + i.data } }));

    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify({
        model: env.GROQ_MODEL || DEFAULT_MODEL,
        temperature: 0.2,
        max_tokens: 1500,
        response_format: { type: 'json_object' },
        messages: [{ role: 'user', content }]
      })
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const msg = (j.error && j.error.message) || 'The AI service refused the request.';
      return json({ error: 'AI error: ' + String(msg).slice(0, 160) }, 502);
    }
    let d = null;
    try {
      const raw = String(((j.choices || [])[0] || {}).message?.content || '').replace(/^```(?:json)?\s*|\s*```$/g, '').trim();
      d = JSON.parse(raw);
    } catch (e) {}
    if (!d || typeof d !== 'object') return json({ error: 'The AI did not return a listing. Please try again.' }, 502);

    // Keep only values that really exist in the shop's category list.
    const cat = cats.find(c => c.name.toLowerCase() === str(d.category, 80).toLowerCase());
    const sub = cat && cat.subs.find(s => s.toLowerCase() === str(d.sub_category, 80).toLowerCase());
    const specs = {};
    if (d.specs && typeof d.specs === 'object') {
      Object.entries(d.specs).slice(0, 20).forEach(([k, v]) => {
        const kk = str(k, 40), vv = str(v, 80);
        if (kk && vv) specs[kk] = vv;
      });
    }
    return json({
      product: {
        name: str(d.name, 90),
        brand: str(d.brand, 60),
        category: cat ? cat.name : '',
        sub_category: sub || '',
        short_description: str(d.short_description, 180),
        description: str(d.description, 900),
        features: arr(d.features, 8, 120),
        specs,
        tags: arr(d.tags, 12, 30).map(t => t.toLowerCase()),
        confidence: ['high', 'medium', 'low'].includes(d.confidence) ? d.confidence : 'medium'
      }
    });
  } catch (e) {
    return json({ error: e.message || 'Something went wrong.' }, e.status || 500);
  }
}

// Any other method (GET, etc.) gets a clear message instead of the site's HTML page.
export const onRequest = () => json({ error: 'Use POST.' }, 405, { Allow: 'POST' });
