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

/** GET with a size limit; null when the response is not OK, too big or from another host. */
async function fetchLimited(url: URL, accept: string, maxBytes: number) {
  const response = await fetch(url, {
    headers: { 'user-agent': 'Mozilla/5.0 (compatible; Kukta recipe import)', accept },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  // A redirect may not lead away from the allowed sites.
  if (!response.ok || !allowed(new URL(response.url))) return null;
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length > maxBytes) return null;
  return { bytes, type: response.headers.get('content-type') ?? '' };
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
  fetch: withSupabase({ auth: 'user' }, async (req) => {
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
