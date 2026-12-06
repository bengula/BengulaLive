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
  put(key: string, value: string, options?: { metadata?: unknown; expirationTtl?: number }): Promise<void>;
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
  /** Secret for GET /api/stats and /api/messages. Set with `npx wrangler secret put STATS_KEY`. */
  STATS_KEY?: string;
  /**
   * Cloudflare Email Sending binding (send_email in wrangler.jsonc). Works once
   * bengula.co.ke is onboarded to Email Sending and the destination inboxes are
   * verified; until then sends fail and messages are still kept in KV.
   */
  EMAIL?: {
    send(message: {
      from: string | { email: string; name?: string };
      to: string | string[];
      subject: string;
      text: string;
      html?: string;
      replyTo?: string | { email: string; name?: string };
    }): Promise<{ messageId: string }>;
  };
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

/** Null when the request carries the STATS_KEY; otherwise the error response to send. */
async function requireStatsKey(request: Request, env: Env): Promise<Response | null> {
  if (!env.STATS_KEY) return json({ error: 'stats are not set up: run `npx wrangler secret put STATS_KEY`' }, 503);
  const auth = request.headers.get('authorization') ?? '';
  const given = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!given || !(await sameSecret(given, env.STATS_KEY))) return json({ error: 'unauthorized' }, 401);
  return null;
}

async function conversionStats(request: Request, url: URL, env: Env): Promise<Response> {
  const denied = await requireStatsKey(request, env);
  if (denied) return denied;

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

/* ---------------------------------------------------------------------------
 * Site forms
 *
 * POST /api/form { form, fields, hp, ms } replaces the old "open your email
 * app" forms. Every message is first saved in KV for 90 days (so nothing is
 * lost if email sending is down or not set up yet), then emailed to the inbox
 * the form belongs to, with Reply-To set to the visitor.
 *
 * Spam guards, invisible to people: same-site Origin only, a honeypot field
 * (`hp`, hidden from people, filled by bots), a minimum time on the page
 * (`ms`), an allow-list of fields per form, and length limits.
 *
 * GET /api/messages (STATS_KEY) lists the saved messages for the /stats/ page.
 * ------------------------------------------------------------------------- */
const INBOX = { work: 'business@bengula.co.ke', wealth: 'money@bengula.co.ke' };
const FROM = { email: 'website@bengula.co.ke', name: 'Bengula Inc website' };
const MESSAGE_TTL = 90 * 24 * 60 * 60; // seconds
const EMAIL_RE = /^[^\s@<>"]{1,64}@[^\s@<>"]{1,190}\.[a-z]{2,24}$/i;

type FieldRule = { max: number; required?: boolean; email?: boolean };
const FORMS: Record<string, { to: string; label: string; fields: Record<string, FieldRule> }> = {
  contact: {
    to: INBOX.work,
    label: 'Website enquiry',
    fields: { name: { max: 120, required: true }, email: { max: 254, required: true, email: true }, subject: { max: 200 }, message: { max: 5000, required: true } },
  },
  newsletter: {
    to: INBOX.wealth,
    label: 'Newsletter sign-up (The Sovereign Ledger)',
    fields: { email: { max: 254, required: true, email: true } },
  },
  investment: {
    to: INBOX.wealth,
    label: 'Private investment enquiry',
    fields: { name: { max: 120, required: true }, email: { max: 254, required: true, email: true }, topic: { max: 120, required: true }, message: { max: 5000 } },
  },
  booking: {
    to: INBOX.wealth,
    label: 'Consultation request',
    fields: {
      reference: { max: 20, required: true }, service: { max: 160, required: true }, name: { max: 120, required: true },
      email: { max: 254, required: true, email: true }, date: { max: 20, required: true }, time: { max: 20, required: true }, notes: { max: 5000 },
    },
  },
};

const clean = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max) : '';
const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim();
const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

