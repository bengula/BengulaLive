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
import AboutTab from './components/AboutTab';
import ServicesTab from './components/ServicesTab';
import PortfolioTab from './components/PortfolioTab';
import BlogTab from './components/BlogTab';
import AuthorsTab from './components/AuthorsTab';
import InvestmentTab from './components/InvestmentTab';
import AICoach from './components/AICoach';
import ContactTab from './components/ContactTab';
import ToolsPage from './components/ToolsPage';
import FaqPage from './components/FaqPage';
import LegalPage from './components/LegalPage';
import NotFound from './components/NotFound';

import { allArticles } from './data/articles';
import { articleLoader } from './data/articles/loader';
import { authorProfiles } from './data/authors';

export const routes: RouteRecord[] = [
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <HomeTab /> },
      { path: 'about', element: <AboutTab /> },
      { path: 'services', element: <ServicesTab /> },
      { path: 'tools', element: <ToolsPage /> },
      { path: 'faq', element: <FaqPage /> },
      { path: 'disclaimer', element: <LegalPage kind="disclaimer" /> },
      { path: 'privacy', element: <LegalPage kind="privacy" /> },
      { path: 'terms', element: <LegalPage kind="terms" /> },
      { path: 'portfolio', element: <PortfolioTab /> },
      { path: 'investments', element: <InvestmentTab /> },
      { path: 'ai-coach', element: <AICoach /> },
      { path: 'contact', element: <ContactTab /> },
      { path: 'blog', element: <BlogTab /> },
      {
        path: 'blog/:id',
        element: <BlogTab />,
        // Build-time only: puts the article body into this page's HTML and a
        // per-page JSON file, keeping it out of the JavaScript bundle.
        loader: articleLoader,
        getStaticPaths: () => allArticles.map((a) => `/blog/${a.id}`),
      },
      { path: 'authors', element: <AuthorsTab /> },
      {
        path: 'authors/:id',
        element: <AuthorsTab />,
        getStaticPaths: () => authorProfiles.map((a) => `/authors/${a.id}`),
      },
      // Prerendered to dist/404.html. wrangler.jsonc uses "404-page" handling,
      // so Cloudflare serves this file with a real 404 status for unknown URLs
      // (no soft 404s). The catch-all renders the same page on client-side
      // navigation to a missing route.
      { path: '404', element: <NotFound /> },
      { path: '*', element: <NotFound /> },
    ],
  },
];
