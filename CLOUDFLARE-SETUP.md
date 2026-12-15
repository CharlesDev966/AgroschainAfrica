# Cloudflare setup (AI upload + WhatsApp previews)

The site is static HTML. These parts run on Cloudflare Pages Functions (the `functions/` folder):

| Path | What it does |
|---|---|
| `functions/api/ai-product.js` | Admin > "Quick add with AI". Reads photos and writes the listing, using Groq. |
| `functions/api/ai-image.js` | Admin > "Clean up photos". Makes white-background studio pictures, using Google Gemini. |
| `functions/_middleware.js` | Puts each product's name, price, text and photo into the Open Graph tags of `/product?id=...`, so WhatsApp shows a real preview. Also points `og:image`, `og:url` and canonical at the address the page is opened on. |
| `_routes.json` | Skips css, js and images, so only pages and `/api/*` run the functions. |

## 1. Deploy from GitHub
Cloudflare dashboard > Workers & Pages > your project > Settings. The project must be connected to this GitHub repo.
Build command: leave empty. Output directory: `/` (the repo root). Pages finds `functions/` by itself.

## 2. Add the secrets
Settings > Variables and Secrets > Add (type **Secret**, for Production and Preview):

| Name | Needed for | Where to get it |
|---|---|---|
| `GROQ_API_KEY` | Quick add with AI | console.groq.com > API Keys |
| `GEMINI_API_KEY` | Clean up photos | aistudio.google.com > Get API key |

Optional variables: `GROQ_MODEL` (default `meta-llama/llama-4-scout-17b-16e-instruct`, a Groq model that can read photos), `GEMINI_IMAGE_MODEL` (default `gemini-2.5-flash-image`), `SUPABASE_URL`, `SUPABASE_ANON_KEY` (default to the values in `js/app.js`).
After adding a secret, redeploy (Deployments > Retry deployment) so it takes effect.

## 3. Check it works
- Open `https://YOUR-DOMAIN/api/ai-product` in a browser. You should see `{"error":"Use POST."}`. If you see a web page instead, the functions are not deployed.
- Admin > Add a product > Quick add with AI.
- WhatsApp: paste `https://YOUR-DOMAIN/product?id=SOME-PRODUCT-ID`. For a new link the preview appears in a few seconds. WhatsApp keeps old previews, so test with a product link you have not shared before.
  Photos under about 300 KB preview most reliably.

## Categories
Admin > Manage main categories lets management add main categories, hide any from the menus, and rename or delete the ones they added. Built-in categories have their own pages (`/electronics` and so on), so they can be hidden but not renamed. Sub-categories are edited in Manage subcategories as before. Everything is saved in the `store_settings` table, row `category_tree` (extra keys `__extra` and `__hidden`).
