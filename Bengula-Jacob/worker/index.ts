/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Cloudflare Worker for bengula.co.ke.
 *
 * It also counts conversion events (POST /api/event) and serves their totals
 * to the private /stats/ page (GET /api/stats, needs the STATS_KEY secret);
 * see "Conversion counter" below. Its original two jobs:
 *   1. Serves a tiny "likes" API backed by Workers KV:
 *        GET  /api/likes?id=<article-id>        -> { id, count }
 *        GET  /api/likes?ids=<id1,id2,...>      -> { counts: { id: n } }
 *        POST /api/likes  { id, op:"like"|"unlike" } -> { id, count }
 *   2. Falls through to the static site for everything else. Unknown paths
 *      get dist/404.html with a 404 status (the ASSETS binding applies the
 *      "404-page" not_found_handling).
 *
 * Note: KV is eventually consistent and the increment is a read-modify-write,
 * so under heavy concurrent traffic a like could occasionally be lost. That is
 * fine for a low-traffic blog. If counts ever need to be exact, move the
 * counter to a Durable Object.
 */

// Minimal local typings so this compiles under the app's tsconfig without
// pulling in @cloudflare/workers-types. At runtime these are the real bindings.
interface KVNamespaceLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { metadata?: unknown }): Promise<void>;
  list(options: { prefix?: string; cursor?: string; limit?: number }): Promise<{
    keys: { name: string; metadata?: unknown }[];
    list_complete: boolean;
    cursor?: string;
  }>;
}
interface AssetsLike {
  fetch(request: Request): Promise<Response>;
}
interface Env {
  LIKES: KVNamespaceLike;
  ASSETS: AssetsLike;
  /** Secret for GET /api/stats. Set with `npx wrangler secret put STATS_KEY`. */
  STATS_KEY?: string;
}

/* ---------------------------------------------------------------------------
 * Conversion counter
 *
 * POST /api/event { action, location } adds 1 to a per-day counter in KV:
 *   conv:<YYYY-MM-DD>:<action>:<location>
 * Only these actions are accepted (they match src/utils/conversion.ts), and
 * nothing about the visitor is stored: no IP, no cookie, no user agent.
 * The count also goes into the key's metadata so /api/stats can read every
 * total with list() alone.
 *
 * GET /api/stats?days=30 with `Authorization: Bearer <STATS_KEY>` returns the
 * totals. The /stats/ page is a small front end for it.
 * ------------------------------------------------------------------------- */
const CONVERSION_ACTIONS = new Set([
  'whatsapp_click',
  'contact_email_prepare',
  'booking_email_prepare',
  'booking_page_open',
]);
const LOCATION_RE = /^[a-z0-9_]{1,48}$/;
const ALLOWED_ORIGINS = new Set(['https://bengula.co.ke', 'http://localhost:8788', 'http://localhost:5173']);
const CONV_KEY = (day: string, action: string, location: string) => `conv:${day}:${action}:${location}`;
const today = () => new Date().toISOString().slice(0, 10); // UTC day

async function recordConversion(request: Request, env: Env): Promise<Response> {
  // Only the site itself may post events (browsers always send Origin on POST).
  const origin = request.headers.get('origin');
  if (!origin || !ALLOWED_ORIGINS.has(origin)) return json({ error: 'forbidden' }, 403);
  if (Number(request.headers.get('content-length') ?? '0') > 512) return json({ error: 'too large' }, 413);

  let body: { action?: unknown; location?: unknown };
  try {
    body = JSON.parse(await request.text());
  } catch {
    return json({ error: 'invalid body' }, 400);
  }
  const action = typeof body.action === 'string' ? body.action : '';
  const location = typeof body.location === 'string' ? body.location : '';
  if (!CONVERSION_ACTIONS.has(action) || !LOCATION_RE.test(location)) return json({ error: 'invalid event' }, 400);

  const key = CONV_KEY(today(), action, location);
  const current = parseInt((await env.LIKES.get(key)) ?? '0', 10) || 0;
  const next = current + 1;
  await env.LIKES.put(key, String(next), { metadata: { n: next } });
  return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
}

/** Constant-time comparison, so the key can't be guessed from response timing. */
async function sameSecret(given: string, expected: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(given)),
    crypto.subtle.digest('SHA-256', enc.encode(expected)),
  ]);
  const x = new Uint8Array(a), y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

