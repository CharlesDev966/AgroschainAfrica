// POST /api/ai-image  (Cloudflare Pages Function)
// Used by Admin > "Clean up photos". Takes the supplier's photos and returns ONE clean
// studio picture (white background) of the same product in the requested view.
//
// Needs one secret in Cloudflare: GEMINI_API_KEY   (Google AI Studio key)
// Optional variable: GEMINI_IMAGE_MODEL (default below; change it if Google renames the model)
import { json, getUser, readJson, cleanImages } from '../../cf/shared.js';

const DEFAULT_MODEL = 'gemini-2.5-flash-image';
const VIEWS = {
  front: 'straight-on front view',
  back: 'back view (show the rear of the product)',
  side: 'side view, turned 90 degrees',
  angle: 'three-quarter angled view from slightly above'
};

export async function onRequestPost({ request, env }) {
  try {
    const user = await getUser(request, env);
    if (!user) return json({ error: 'Please sign in again, then try once more.' }, 401);
    if (!(env.GEMINI_API_KEY || env.GOOGLE_API_KEY)) return json({ error: 'Photo clean-up is not set up yet. Add the GEMINI_API_KEY secret in Cloudflare.' }, 503);

    const body = await readJson(request);
    const images = cleanImages(body.images, 2);
    const view = VIEWS[body.view] ? body.view : 'front';
    if (!images.length) return json({ error: 'Add at least one product photo.' }, 400);

    const prompt =
      'These photos show one product. Create a clean e-commerce studio photo of EXACTLY this same product: ' +
      VIEWS[view] + ', centred, on a pure white background, soft even lighting, light natural shadow under it. ' +
      'Keep the product identical: same shape, colours, materials, logos, printed text and proportions. ' +
      'Do not add, remove or restyle anything. No people, hands, props or extra text.';

    const parts = images.map(i => ({ inlineData: { mimeType: i.media_type, data: i.data } }));
    parts.push({ text: prompt });

    const model = env.GEMINI_IMAGE_MODEL || DEFAULT_MODEL;
    const r = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': (env.GEMINI_API_KEY || env.GOOGLE_API_KEY) },
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig: { responseModalities: ['IMAGE'] }
        })
      }
    );
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return json({ error: 'Photo AI error: ' + String((j.error && j.error.message) || r.status).slice(0, 160) }, 502);

    const out = ((j.candidates || [])[0] || {}).content;
    const img = out && (out.parts || []).map(p => p.inlineData || p.inline_data).find(Boolean);
    if (!img || !img.data) return json({ error: 'The photo AI did not return a picture. Try again.' }, 502);
    return json({ image: { media_type: img.mimeType || img.mime_type || 'image/png', data: img.data } });
  } catch (e) {
    return json({ error: e.message || 'Something went wrong.' }, e.status || 500);
  }
}

export const onRequest = () => json({ error: 'Use POST.' }, 405, { Allow: 'POST' });
