import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { site } from "../lib/site";
import { host, serverInstructions, serverVersion, tools } from "./catalog";
import { findPage, listPages, loadPages, searchPages } from "./pages";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id",
};

const text = (value: string, isError = false) => ({
  content: [{ type: "text" as const, text: value }],
  isError,
});

function createServer(assets: Fetcher) {
  const server = new Server(
    { name: host, title: site.name, version: serverVersion },
    { capabilities: { tools: {} }, instructions: serverInstructions },
  );

  server.setRequestHandler(ListToolsRequestSchema, () => ({
    tools: [...tools],
  }));

  server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
    const pages = await loadPages(assets);
    const args = params.arguments ?? {};
    switch (params.name) {
      case "search_site": {
        const query = String(args.query ?? "").trim();
        return query
          ? text(searchPages(pages, query))
          : text("Give a query to search for.", true);
      }
      case "list_pages":
        return text(listPages(pages));
      case "read_page": {
        const page = findPage(pages, String(args.path ?? ""));
        return page
          ? text(page.markdown)
          : text(`No page at ${String(args.path)}. Try list_pages.`, true);
      }
      default:
        return text(`Unknown tool: ${params.name}`, true);
    }
  });

  return server;
}

export async function serveMcp(request: Request, assets: Fetcher) {
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers: cors });

  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  await createServer(assets).connect(transport);
  const response = await transport.handleRequest(request);

  const withCors = new Response(response.body, response);
  for (const [name, value] of Object.entries(cors))
    withCors.headers.set(name, value);
  return withCors;
}