async function conversionStats(request: Request, url: URL, env: Env): Promise<Response> {
  if (!env.STATS_KEY) return json({ error: 'stats are not set up: run `npx wrangler secret put STATS_KEY`' }, 503);
  const auth = request.headers.get('authorization') ?? '';
  const given = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!given || !(await sameSecret(given, env.STATS_KEY))) return json({ error: 'unauthorized' }, 401);

  const days = Math.min(365, Math.max(1, parseInt(url.searchParams.get('days') ?? '30', 10) || 30));
  const since = new Date(Date.now() - (days - 1) * 864e5).toISOString().slice(0, 10);

  const rows: { day: string; action: string; location: string; count: number }[] = [];
  let cursor: string | undefined;
  do {
    const page = await env.LIKES.list({ prefix: 'conv:', cursor, limit: 1000 });
    for (const k of page.keys) {
      const [, day, action, location] = k.name.split(':');
      if (!day || day < since) continue;
      const meta = k.metadata as { n?: number } | undefined;
      const count = typeof meta?.n === 'number' ? meta.n : parseInt((await env.LIKES.get(k.name)) ?? '0', 10) || 0;
      rows.push({ day, action, location, count });
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);

  rows.sort((a, b) => b.day.localeCompare(a.day) || b.count - a.count);
  return json({ since, days, rows });
}

// Article ids are lowercase slugs (see content/<section>/<id>.md).
const ID_RE = /^[a-z0-9-]{1,80}$/;
const KEY = (id: string) => `likes:${id}`;

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

async function staticAsset(request: Request, env: Env): Promise<Response> {
  const response = await env.ASSETS.fetch(request);
  const contentType = response.headers.get('content-type') ?? '';

  if (!contentType.toLowerCase().startsWith('text/html')) {
    return response;
  }

  const headers = new Headers(response.headers);
  headers.set('content-type', 'text/html; charset=utf-8');

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

async function readCount(env: Env, id: string): Promise<number> {
  const raw = await env.LIKES.get(KEY(id));
  const n = raw ? parseInt(raw, 10) : 0;
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/**
 * Permanent URL moves. An article's `id` is its URL, so renaming one breaks
 * every inbound link that still points at the old slug. Add the old path here
 * when that happens — there is no other redirect layer in front of this Worker.
 */
const REDIRECTS: Record<string, string> = {
  '/blog/AI-detectors': '/blog/ai-detectors',
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // www.bengula.co.ke is routed to this Worker (route "www.bengula.co.ke/*")
    // only so it can be sent to the canonical apex domain, path and query kept.
    if (url.hostname === 'www.bengula.co.ke') {
      url.hostname = 'bengula.co.ke';
      url.protocol = 'https:';
      url.port = '';
      return Response.redirect(url.toString(), 301);
    }

    const moved = REDIRECTS[url.pathname];
    if (moved) {
      return Response.redirect(new URL(moved + url.search, url.origin).toString(), 301);
    }

    if (url.pathname === '/api/event') {
      if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);
      return recordConversion(request, env);
    }

    if (url.pathname === '/api/stats') {
      if (request.method !== 'GET') return json({ error: 'method not allowed' }, 405);
      return conversionStats(request, url, env);
    }

    if (url.pathname === '/api/likes') {
      if (request.method === 'GET') {
        const idsParam = url.searchParams.get('ids');
        if (idsParam) {
          const ids = idsParam
            .split(',')
            .map((s) => s.trim())
            .filter((s) => ID_RE.test(s))
            .slice(0, 100);
          const counts: Record<string, number> = {};
          await Promise.all(
            ids.map(async (id) => {
              counts[id] = await readCount(env, id);
            })
          );
          return json({ counts });
        }

        const id = (url.searchParams.get('id') ?? '').trim();
        if (!ID_RE.test(id)) return json({ error: 'invalid id' }, 400);
        return json({ id, count: await readCount(env, id) });
      }

      if (request.method === 'POST') {
        let body: { id?: string; op?: string };
        try {
          body = await request.json();
        } catch {
          return json({ error: 'invalid body' }, 400);
        }
        const id = (body.id ?? '').trim();
        if (!ID_RE.test(id)) return json({ error: 'invalid id' }, 400);
        const op = body.op === 'unlike' ? 'unlike' : 'like';

        const current = await readCount(env, id);
        const next = Math.max(0, current + (op === 'like' ? 1 : -1));
        await env.LIKES.put(KEY(id), String(next));
        return json({ id, count: next });
      }

      return json({ error: 'method not allowed' }, 405);
    }

    // Not an API route: serve the static site (SPA fallback included).
    return staticAsset(request, env);
  },
};
