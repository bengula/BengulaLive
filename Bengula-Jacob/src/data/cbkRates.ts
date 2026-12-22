/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * CBK Key Rates (Central Bank Rate, T-Bill, etc.), parsed at BUILD TIME from
 * data/key-rates.csv. Each row carries its own date.
 *
 * scripts/scrape-cbk-rates.mjs (GitHub Action "Update CBK rates") refreshes the
 * file, but since 4 December 2026 CBK's site has blocked automated requests
 * with a bot check. Until CBK allows it, edit the CSV by hand and push.
 *
 * Exchange rates are not CBK figures: see fxRates.ts.
 */

import keyRatesCsv from '../../data/key-rates.csv?raw';

export interface KeyRate {
  name: string;
  value: string;
  date: string;
}

const stripBom = (s: string) => s.replace(/^﻿/, '');

function parseKeyRates(csv: string): KeyRate[] {
  return stripBom(csv)
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((line) => {
      const parts = line.split(',');
      // Date is everything after the name + value (tolerates "May,2026").
      return {
        name: (parts[0] ?? '').trim(),
        value: (parts[1] ?? '').trim(),
        date: parts.slice(2).join(',').replace(/,/g, ' ').trim(),
      };
    })
    .filter((r) => r.name && r.value);
}

export const keyRates: KeyRate[] = parseKeyRates(keyRatesCsv);

