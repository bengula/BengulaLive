/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Build-time route loader for /blog/:id.
 *
 * vite-react-ssg runs route loaders only while prerendering: the result is
 * rendered into the page's HTML (so search engines and first visits get the
 * full article) and saved as a small per-page JSON file that the browser
 * fetches on in-site navigation. The article body therefore never enters the
 * JavaScript bundle. In the browser this function returns null without doing
 * anything, and node:fs is never shipped.
 */
import type { LoaderFunctionArgs } from 'react-router-dom';
import { allArticles } from './index';

export interface ArticleBody {
  id: string;
  /** The Markdown body (everything after the frontmatter). */
  content: string;
}

const FRONTMATTER = /^---\r?\n[\s\S]*?\r?\n---\r?\n?([\s\S]*)$/;

export async function articleLoader({ params }: LoaderFunctionArgs): Promise<ArticleBody | null> {
  if (!import.meta.env.SSR) return null;
  const article = allArticles.find((a) => a.id === params.id);
  if (!article) return null;
  const { readFile } = await import('node:fs/promises');
  const text = await readFile(`${process.cwd()}${article.source}`, 'utf8');
  return { id: article.id, content: (text.match(FRONTMATTER)?.[1] ?? '').trim() };
}
