import { site } from "../lib/site";

export const host = new URL(site.origin).hostname;
export const pagesPath = "/agents/pages.json";
export const mcpPath = "/mcp";
export const skillName = "browse-archive";
export const skillPath = `/.well-known/agent-skills/${skillName}/SKILL.md`;
export const serverVersion = "1.0.0";

export const search = {
  path: "/.well-known/search",
  endpoint: `${site.origin}/.well-known/search?q={query}`,
  instructions:
    "Use this search API to find relevant content across this site with keywords or natural-language queries, instead of crawling individual pages. Results are returned in Markdown.",
  documentation:
    "https://developers.cloudflare.com/ai-search/how-to/search-for-agents/",
};

export const serverInstructions = `Read-only access to ${site.name}'s personal archive at ${site.origin}: projects, writing, trips, and the about page. Search it, list its pages, or read any page as Markdown.`;

export const tools = [
  {
    name: "search_site",
    description: `Search every page of ${site.name}'s archive and return the best matches as Markdown, with links and excerpts.`,
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Keywords or a question." },
      },
      required: ["query"],
      additionalProperties: false,
    },
  },
  {
    name: "list_pages",
    description: `List every page of ${site.name}'s archive with its title, URL, and summary.`,
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "read_page",
    description: `Read one page of ${site.name}'s archive as Markdown.`,
    inputSchema: {
      type: "object",
      properties: {
        path: {
          type: "string",
          description: "The page's path, like /about/ or /index/maine/.",
        },
      },
      required: ["path"],
      additionalProperties: false,
    },
  },
] as const;
