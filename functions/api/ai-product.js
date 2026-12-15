// POST /api/ai-product  (Cloudflare Pages Function)
// Used by Admin > "Quick add with AI". Reads product photos and a short note, and returns
// the product name, category, sub-category, description, features, specs and SEO tags.
//
// Needs one secret in Cloudflare: ANTHROPIC_API_KEY
// Optional variable: ANTHROPIC_MODEL (default below)
import { json, getUser, readJson, cleanImages } from '../../cf/shared.js';

const DEFAULT_MODEL = 'claude-haiku-5-5';

const TOOL = {
  name: 'save_product',
  description: 'Save the product listing.',
  input_schema: {
    type: 'object',
    properties: {
      name: { type: 'string', description: 'Clear product name with brand and size/model, max 90 characters' },
      brand: { type: 'string', description: 'Brand name, or empty if unknown' },
      category: { type: 'string', description: 'Exactly one of the main category names given, or empty if none fits' },
      sub_category: { type: 'string', description: 'Exactly one of the sub-categories of the chosen category, or empty' },
      short_description: { type: 'string', description: 'One sentence, max 160 characters' },
      description: { type: 'string', description: '2 to 4 short sentences in simple English' },
      features: { type: 'array', items: { type: 'string' }, description: '3 to 6 key features' },
      specs: { type: 'object', additionalProperties: { type: 'string' }, description: 'Specifications as name: value. Only facts that are visible or stated.' },
      tags: { type: 'array', items: { type: 'string' }, description: '5 to 10 lowercase search tags' },
      confidence: { type: 'string', enum: ['high', 'medium', 'low'] }
    },
    required: ['name', 'category', 'sub_category', 'short_description', 'description', 'features', 'specs', 'tags', 'confidence']
  }
};

const str = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
const arr = (v, n, m) => (Array.isArray(v) ? v : []).map(x => str(x, m)).filter(Boolean).slice(0, n);

export async function onRequestPost({ request, env }) {
  try {
    const user = await getUser(request, env);
    if (!user) return json({ error: 'Please sign in again, then try once more.' }, 401);
    if (!env.ANTHROPIC_API_KEY) return json({ error: 'The AI is not set up yet. Add the ANTHROPIC_API_KEY secret in Cloudflare.' }, 503);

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
      'Look at the photos and the seller note, then call save_product.\n' +
      'Rules:\n' +
      '- Use simple English. Never invent specifications, sizes or brands you cannot see or read.\n' +
      '- If a fact is unknown, leave it out. Set confidence to low if you are unsure what the product is.\n' +
      '- Pick the category and sub-category ONLY from this list (copy the names exactly):\n' + list + '\n' +
      '- The price is ' + (price ? price + ' naira' : 'not given') + '. Do not mention the price in the text.\n' +
      (text ? '\nSeller note:\n' + text : '');

    const content = images.map(i => ({ type: 'image', source: { type: 'base64', media_type: i.media_type, data: i.data } }));
    content.push({ type: 'text', text: prompt });

    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: env.ANTHROPIC_MODEL || DEFAULT_MODEL,
        max_tokens: 1500,
        tools: [TOOL],
        tool_choice: { type: 'tool', name: 'save_product' },
        messages: [{ role: 'user', content }]
      })
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const msg = (j.error && j.error.message) || 'The AI service refused the request.';
      return json({ error: 'AI error: ' + msg.slice(0, 160) }, 502);
    }
    const use = (j.content || []).find(b => b.type === 'tool_use');
    const d = use && use.input;
    if (!d) return json({ error: 'The AI did not return a listing. Please try again.' }, 502);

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
