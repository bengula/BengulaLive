/// <reference types="vite/client" />

/** Lowercased plain text of every article body, keyed by article id. Built by vite-plugins/articleContent.ts; import it dynamically so it loads only when needed. */
declare module 'virtual:article-search' {
  const index: Record<string, string>;
  export default index;
}

