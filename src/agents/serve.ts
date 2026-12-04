import { mcpPath, search } from "./catalog";
import { serveMcp } from "./mcp";
import { loadPages, searchPages } from "./pages";

const markdownHeaders = {
  "Content-Type": "text/markdown; charset=utf-8",
  Vary: "Accept",
};

async function serveSearch(request: Request, url: URL, assets: Fetcher) {
  if (request.method !== "GET" && request.method !== "HEAD")
    return new Response("Use GET.", {
      status: 405,
      headers: { Allow: "GET, HEAD" },
    });
  const query = url.searchParams.get("q")?.trim();
  if (!query)
    return new Response(`# Search\n\nAdd a query: ${search.endpoint}\n`, {
      status: 400,
      headers: markdownHeaders,
    });
  try {
    const results = searchPages(await loadPages(assets), query);
    return new Response(results, {
      headers: { ...markdownHeaders, "Cache-Control": "public, max-age=300" },
    });
  } catch {
    return new Response("# Search\n\nThe index isn't available right now.\n", {
      status: 503,
      headers: { ...markdownHeaders, "Retry-After": "60" },
    });
  }
}

async function serveMarkdown(request: Request, url: URL, assets: Fetcher) {
  const path = url.pathname.endsWith("/")
    ? `${url.pathname}index.md`
    : /\.[a-z0-9]+$/i.test(url.pathname)
      ? undefined
      : `${url.pathname}/index.md`;
  if (!path) return;
  const response = await assets.fetch(new URL(path, url), {
    method: request.method,
  });
  if (!response.ok) return;
  const markdown = await response.text();
  return new Response(request.method === "HEAD" ? null : markdown, {
    headers: {
      ...markdownHeaders,
      "x-markdown-tokens": String(Math.ceil(markdown.length / 4)),
    },
  });
}

const wantsMarkdown = (request: Request) =>
  (request.method === "GET" || request.method === "HEAD") &&
  /\btext\/markdown\b/i.test(request.headers.get("Accept") ?? "");

export async function serveAgents(request: Request, url: URL, assets: Fetcher) {
  if (url.pathname === mcpPath) return serveMcp(request, assets);
  if (url.pathname === search.path) return serveSearch(request, url, assets);
  if (wantsMarkdown(request)) return serveMarkdown(request, url, assets);
}

export function varyOnAccept(response: Response) {
  if (!response.headers.get("Content-Type")?.startsWith("text/html"))
    return response;
  const varied = new Response(response.body, response);
  varied.headers.append("Vary", "Accept");
  return varied;
}
