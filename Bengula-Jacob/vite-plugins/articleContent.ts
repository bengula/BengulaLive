/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Keeps article bodies OUT of the browser bundle.
 *
 * The 150+ articles are ~3 MB of Markdown. They used to be imported with
 * `?raw`, which inlined every body into the one JavaScript file every visitor
 * downloads. Now:
 *
 *   • `/content/…/x.md?article-meta` (used eagerly by src/data/articles) gives
 *     only what lists and cards need: the frontmatter, already parsed from
 *     YAML here (so js-yaml stays out of the bundle), the body's word
 *     count (for readTime) and whether the body is empty (for validation).
 *   • The article page gets its body from a build-time route loader
 *     (src/data/articles/loader.ts), which vite-react-ssg bakes into that
 *     page's HTML and a small per-page JSON file.
 *   • `virtual:article-search` is a lowercased plain-text index for the blog
 *     search box. BlogTab imports it dynamically, so it is a separate file
 *     that only downloads once someone types a search.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import yaml from 'js-yaml';
import type { Plugin } from 'vite';

const META_QUERY = '?article-meta';
const SEARCH_ID = 'virtual:article-search';
const RESOLVED_SEARCH_ID = '\0' + SEARCH_ID;
const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

/** Words in the Markdown body, ignoring syntax that isn't read aloud. */
export function countWords(markdown: string): number {
  const prose = markdown
    .replace(/```[\s\S]*?```/g, ' ') // fenced code blocks
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ') // images
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // links → their label
    .replace(/[#>*_`|$-]/g, ' '); // leftover Markdown punctuation
  const words = prose.match(/\S+/g);
  return words ? words.length : 0;
}

/** Plain, lowercased text for searching: no URLs, images, or Markdown syntax. */
function searchText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[#>*_`|~]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * JSON can't carry a Date, and js-yaml turns an unquoted `2026-01-28` into
 * one. Hand the browser what src/data/articles would have derived from it:
 * a calendar date at UTC midnight becomes "2026-01-28" (accepted), anything
 * with a time keeps its full ISO string (rejected, as before).
 */
function jsonSafe(value: unknown): unknown {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return 'Invalid Date';
    const iso = value.toISOString();
    return iso.endsWith('T00:00:00.000Z') ? iso.slice(0, 10) : iso;
  }
  if (Array.isArray(value)) return value.map(jsonSafe);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, jsonSafe(v)]));
  }
  return value;
}

/** Parse frontmatter at build time so js-yaml never ships to the browser. */
function parseFrontmatter(text: string | null) {
  if (text === null) return { data: null, yamlError: null, rawId: null };
  const rawId = text.match(/^id:\s*(.+)$/m)?.[1]?.trim() ?? null;
  try {
    return { data: jsonSafe(yaml.load(text)), yamlError: null, rawId };
  } catch (error) {
    return { data: null, yamlError: (error as Error).message, rawId };
  }
}

/** Article files: content/**.md, minus _drafts/_TEMPLATE and content/insights (a separate content type). */
function articleFiles(contentDir: string): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) {
        if (relative(contentDir, p).split(sep)[0] !== 'insights') walk(p);
      } else if (name.endsWith('.md') && !name.startsWith('_')) out.push(p);
    }
  };
  walk(contentDir);
  return out.sort();
}

export default function articleContent(): Plugin {
  let root = process.cwd();
  return {
    name: 'bengula-article-content',
    enforce: 'pre',
    configResolved(config) {
      root = config.root;
    },
    resolveId(id) {
      if (id === SEARCH_ID) return RESOLVED_SEARCH_ID;
      return null;
    },
    load(id) {
      if (id.endsWith(META_QUERY)) {
        const file = id.slice(0, -META_QUERY.length);
        this.addWatchFile(file);
        const text = readFileSync(file, 'utf8');
        const match = text.match(FRONTMATTER);
        const body = match ? match[2].trim() : '';
        const meta = {
          // Frontmatter parsed here; validated by src/data/articles.
          hasFrontmatter: match !== null,
          ...parseFrontmatter(match ? match[1] : null),
          words: countWords(body),
          hasBody: body.length > 0,
          // Root-relative path, e.g. "/content/investing/x.md", for the route loader.
          source: '/' + relative(root, file).split(sep).join('/'),
        };
        return `export default ${JSON.stringify(meta)};`;
      }
      if (id === RESOLVED_SEARCH_ID) {
        const dir = join(root, 'content');
        const index: Record<string, string> = {};
        for (const file of articleFiles(dir)) {
          this.addWatchFile(file);
          const match = readFileSync(file, 'utf8').match(FRONTMATTER);
          const id = file.split(sep).pop()!.replace(/\.md$/, ''); // id must equal the filename (validated)
          index[id] = searchText(match ? match[2] : '');
        }
        return `export default ${JSON.stringify(index)};`;
      }
      return null;
    },
  };
}
