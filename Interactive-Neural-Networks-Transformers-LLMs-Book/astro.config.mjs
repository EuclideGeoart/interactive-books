import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import preact from '@astrojs/preact';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import focusableMath from './src/ui/focusable-math.mjs';
import scrollableTables from './src/ui/scrollable-tables.mjs';
import { normalizeBase } from './src/curriculum/paths.mjs';
export default defineConfig({
  output: 'static', base: normalizeBase(process.env.BOOK_BASE || '/'), trailingSlash: 'always',
  integrations: [mdx(), preact()], devToolbar: { enabled: false },
  markdown: { shikiConfig: { theme: 'github-dark-high-contrast' }, remarkPlugins: [remarkMath], rehypePlugins: [[rehypeKatex, { strict: 'error', throwOnError: true, output: 'htmlAndMathml' }], focusableMath, scrollableTables] },
});
