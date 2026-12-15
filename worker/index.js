// Entry point for the Cloudflare Worker "agrowflow" (see wrangler.jsonc).
// It reuses the same code as the Pages Functions in /functions, so both hosts behave alike.
import * as aiProduct from '../functions/api/ai-product.js';
import * as aiImage from '../functions/api/ai-image.js';
import { onRequest as pageMiddleware } from '../functions/_middleware.js';

const ROUTES = { '/api/ai-product': aiProduct, '/api/ai-image': aiImage };

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const api = ROUTES[pathname];
    if (api) return request.method === 'POST' ? api.onRequestPost({ request, env }) : api.onRequest({ request, env });
    if (pathname.startsWith('/api/')) {
      return new Response(JSON.stringify({ error: 'Not found.' }), { status: 404, headers: { 'Content-Type': 'application/json' } });
    }
    // Pages: serve the file, then add the correct Open Graph tags (for /product?id=...) and fix addresses.
    return pageMiddleware({ request, env, next: () => env.ASSETS.fetch(request) });
  }
};
