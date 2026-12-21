/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Build-time route loader for the home page's Insight Cards.
 *
 * Insight bodies use the full Markdown pipeline (one has KaTeX math), and
 * that pipeline (react-markdown, rehype-raw, KaTeX, js-yaml) is several
 * hundred KB of JavaScript. Rendering the cards to HTML here, while
 * prerendering, keeps all of it out of the home page's bundle: the browser
 * only ever receives the finished HTML, baked into the page and into its
 * small loader JSON for in-site navigation. In the browser this returns null
 * without importing anything.
 */

export interface RenderedInsight {
  tag: string;
  title: string;
  iconName: string;
  /** The body, already rendered to HTML by MarkdownContent. */
  html: string;
}

export interface HomeLoaderData {
  insights: RenderedInsight[];
}

export async function homeLoader(): Promise<HomeLoaderData | null> {
  if (!import.meta.env.SSR) return null;
  const [{ allInsights }, { MarkdownContent }, { renderToStaticMarkup }, React] = await Promise.all([
    import('./index'),
    import('../../utils/markdownText'),
    import('react-dom/server'),
    import('react'),
  ]);
  const p = ({ children }: { children?: React.ReactNode }) =>
    React.createElement('p', { className: 'mb-3 last:mb-0' }, children);
  const strong = ({ children }: { children?: React.ReactNode }) =>
    React.createElement('strong', { className: 'font-bold text-[#241f14]' }, children);
  return {
    insights: allInsights.map(({ tag, title, iconName, body }) => ({
      tag,
      title,
      iconName,
      html: renderToStaticMarkup(
        React.createElement(MarkdownContent, { content: body, components: { p, strong } })
      ),
    })),
  };
}
