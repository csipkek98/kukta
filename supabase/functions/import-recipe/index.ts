// Reads a recipe from a web page for the "import from a link" form. The app cannot do it
// itself: browsers block cross-site page reads (CORS). Any signed-in user may import.
//
// Only the sites listed in ALLOWED_HOSTS are fetched, so the function cannot be used to
// reach other servers (SSRF). Another site works if its pages carry schema.org Recipe data.
import { withSupabase } from 'npm:@supabase/server@1';

import { parseRecipePage } from './parse.ts';

const ALLOWED_HOSTS = ['nosalty.hu'];
const MAX_PAGE_BYTES = 3_000_000;
const MAX_IMAGE_BYTES = 5_000_000;
const FETCH_TIMEOUT_MS = 10_000;

const allowed = (url: URL) =>
  url.protocol === 'https:' && ALLOWED_HOSTS.some((h) => url.hostname === h || url.hostname.endsWith(`.${h}`));

const MAX_REDIRECTS = 3;

/** Reads a response body, giving up (null) as soon as it grows past maxBytes. */
async function readLimited(response: Response, maxBytes: number) {
  const declared = Number(response.headers.get('content-length'));
  if (declared > maxBytes) return null;
  if (!response.body) return new Uint8Array();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for await (const chunk of response.body) {
    total += chunk.length;
    if (total > maxBytes) {
      await response.body.cancel().catch(() => {});
      return null;
    }
    chunks.push(chunk);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return bytes;
}

/**
 * GET with a size limit; null when the response is not OK, too big or from another host.
 * Redirects are followed by hand, so every hop is checked BEFORE it is requested: an open
 * redirect on an allowed site cannot make this function call another server (SSRF).
 */
async function fetchLimited(url: URL, accept: string, maxBytes: number) {
  let current = url;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (!allowed(current)) return null;
    const response = await fetch(current, {
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; Kukta recipe import)', accept },
      redirect: 'manual',
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      await response.body?.cancel().catch(() => {});
      if (!location) return null;
      try {
        current = new URL(location, current);
      } catch {
        return null;
      }
      continue;
    }
    if (!response.ok) {
      await response.body?.cancel().catch(() => {});
      return null;
    }
    const bytes = await readLimited(response, maxBytes);
    return bytes ? { bytes, type: response.headers.get('content-type') ?? '' } : null;
  }
  return null;
}

// Best-effort limit per user (kept in the memory of one function instance, so it also resets
// on a restart): stops a signed-in account from using the import as a request cannon.
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 10;
const recentCalls = new Map<string, number[]>();

function rateLimited(userId: string) {
  const now = Date.now();
  const calls = (recentCalls.get(userId) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (calls.length >= RATE_MAX) {
    recentCalls.set(userId, calls);
    return true;
  }
  calls.push(now);
  recentCalls.set(userId, calls);
  if (recentCalls.size > 1000) {
    for (const [id, times] of recentCalls) if (times.every((t) => now - t >= RATE_WINDOW_MS)) recentCalls.delete(id);
  }
  return false;
}

function toBase64(bytes: Uint8Array) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

/** The recipe photo as base64 JPEG, or null: a missing photo must not fail the import. */
async function fetchImage(imageUrl: string | null) {
  try {
    const url = imageUrl ? new URL(imageUrl) : null;
    if (!url || !allowed(url)) return null;
    const image = await fetchLimited(url, 'image/jpeg', MAX_IMAGE_BYTES);
    return image && image.type.startsWith('image/jpeg') ? toBase64(image.bytes) : null;
  } catch {
    return null;
  }
}

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    if (rateLimited(ctx.userClaims?.id ?? 'anonymous')) {
      return Response.json({ error: 'rate_limited' }, { status: 429 });
    }
    const body = await req.json().catch(() => null);
    let url: URL;
    try {
      url = new URL(typeof body?.url === 'string' ? body.url.trim() : '');
    } catch {
      return Response.json({ error: 'invalid_url' }, { status: 400 });
    }
    if (!allowed(url)) return Response.json({ error: 'unsupported_site' }, { status: 400 });

    let html: string;
    try {
      const page = await fetchLimited(url, 'text/html', MAX_PAGE_BYTES);
      if (!page) return Response.json({ error: 'fetch_failed' }, { status: 502 });
      html = new TextDecoder().decode(page.bytes);
    } catch (error) {
      console.error('import fetch failed', String(error));
      return Response.json({ error: 'fetch_failed' }, { status: 502 });
    }

    const recipe = parseRecipePage(html);
    if (!recipe) return Response.json({ error: 'no_recipe' }, { status: 422 });

    // The link without tracking parameters and fragment: it opens the description.
    const source = new URL(url.pathname, url.origin).href;
    const { image_url, ...fields } = recipe;
    return Response.json({ ...fields, source_url: source, image_base64: await fetchImage(image_url) });
  }),
};
