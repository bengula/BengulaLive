/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Whether the prerendered page has finished hydrating in the browser.
 *
 * The first browser render must reproduce the static HTML exactly, so anything
 * that depends on browser-only state (the query string, localStorage, the
 * clock) has to wait until hydration is done. After that, components that
 * mount during in-site navigation can read that state straight away.
 *
 * Effects never run during the static build, so this stays false there.
 */
let hydrated = false;

export const isHydrated = () => hydrated;

/** Called from the Layout's mount effect, and by components that hydrate. */
export const markHydrated = () => {
  hydrated = true;
};
