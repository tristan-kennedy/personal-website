import { createHash } from "node:crypto";
import { site } from "../lib/site";
import {
  host,
  mcpPath,
  pagesPath,
  search,
  serverInstructions,
  serverVersion,
  skillName,
  skillPath,
  tools,
} from "./catalog";
import type { Page } from "./pages";

const absolute = (path: string) => new URL(path, site.origin).href;
const serverCardPath = "/.well-known/mcp/server-card.json";
const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

const sha256 = (text: string) =>
  `sha256:${createHash("sha256").update(text).digest("hex")}`;

function robots() {
  const signal = "Content-Signal: search=yes, ai-input=yes, ai-train=no";
  const groups = [
    ["OAI-SearchBot", "Claude-SearchBot", "PerplexityBot"],
    [
      "GPTBot",
      "ClaudeBot",
      "Google-Extended",
      "Applebot-Extended",
      "CCBot",
      "Bytespider",
      "Amazonbot",
    ],
    ["ChatGPT-User", "Claude-User", "Perplexity-User"],
    ["*"],
  ];
  return [
    ...groups.map(
      (agents) =>
        `${agents.map((agent) => `User-agent: ${agent}`).join("\n")}\n${signal}\nAllow: /\n`,
    ),
    `Sitemap: ${absolute("/sitemap.xml")}`,
    `Agentmap: ${absolute("/.well-known/ai-catalog.json")}`,
    "",
  ].join("\n");
}

function sitemap(pages: Page[]) {
  const urls = pages
    .map((page) => `  <url><loc>${absolute(page.path)}</loc></url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

function llms(pages: Page[]) {
  const line = (page: Page) =>
    `- [${page.title}](${absolute(page.path)})${page.description ? `: ${page.description}` : ""}`;
  const entries = pages.filter((page) => /^\/index\/.+/.test(page.path));
  const rest = pages.filter((page) => !entries.includes(page));
  return [
    `# ${site.name}`,
    "",
    `> ${site.description}`,
    "",
    `Every page is available as Markdown: send \`Accept: text/markdown\`, or add \`index.md\` to its path. Search the whole site at ${search.endpoint}, or connect to the MCP server at ${absolute(mcpPath)}.`,
    "",
    "## Pages",
    "",
    ...rest.map(line),
    "",
    "## Entries",
    "",
    ...entries.map(line),
    "",
    "## Optional",
    "",
    `- [Full text](${absolute("/llms-full.txt")}): every page above as one Markdown file`,
    "",
  ].join("\n");
}

const skill = `---
name: ${skillName}
description: Search and read ${site.name}'s personal archive at ${site.origin}, including projects, writing, trips, and the about page.
---

# Browse ${site.name}'s archive

${site.origin} is a personal archive. Every page is plain content first, so there is
no need to render JavaScript.

- **Search**: \`GET ${search.endpoint}\` returns the best matches as Markdown.
- **Read a page**: request any URL with \`Accept: text/markdown\`, or fetch its
  \`index.md\` (for example ${absolute("/about/index.md")}).
- **List everything**: ${absolute("/llms.txt")} links every page, and
  ${absolute("/llms-full.txt")} has all of them in one file.
- **MCP**: ${absolute(mcpPath)} is a read-only Streamable HTTP server with the tools
  ${tools.map((tool) => `\`${tool.name}\``).join(", ")}. No authentication.

The archive is read-only. Don't invent details that aren't on a page.
`;

const serverCard = {
  $schema:
    "https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json",
  version: "1.0",
  protocolVersion: "2025-06-18",
  serverInfo: { name: host, title: site.name, version: serverVersion },
  description: serverInstructions,
  documentationUrl: absolute(skillPath),
  transport: { type: "streamable-http", endpoint: absolute(mcpPath) },
  capabilities: { tools: { listChanged: false } },
  authentication: { required: false },
  instructions: serverInstructions,
  tools,
};

const apiCatalog = {
  linkset: [
    {
      anchor: absolute(mcpPath),
      "service-desc": [
        {
          href: absolute(serverCardPath),
          type: "application/json",
        },
      ],
      "service-doc": [{ href: absolute(skillPath), type: "text/markdown" }],
    },
    {
      anchor: absolute(search.path),
      "service-doc": [
        { href: absolute(skillPath), type: "text/markdown" },
        { href: search.documentation, type: "text/html" },
      ],
    },
  ],
};

const aiCatalog = {
  specVersion: "1.0",
  host: { displayName: site.name, identifier: `did:web:${host}` },
  entries: [
    {
      identifier: `urn:air:${host}:server:archive`,
      displayName: `${site.name}'s archive`,
      type: "application/mcp-server-card+json",
      url: absolute(serverCardPath),
      representativeQueries: [
        `What projects has ${site.name} built?`,
        `Where has ${site.name} traveled?`,
        `Where does ${site.name} work?`,
      ],
    },
    {
      identifier: `urn:air:${host}:skill:${skillName}`,
      displayName: `Browse ${site.name}'s archive`,
      type: "application/agent-skill+md",
      url: absolute(skillPath),
      representativeQueries: [
        `Search ${site.name}'s website`,
        `Read ${site.name}'s about page`,
      ],
    },
  ],
};

const poppy = {
  protocol_version: "0.1",
  organization: { name: site.name, domain: host },
  web: {},
};

export function discoveryFiles(pages: Page[]): Record<string, string> {
  return {
    [pagesPath]: JSON.stringify(pages),
    "robots.txt": robots(),
    "sitemap.xml": sitemap(pages),
    "llms.txt": llms(pages),
    "llms-full.txt": pages.map((page) => page.markdown).join("\n\n"),
    [skillPath]: skill,
    "/.well-known/agent-skills/index.json": json({
      $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
      skills: [
        {
          name: skillName,
          type: "skill-md",
          description: `Search and read ${site.name}'s personal archive.`,
          url: skillPath,
          digest: sha256(skill),
        },
      ],
    }),
    [serverCardPath]: json(serverCard),
    "/.well-known/api-catalog": json(apiCatalog),
    "/.well-known/ai-catalog.json": json(aiCatalog),
    "/.well-known/poppy.json": json(poppy),
  };
}
