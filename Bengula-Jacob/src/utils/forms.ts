/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Sends a site form to the Worker (POST /api/form, worker/index.ts "Site
 * forms"), which saves the message and emails it to the right inbox. This
 * replaces opening the visitor's email app, which silently lost messages for
 * anyone without a mail app set up. If the request fails, callers fall back to
 * the old email-app route (utils/mailto.ts), so nothing is worse than before.
 */
import { useRef, useState, type ChangeEvent } from 'react';

export type SiteForm = 'contact' | 'newsletter' | 'investment' | 'booking';
export type FormStatus = 'idle' | 'sending' | 'sent' | 'failed';

/** Honeypot input name. Hidden from people; bots fill every field. */
export const HONEYPOT_NAME = 'company_website';

export async function sendSiteForm(form: SiteForm, fields: Record<string, string>, honeypot: string, startedAt: number): Promise<boolean> {
  try {
    const res = await fetch('/api/form', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ form, fields, hp: honeypot, ms: Date.now() - startedAt }),
    });
    if (!res.ok) return false;
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean };
    return data.ok === true;
  } catch {
    return false;
  }
}

/** Form state shared by every site form: status, start time and honeypot value. */
export function useSiteForm() {
  const [status, setStatus] = useState<FormStatus>('idle');
  const startedAt = useRef(Date.now());
  const honeypot = useRef('');
  return {
    status,
    setStatus,
    /** Props for the hidden honeypot <input>. */
    honeypotProps: {
      name: HONEYPOT_NAME,
      type: 'text',
      tabIndex: -1,
      autoComplete: 'off',
      'aria-hidden': true,
      defaultValue: '',
      onChange: (e: ChangeEvent<HTMLInputElement>) => {
        honeypot.current = e.target.value;
      },
      style: { position: 'absolute' as const, left: '-10000px', width: '1px', height: '1px', opacity: 0 },
    },
    send: async (form: SiteForm, fields: Record<string, string>) => {
      setStatus('sending');
      const ok = await sendSiteForm(form, fields, honeypot.current, startedAt.current);
      setStatus(ok ? 'sent' : 'failed');
      return ok;
    },
  };
}
