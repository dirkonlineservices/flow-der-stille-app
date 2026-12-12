# Agent setup (MCP, WebMCP, markdown)

What agents find on flow-der-stille.de and where it lives.

| Piece | URL | Source |
|---|---|---|
| MCP server (Streamable HTTP, stateless, read-only) | `https://flow-der-stille.de/mcp` | `workers/mcp/` (Cloudflare Worker `flow-der-stille-mcp`) |
| MCP Server Card | `/.well-known/mcp/server-card.json` | `public/.well-known/mcp/server-card.json` |
| WebMCP tools (`navigator.modelContext`) | every page | inline script at the end of `index.html` |
| Declarative WebMCP form `open_section` | homepage | `index.html` (HOME-ONLY block), redirect `/oeffnen` in `public/.htaccess` |
| Markdown homepage | `/index.md`, or `/` with `Accept: text/markdown` | `public/index.md`, `public/.htaccess` |
| llms.txt | `/llms.txt` | `public/llms.txt` |

## MCP server

Hostinger only serves static files, so `/mcp` runs as a Cloudflare Worker on the route
`flow-der-stille.de/mcp*` (Cloudflare account of dirk.online.services, Free plan). Requests to `/mcp`
never reach Hostinger.

Tools: `get_offer`, `get_business_info`, `list_articles`, `get_page_link`. They only return
information and links. They never buy, log in or send mail.

Data: `workers/mcp/offer.ts` (products, sections, contact). Blog articles come from
`src/data/blogPosts.ts` via `scripts/build-mcp-articles.ts`.

### Update and deploy

When products, prices, contact data or blog articles change:

```bash
npm run mcp:build
cd workers/mcp && npx wrangler deploy
```

Then update the `tools` list in `public/.well-known/mcp/server-card.json` if a tool changed,
and the product list in the inline WebMCP script in `index.html` and in `public/index.md`.

### Test

```bash
curl -s -X POST https://flow-der-stille.de/mcp -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```
