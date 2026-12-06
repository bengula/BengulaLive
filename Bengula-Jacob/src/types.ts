/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { ArticleCategory } from './data/articleCategories';
import type { PortfolioCategory, RiskProfile } from './data/portfolioTags';

export type TabId = 'home' | 'about' | 'services' | 'portfolio' | 'blog' | 'authors' | 'investments' | 'ai-coach' | 'contact' | 'tools' | 'faq';

export interface Author {
  name: string;
  role: string;
  avatar?: string; // optional photo: an Unsplash URL or a /images/... path
}

export interface BlogPost {
  id: string;
  title: string;
  summary: string;
  /**
   * Root-relative path of the Markdown file, e.g. "/content/investing/x.md".
   * The body itself is NOT on this object (it would put ~3 MB into the browser
   * bundle): the article page gets it from the build-time route loader in
   * data/articles/loader.ts, and blog search uses `virtual:article-search`.
   */
  source: string;
  category: ArticleCategory;
  coverImage?: string;  // optional — own cover (Unsplash URL or /images/... path); falls back to the category photo
  author: Author;       // primary author
  coAuthors?: Author[]; // optional — additional authors for a co-authored piece
  keywords?: string[];  // optional — emitted as <meta name="keywords">
  /**
   * Publication date formatted for display, e.g. "January 28, 2026".
   * DERIVED by the loader from the authored ISO date — not written by hand.
   */
  date: string;
  /**
   * The authored calendar date as YYYY-MM-DD. Use this (never `date`) for
   * machine-readable output — JSON-LD, sitemaps, feeds — because it carries no
   * timezone and so cannot drift a day when serialized.
   */
  dateIso: string;
  /**
   * DERIVED by the loader from the body word count, e.g. "8 min read".
   * Not written by hand, so it can never drift from the actual article.
   */
  readTime: string;
  featured?: boolean;
  // Optional SEO overrides. When set, these tune the <title> and meta
  // description independently of the on-page title/summary. Keep metaTitle
  // (incl. any brand suffix) around 60 chars and metaDescription 150-160 so
  // search engines don't truncate them.
  metaTitle?: string;
  metaDescription?: string;
}

export interface PortfolioItem {
  id: string;
  title: string;
  category: PortfolioCategory;
  description: string;
  impact: string;
  location: string;
  year: string;
  metrics: { label: string; value: string }[];
  blogId?: string;
  riskProfile?: RiskProfile;
}

export interface ServiceDetail {
  id: string;
  title: string;
  description: string;
  longDescription: string;
  benefits: string[];
  duration: string;
  pricing: string;
  iconName: string;
}

export interface InvestmentOpportunity {
  id: string;
  title: string;
  riskProfile: RiskProfile;
  minimumAmount: number; // in KSh
  expectedYield: number; // Annualized APR in %
  tenure: string; // e.g., "5.5 Years", "91 Days"
  category: 'Real Estate Projects' | 'Business Partnerships' | 'Startup Investments';
  description: string;
  keyBenefits: string[];
  blogId?: string;
}

export interface Product {
  id: string;
  name: string;
  /** Short one-line pitch shown on the product card. */
  tagline: string;
  /** Longer copy shown in the product detail / cart context. */
  description: string;
  priceKsh: number;
  category: 'Apparel' | 'Drinkware' | 'Stationery' | 'Accessories';
  /** Product photo — Pexels/Unsplash CDN URL or a /images/... path. Falls back to a branded tile if it fails to load. */
  image?: string;
  /** Optional variant options, e.g. sizes for apparel. First entry is the default. */
  variants?: { label: string; options: string[] };
  /** Small marketing flag, e.g. "Bestseller", "New", "Limited". */
  badge?: string;
  /** Set false to hide a product without deleting it. */
  inStock?: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface UserFinanceProfile {
  name: string;
  age: string;
  monthlySavings: string; // in KSh
  goal: string;
  riskTolerance: 'Low (Bond/Treasury focus)' | 'Moderate (Diversified wealth)' | 'High (Equities/Real estate)';
}

