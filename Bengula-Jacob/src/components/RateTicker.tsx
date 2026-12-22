/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Scrolling market ticker, from two separate sources that are labelled apart:
 *   • Exchange rates: ExchangeRate-API, fetched in the browser (src/data/fxRates.ts).
 *     The credit link is a condition of using them.
 *   • Key rates: Central Bank of Kenya, parsed at build time (src/data/cbkRates.ts).
 */

import React, { useEffect, useState } from 'react';
import { keyRates } from '../data/cbkRates';
import { FX_SOURCE, loadFxRates, type FxRates } from '../data/fxRates';

const FxCredit = () => (
  <a href={FX_SOURCE.url} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">
    {FX_SOURCE.label}
  </a>
);

export default function RateTicker() {
  // Null while loading, or if the provider can't be reached: FX is then left out.
  const [fx, setFx] = useState<FxRates | null>(null);

  useEffect(() => {
    let active = true;
    loadFxRates().then((rates) => {
      if (active) setFx(rates);
    });
    return () => {
      active = false;
    };
  }, []);

  // One full pass of the ticker content (rendered twice for a seamless loop).
  const Run = () => (
    <div className="flex gap-8 items-center justify-around pr-8 shrink-0 min-w-screen">
      {fx && (
        <>
          <span className="text-amber-400 font-bold">Indicative FX</span>
          <span className="text-slate-500">•</span>
          {fx.rates.map((f) => (
            <span key={f.label} className="flex items-center gap-1.5">
              {f.label}: <strong className="text-emerald-400">{f.value}</strong>
            </span>
          ))}
          <span className="text-slate-400">
            As of {fx.asOf}. <FxCredit />
          </span>
          <span className="text-slate-500">•</span>
        </>
      )}

      <span className="text-amber-400 font-bold">🇰🇪 CBK Key Rates</span>
      {keyRates.map((r) => (
        <React.Fragment key={r.name}>
          <span className="text-slate-500">•</span>
          <span>
            {r.name}: <strong className="text-amber-400">{r.value}</strong>
          </span>
        </React.Fragment>
      ))}
    </div>
  );

  return (
    <div className="bg-violet-950 py-1.5 pl-4 overflow-hidden relative text-[10px] text-violet-100 font-mono border-b border-violet-800/40">
      <div className="flex w-max animate-marquee">
        <Run />
        <Run />
      </div>

      {/* Source / freshness badge (masks the scroll on the right edge). The
          badge text sits on its own opaque block rather than on the fading
          end of the gradient, where passing rates used to show through it. */}
      {fx && (
        <div className="hidden sm:flex absolute right-0 top-0 h-full items-center pl-10 bg-gradient-to-l from-violet-950 from-50% to-transparent">
          <span className="flex h-full items-center gap-1.5 bg-violet-950 pl-3 pr-4">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-glow"></span>
            <span className="text-emerald-300">FX as of {fx.asOf}. <FxCredit /></span>
          </span>
        </div>
      )}
    </div>
  );
}

