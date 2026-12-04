import { search, tools } from "./catalog";

interface ModelContext {
  registerTool(tool: {
    name: string;
    description: string;
    inputSchema: object;
    execute(input: Record<string, unknown>): Promise<unknown>;
  }): unknown;
}

const text = (value: string) => ({ content: [{ type: "text", text: value }] });

async function read(path: string, init?: RequestInit) {
  const response = await fetch(path, init);
  return text(await response.text());
}

function samePage(path: unknown) {
  const url = new URL(String(path ?? "/"), location.origin);
  if (url.origin !== location.origin) throw new Error("Stay on this site.");
  return url;
}

const execute: Record<
  (typeof tools)[number]["name"],
  (input: Record<string, unknown>) => Promise<unknown>
> = {
  search_site: ({ query }) =>
    read(`${search.path}?q=${encodeURIComponent(String(query ?? ""))}`),
  list_pages: () => read("/llms.txt"),
  read_page: ({ path }) =>
    read(samePage(path).pathname, { headers: { Accept: "text/markdown" } }),
};

export function registerAgentTools() {
  const context = ((document as unknown as { modelContext?: ModelContext })
    .modelContext ??
    (navigator as unknown as { modelContext?: ModelContext }).modelContext) as
    ModelContext | undefined;
  if (!context?.registerTool) return;

  const all = [
    ...tools.map((tool) => ({ ...tool, execute: execute[tool.name] })),
    {
      name: "open_page",
      description: "Navigate this tab to another page on the site.",
      inputSchema: {
        type: "object",
        properties: {
          path: { type: "string", description: "A path like /about/." },
        },
        required: ["path"],
      },
      execute: async ({ path }: Record<string, unknown>) => {
        const url = samePage(path);
        location.assign(url);
        return text(`Opening ${url.pathname}`);
      },
    },
  ];
  for (const tool of all)
    try {
      Promise.resolve(context.registerTool(tool)).catch(() => {});
    } catch {}
}