async function submitForm(request: Request, env: Env): Promise<Response> {
  const origin = request.headers.get('origin');
  if (!origin || !ALLOWED_ORIGINS.has(origin)) return json({ error: 'forbidden' }, 403);
  if (Number(request.headers.get('content-length') ?? '0') > 16_000) return json({ error: 'too large' }, 413);

  let body: { form?: unknown; fields?: Record<string, unknown>; hp?: unknown; ms?: unknown };
  try {
    body = JSON.parse(await request.text());
  } catch {
    return json({ error: 'invalid body' }, 400);
  }
  const spec = typeof body.form === 'string' ? FORMS[body.form] : undefined;
  if (!spec || !body.fields || typeof body.fields !== 'object') return json({ error: 'unknown form' }, 400);

  // Bots: a filled honeypot or an instant submit gets a quiet "ok" and is dropped.
  if ((typeof body.hp === 'string' && body.hp.trim()) || typeof body.ms !== 'number' || body.ms < 2500) {
    return json({ ok: true });
  }

  const fields: Record<string, string> = {};
  for (const [name, rule] of Object.entries(spec.fields)) {
    const value = clean(body.fields[name], rule.max);
    if (rule.required && !value) return json({ error: `missing ${name}` }, 400);
    if (rule.email && value && !EMAIL_RE.test(value)) return json({ error: 'invalid email' }, 400);
    if (value) fields[name] = value;
  }

  const form = body.form as string;
  const at = new Date().toISOString();
  const id = `${at}:${crypto.randomUUID().slice(0, 8)}`;
  const who = fields.name || fields.email;
  const subject = oneLine(
    form === 'contact' && fields.subject ? `${fields.subject} (from ${who})`
    : form === 'booking' ? `${spec.label}: ${fields.service} [${fields.reference}]`
    : form === 'investment' ? `${spec.label}: ${fields.topic}`
    : `${spec.label}: ${fields.email}`,
  ).slice(0, 200);

  // 1. Keep it, whatever happens to the email.
  const record = { id, form, to: spec.to, subject, fields, at, emailed: false };
  await env.LIKES.put(`msg:${id}`, JSON.stringify(record), {
    expirationTtl: MESSAGE_TTL,
    metadata: { form, subject, at, emailed: false },
  });

  // 2. Email it to the right inbox, Reply-To the visitor.
  const lines = Object.entries(fields).map(([k, v]) => `${k[0].toUpperCase()}${k.slice(1)}: ${v.includes('\n') ? '\n' + v : v}`);
  const text = `${spec.label} from bengula.co.ke\n\n${lines.join('\n')}\n\nReceived ${at} (UTC). Reply to this email to answer ${who}.`;
  const html =
    `<p><strong>${escapeHtml(spec.label)}</strong> from bengula.co.ke</p><table cellpadding="6" style="border-collapse:collapse">` +
    Object.entries(fields)
      .map(([k, v]) => `<tr><td style="vertical-align:top;color:#64748B">${escapeHtml(k)}</td><td style="white-space:pre-wrap">${escapeHtml(v)}</td></tr>`)
      .join('') +
    `</table><p style="color:#64748B">Received ${escapeHtml(at)} (UTC). Reply to this email to answer ${escapeHtml(who)}.</p>`;

  let emailed = false;
  if (env.EMAIL) {
    try {
      await env.EMAIL.send({ from: FROM, to: spec.to, subject, text, html, replyTo: fields.email ? { email: fields.email, name: fields.name } : undefined });
      emailed = true;
    } catch (error) {
      console.error('form email failed', (error as { code?: string }).code ?? String(error));
    }
  }
  if (emailed) {
    await env.LIKES.put(`msg:${id}`, JSON.stringify({ ...record, emailed }), {
      expirationTtl: MESSAGE_TTL,
      metadata: { form, subject, at, emailed },
    });
  }
  return json({ ok: true, emailed });
}

async function listMessages(request: Request, env: Env): Promise<Response> {
  const denied = await requireStatsKey(request, env);
  if (denied) return denied;
  const keys: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await env.LIKES.list({ prefix: 'msg:', cursor, limit: 1000 });
    keys.push(...page.keys.map((k) => k.name));
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  keys.sort().reverse(); // ids start with the ISO time: newest first
  const messages = (await Promise.all(keys.slice(0, 200).map((k) => env.LIKES.get(k))))
    .filter((v): v is string => !!v)
    .map((v) => JSON.parse(v));
  return json({ count: keys.length, messages });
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

    if (url.pathname === '/api/form') {
      if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);
      return submitForm(request, env);
    }

    if (url.pathname === '/api/messages') {
      if (request.method !== 'GET') return json({ error: 'method not allowed' }, 405);
      return listMessages(request, env);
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
