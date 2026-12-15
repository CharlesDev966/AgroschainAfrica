// Shared helpers for the Cloudflare Pages Functions.
// The Supabase URL and anon key are public (they are already in js/app.js).
// Override them with the SUPABASE_URL / SUPABASE_ANON_KEY variables if you ever move projects.
export const DEFAULT_SUPABASE_URL = 'https://asgboqvwrbeaeylexryt.supabase.co';
export const DEFAULT_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFzZ2JvcXZ3cmJlYWV5bGV4cnl0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIyNDA3ODMsImV4cCI6MjEwNzgxNjc4M30.q4q--vjLHw4_8ykhpGrdJ6xLevT3Hg5VYxtOTTDMKd8';

export const supa = env => ({
  url: (env.SUPABASE_URL || DEFAULT_SUPABASE_URL).replace(/\/$/, ''),
  key: env.SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY
});

export const json = (obj, status = 200, extra = {}) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra }
  });

// Confirms the Authorization: Bearer <token> header belongs to a signed-in Supabase user.
export async function getUser(request, env) {
  const h = request.headers.get('Authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7).trim() : '';
  if (!token) return null;
  const { url, key } = supa(env);
  try {
    const r = await fetch(url + '/auth/v1/user', { headers: { apikey: key, Authorization: 'Bearer ' + token } });
    if (!r.ok) return null;
    const u = await r.json();
    return u && u.id ? { id: u.id, email: u.email, token } : null;
  } catch (e) {
    return null;
  }
}

// Reads the request JSON and refuses anything too big (photos are sent as base64).
export async function readJson(request, maxBytes = 6 * 1024 * 1024) {
  const len = +request.headers.get('content-length') || 0;
  if (len > maxBytes) throw Object.assign(new Error('The photos are too large. Use fewer or smaller photos.'), { status: 413 });
  const text = await request.text();
  if (text.length > maxBytes) throw Object.assign(new Error('The photos are too large. Use fewer or smaller photos.'), { status: 413 });
  try { return JSON.parse(text); } catch (e) { throw Object.assign(new Error('Bad request.'), { status: 400 }); }
}

const OK_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
export const cleanImages = (arr, max) =>
  (Array.isArray(arr) ? arr : [])
    .filter(i => i && OK_TYPES.includes(i.media_type) && typeof i.data === 'string' && i.data.length > 100)
    .slice(0, max);
