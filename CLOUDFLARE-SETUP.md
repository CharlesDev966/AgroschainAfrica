# Cloudflare setup (AI upload + WhatsApp previews)

The site is static HTML. These parts run on Cloudflare Pages Functions (the `functions/` folder):

| Path | What it does |
|---|---|
| `functions/api/ai-product.js` | Admin > "Quick add with AI". Reads photos and writes the listing, using Groq. |
| `functions/api/ai-image.js` | Admin > "Clean up photos". Makes white-background studio pictures, using Google Gemini. |
| `functions/_middleware.js` | Puts each product's name, price, text and photo into the Open Graph tags of `/product?id=...`, so WhatsApp shows a real preview. Also points `og:image`, `og:url` and canonical at the address the page is opened on. |
| `_routes.json` | Cloudflare Pages only: skips css, js and images. (On the Worker this is in `wrangler.jsonc`.) |

## 1. How it is deployed
The project `agrowflow` is a Cloudflare **Worker with static assets**, not a Pages project.
`wrangler.jsonc` tells Cloudflare to serve this folder as the website and to run `worker/index.js` for pages and `/api/*`.
`worker/index.js` reuses the code in `functions/` (so the same code also works on Cloudflare Pages).
`.assetsignore` keeps the code files (`worker/`, `functions/`, `cf/`) from being published as public files.
Every push to `main` deploys by itself. No build command is needed. The deploy command should be `npx wrangler deploy` (the default).

## 2. Add the secrets
Workers & Pages > agrowflow > Settings > Variables and secrets > Add (type **Secret**):

| Name | Needed for | Where to get it |
|---|---|---|
| `GROQ_API_KEY` | Quick add with AI | console.groq.com > API Keys |
| `GEMINI_API_KEY` | Clean up photos | aistudio.google.com > Get API key |

Optional variables: `GROQ_MODEL` (default `meta-llama/llama-4-scout-17b-16e-instruct`, a Groq model that can read photos), `GEMINI_IMAGE_MODEL` (default `gemini-2.5-flash-image`), `SUPABASE_URL`, `SUPABASE_ANON_KEY` (default to the values in `js/app.js`).
This section stays locked ("Variables cannot be added to a Worker that only has static assets") until the first deploy with `wrangler.jsonc` succeeds. Saving a secret redeploys the Worker by itself.

## 3. Check it works
- Open `https://YOUR-DOMAIN/api/ai-product` in a browser. You should see `{"error":"Use POST."}`. If you see a web page instead, the functions are not deployed.
- Admin > Add a product > Quick add with AI.
- WhatsApp: paste `https://YOUR-DOMAIN/product?id=SOME-PRODUCT-ID`. For a new link the preview appears in a few seconds. WhatsApp keeps old previews, so test with a product link you have not shared before.
  Photos under about 300 KB preview most reliably.

## Categories
Admin > Manage main categories lets management add main categories, hide any from the menus, and rename or delete the ones they added. Built-in categories have their own pages (`/electronics` and so on), so they can be hidden but not renamed. Sub-categories are edited in Manage subcategories as before. Everything is saved in the `store_settings` table, row `category_tree` (extra keys `__extra` and `__hidden`).

## Keeping variables in sync (the "Update your Wrangler configuration" message)
Cloudflare shows that message when a variable was added in the dashboard but is not in `wrangler.jsonc`. `wrangler.jsonc` has `"keep_vars": true`, so variables and secrets added in the dashboard are kept on every deploy.
Add the two API keys as type **Secret** (not Text) and never commit them. Only non-secret settings may go in `wrangler.jsonc` under `vars`.

## Supabase storage and uploads
Run `supabase/storage-setup.sql` once in Supabase > SQL Editor (safe to repeat). It creates the `product-images`, `site-media` and `vendor-docs` buckets if missing, allows video in `site-media`, and adds the upload permissions the admin console needs (uploads use `x-upsert`, which needs INSERT, UPDATE and SELECT). Supabase also has a project-wide upload limit (Project Settings > Storage), 50 MB on the free plan.

## If Quick add with AI says the Groq model "does not exist"
Groq retires models now and then. The endpoint now looks for a replacement by itself: it asks Groq which models your key can use, tries the ones that look able to read photos, and remembers the one that works. If none can, the error lists the models your key can use. Pick one that accepts image input (see console.groq.com/docs/models) and add it in Cloudflare as the variable `GROQ_MODEL` (type Text).
