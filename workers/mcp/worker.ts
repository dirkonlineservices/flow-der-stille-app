// MCP server for flow-der-stille.de (Streamable HTTP, stateless, read-only).
// Runs as Cloudflare Worker "flow-der-stille-mcp" on the route flow-der-stille.de/mcp*.
// Tools only return information and links. They never buy, log in or send mail.
// Build: npm run mcp:build · Deploy: see docs/AGENT_MCP.md
import { SITE, BUSINESS, SECTIONS, offer, articles } from './offer';

declare const __VERSION__: string;

const PROTOCOL_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26'];
const SERVER_INFO = { name: 'flow-der-stille', title: 'Flow der Stille', version: __VERSION__ };
const INSTRUCTIONS =
  'Flow der Stille offers guided meditations, self-hypnosis sessions (Selbsthypnose, for self-use by healthy adults, not therapy), ' +
  'audiobooks and breathing exercises in German. The app is free; single audios are one-time purchases from 1.99 EUR, no subscription. ' +
  'Use get_offer for products and prices, get_business_info for contact and legal details, list_articles for blog articles and ' +
  'get_page_link to send the user to a section. Purchases are always completed by the user on the website or in the app.';

type Json = Record<string, unknown>;
interface Tool {
  name: string;
  title: string;
  description: string;
  inputSchema: Json;
  annotations: Json;
  run: (args: Json) => unknown;
}

const READ_ONLY = { readOnlyHint: true, openWorldHint: false };
const NO_ARGS = { type: 'object', properties: {}, additionalProperties: false };

const TOOLS: Tool[] = [
  {
    name: 'get_offer',
    title: 'Offer and prices',
    description: 'Returns what Flow der Stille offers: the free app, all Ruhe-Shop products with prices in EUR (one-time purchases, streaming only, no subscription) and contact details.',
    inputSchema: NO_ARGS,
    annotations: READ_ONLY,
    run: () => offer(),
  },
  {
    name: 'get_business_info',
    title: 'Business, contact and legal pages',
    description: 'Returns who runs Flow der Stille, address, email, phone, links to about, contact, imprint, privacy and terms pages, and the app store links.',
    inputSchema: NO_ARGS,
    annotations: READ_ONLY,
    run: () => BUSINESS,
  },
  {
    name: 'list_articles',
    title: 'Blog articles',
    description: 'Lists the blog articles on flow-der-stille.de (meditation, self-hypnosis, inner calm) with title, URL, date and summary. Articles are in German.',
    inputSchema: NO_ARGS,
    annotations: READ_ONLY,
    run: () => ({ items: articles() }),
  },
  {
    name: 'get_page_link',
    title: 'Link to a section',
    description: 'Returns the URL and a short description of a section of flow-der-stille.de, for example meditations, self-hypnosis, audiobooks, breathing exercises or the shop.',
    inputSchema: {
      type: 'object',
      properties: {
        section: {
          type: 'string',
          enum: Object.keys(SECTIONS),
          description: Object.entries(SECTIONS).map(([k, v]) => `${k}: ${v.description}`).join('; '),
        },
      },
      required: ['section'],
      additionalProperties: false,
    },
    annotations: READ_ONLY,
    run: ({ section }) => {
      const s = SECTIONS[String(section)];
      if (!s) throw new Error(`Unknown section. Use one of: ${Object.keys(SECTIONS).join(', ')}`);
      return { section, url: `${SITE}${s.path}`, description: s.description };
    },
  },
];

const toolList = () => TOOLS.map(({ run, ...t }) => t);

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id',
};

const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...CORS, ...extra } });

function handle(msg: any): Json | null {
  const isRequest = msg && typeof msg === 'object' && msg.jsonrpc === '2.0' && typeof msg.method === 'string';
  if (!isRequest) return { jsonrpc: '2.0', id: msg?.id ?? null, error: { code: -32600, message: 'Invalid Request' } };
  if (msg.id === undefined || msg.id === null) return null; // notification
  const ok = (result: unknown) => ({ jsonrpc: '2.0', id: msg.id, result });
  const fail = (code: number, message: string) => ({ jsonrpc: '2.0', id: msg.id, error: { code, message } });
  const params = msg.params || {};

  switch (msg.method) {
    case 'initialize':
      return ok({
        protocolVersion: PROTOCOL_VERSIONS.includes(params.protocolVersion) ? params.protocolVersion : PROTOCOL_VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
        instructions: INSTRUCTIONS,
      });
    case 'ping':
      return ok({});
    case 'tools/list':
      return ok({ tools: toolList() });
    case 'tools/call': {
      const tool = TOOLS.find((t) => t.name === params.name);
      if (!tool) return fail(-32602, `Unknown tool: ${params.name}`);
      try {
        const data = tool.run(params.arguments || {}) as Json;
        return ok({ content: [{ type: 'text', text: JSON.stringify(data, null, 2) }], structuredContent: data, isError: false });
      } catch (err) {
        return ok({ content: [{ type: 'text', text: (err as Error).message }], isError: true });
      }
    }
    default:
      return fail(-32601, `Method not found: ${msg.method}`);
  }
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (request.method !== 'POST') {
      // No SSE stream and no sessions: reject GET/DELETE as the spec allows
      return json({ jsonrpc: '2.0', id: null, error: { code: -32000, message: 'Method not allowed. Use POST.' } }, 405, { Allow: 'POST, OPTIONS' });
    }
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, 400);
    }
    const batch = Array.isArray(body);
    const replies = (batch ? (body as unknown[]) : [body]).map(handle).filter(Boolean);
    if (replies.length === 0) return new Response(null, { status: 202, headers: CORS });
    return json(batch ? replies : replies[0]);
  },
};
