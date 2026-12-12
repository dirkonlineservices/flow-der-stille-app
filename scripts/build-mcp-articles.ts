// Writes workers/mcp/articles.json (title, slug, date, category, excerpt only) for the MCP worker.
import fs from 'node:fs';
import { BLOG_POSTS } from '../src/data/blogPosts';

const items = BLOG_POSTS.map(({ slug, title, date, category, excerpt }) => ({ slug, title, date, category, excerpt }));
fs.writeFileSync(new URL('../workers/mcp/articles.json', import.meta.url), JSON.stringify(items, null, 2) + '\n');
console.log(`mcp: ${items.length} articles`);
