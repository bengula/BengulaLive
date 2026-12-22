/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Exchange rates for the ticker, from ExchangeRate-API's free open endpoint
 * (https://www.exchangerate-api.com/docs/free). These are NOT CBK rates and
 * must never be labelled as such.
 *
 * Their terms shape how this works:
 *   • Attribution is required: keep the FX_SOURCE link next to the rates.
 *   • Redistribution is not allowed, so each visitor's browser fetches the
 *     rates directly. Don't commit them to /data or serve them from the Worker.
 *   • The data changes once a day, so it is cached on the visitor's device
 *     until the provider's next update.
 */

export const FX_SOURCE = {
  url: 'https://www.exchangerate-api.com',
  label: 'Rates By Exchange Rate API',
};

export interface FxRates {
  /** Display date of the provider's last update, e.g. "22 Dec 2026". */
  asOf: string;
  rates: { label: string; value: string }[];
}

interface FxResponse {
  result: string;
  time_last_update_unix: number;
  time_next_update_unix: number;
  /** Units of each currency per 1 USD. */
  rates: Record<string, number>;
}

const FX_URL = 'https://open.er-api.com/v6/latest/USD';
const CACHE_KEY = 'bengula-fx-v1';
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

// Ticker order. KES per unit of the foreign currency (per 100 for the yen)...
const PER_UNIT = [
  'USD', 'EUR', 'GBP', 'CHF', 'CAD', 'AUD', 'AED', 'SAR', 'ZAR',
  'INR', 'CNY', 'JPY', 'HKD', 'SGD', 'SEK', 'NOK', 'DKK',
];
// ...and units per shilling for the regional currencies worth less than one.
const PER_SHILLING = ['UGX', 'TZS', 'RWF', 'BIF'];

const DISPLAY_DATE = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Africa/Nairobi',
});

function isFxResponse(value: unknown): value is FxResponse {
  const v = value as FxResponse | null;
  return !!v && v.result === 'success' && v.rates?.KES > 0 &&
    Number.isFinite(v.time_last_update_unix) && Number.isFinite(v.time_next_update_unix);
}

function toDisplay({ rates, time_last_update_unix }: FxResponse): FxRates {
  const kes = rates.KES;
  const has = (code: string) => rates[code] > 0;
  return {
    asOf: DISPLAY_DATE.format(new Date(time_last_update_unix * 1000)),
    rates: [
      ...PER_UNIT.filter(has).map((code) =>
        code === 'JPY'
          ? { label: '100JPY/KES', value: ((100 * kes) / rates.JPY).toFixed(2) }
          : { label: `${code}/KES`, value: (kes / rates[code]).toFixed(2) },
      ),
      ...PER_SHILLING.filter(has).map((code) => ({
        label: `KES/${code}`,
        value: (rates[code] / kes).toFixed(2),
      })),
    ],
  };
}

function readCache(): { savedAt: number; data: FxResponse } | null {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null');
    return cached && Number.isFinite(cached.savedAt) && isFxResponse(cached.data) ? cached : null;
  } catch {
    return null; // storage blocked or corrupt
  }
}

/** Today's rates, or null if they can't be loaded (the ticker then omits FX). Browser only. */
export async function loadFxRates(): Promise<FxRates | null> {
  const now = Date.now();
  const cached = readCache();
  // Never ask more than hourly, even if the provider's own update runs late.
  if (cached && (now < cached.data.time_next_update_unix * 1000 || now - cached.savedAt < HOUR)) {
    return toDisplay(cached.data);
  }
  try {
    const res = await fetch(FX_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data: unknown = await res.json();
    if (!isFxResponse(data)) throw new Error('Unexpected exchange-rate response');
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: now, data }));
    } catch {
      // storage blocked: still show the rates we have
    }
    return toDisplay(data);
  } catch {
    // Recent rates (shown with their date) beat none, but don't show old ones.
    const recent = cached && now - cached.data.time_last_update_unix * 1000 < 3 * DAY;
    return recent ? toDisplay(cached.data) : null;
  }
}
