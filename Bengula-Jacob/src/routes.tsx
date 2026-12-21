/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Route table for vite-react-ssg. Every path here is prerendered to static
 * HTML at build time; dynamic routes enumerate their pages via getStaticPaths.
 */

import React from 'react';
import type { RouteRecord } from 'vite-react-ssg';

import Layout from './App';
import HomeTab from './components/HomeTab';

import { allArticles } from './data/articles';
import { articleLoader } from './data/articles/loader';
import { homeLoader } from './data/insights/loader';
import { authorProfiles } from './data/authors';

// Only the home page is in the main bundle. Every other page is its own chunk,
// fetched when visited, so the heavy Markdown/KaTeX renderer that the blog
// needs never reaches other pages. `entry` tells vite-react-ssg which source
// file a route loads, so each prerendered page preloads its own chunk instead
// of discovering it only after the main bundle runs.
const page = (name: string, load: () => Promise<{ default: React.ComponentType }>) => ({
  entry: `src/components/${name}.tsx`,
  lazy: () => load().then((m) => ({ Component: m.default })),
});
const legal = (kind: 'disclaimer' | 'privacy' | 'terms') => ({
  entry: 'src/components/LegalPage.tsx',
  lazy: () => import('./components/LegalPage').then((m) => ({ element: <m.default kind={kind} /> })),
});

export const routes: RouteRecord[] = [
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <HomeTab />, loader: homeLoader },
      { path: 'about', ...page('AboutTab', () => import('./components/AboutTab')) },
      { path: 'services', ...page('ServicesTab', () => import('./components/ServicesTab')) },
      { path: 'tools', ...page('ToolsPage', () => import('./components/ToolsPage')) },
      { path: 'faq', ...page('FaqPage', () => import('./components/FaqPage')) },
      { path: 'disclaimer', ...legal('disclaimer') },
      { path: 'privacy', ...legal('privacy') },
      { path: 'terms', ...legal('terms') },
      { path: 'portfolio', ...page('PortfolioTab', () => import('./components/PortfolioTab')) },
      { path: 'investments', ...page('InvestmentTab', () => import('./components/InvestmentTab')) },
      { path: 'ai-coach', ...page('AICoach', () => import('./components/AICoach')) },
      { path: 'contact', ...page('ContactTab', () => import('./components/ContactTab')) },
      { path: 'blog', ...page('BlogTab', () => import('./components/BlogTab')) },
      {
        path: 'blog/:id',
        ...page('BlogTab', () => import('./components/BlogTab')),
        // Build-time only: puts the article body into this page's HTML and a
        // per-page JSON file, keeping it out of the JavaScript bundle.
        loader: articleLoader,
        getStaticPaths: () => allArticles.map((a) => `/blog/${a.id}`),
      },
      { path: 'authors', ...page('AuthorsTab', () => import('./components/AuthorsTab')) },
      {
        path: 'authors/:id',
        ...page('AuthorsTab', () => import('./components/AuthorsTab')),
        getStaticPaths: () => authorProfiles.map((a) => `/authors/${a.id}`),
      },
      // Prerendered to dist/404.html. wrangler.jsonc uses "404-page" handling,
      // so Cloudflare serves this file with a real 404 status for unknown URLs
      // (no soft 404s). The catch-all renders the same page on client-side
      // navigation to a missing route.
      { path: '404', ...page('NotFound', () => import('./components/NotFound')) },
      { path: '*', ...page('NotFound', () => import('./components/NotFound')) },
    ],
  },
];
