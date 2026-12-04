import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";
import { parse } from "node-html-parser";
import { links, site } from "./site";

const escape = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const rfc822 = (date: string) =>
  new Date(date.length > 7 ? date : `${date}-01`).toUTCString();

interface Item {
  url: string;
  title: string;
  description: string;
  date: string;
  keywords: string[];
}

async function readItems(dist: string) {
  const entriesDir = fileURLToPath(new URL("../entries/", import.meta.url));
  const slugs = (await readdir(entriesDir, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

  const items: Item[] = [];
  for (const slug of slugs) {
    const data = JSON.parse(
      await readFile(join(entriesDir, slug, "entry.json"), "utf8"),
    );
    const root = parse(
      await readFile(join(dist, "index", slug, "index.html"), "utf8"),
    );
    items.push({
      url: new URL(`/index/${slug}/`, site.origin).href,
      title: data.title,
      description:
        root
          .querySelector('meta[name="description"]')
          ?.getAttribute("content") ?? "",
      date: data.date,
      keywords: data.keywords ?? [],
    });
  }
  return items.sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
}

function rss(items: Item[]) {
  const item = (entry: Item) =>
    [
      "    <item>",
      `      <title>${escape(entry.title)}</title>`,
      `      <link>${entry.url}</link>`,
      `      <guid isPermaLink="true">${entry.url}</guid>`,
      `      <pubDate>${rfc822(entry.date)}</pubDate>`,
      `      <description>${escape(entry.description)}</description>`,
      ...entry.keywords.map(
        (keyword) => `      <category>${escape(keyword)}</category>`,
      ),
      "    </item>",
    ].join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escape(site.name)}</title>
    <link>${site.origin}/</link>
    <description>${escape(site.description)}</description>
    <language>en-us</language>
    <atom:link href="${site.origin}${links.feed}" rel="self" type="application/rss+xml" />
${items[0] ? `    <lastBuildDate>${rfc822(items[0].date)}</lastBuildDate>\n` : ""}${items.map(item).join("\n")}
  </channel>
</rss>
`;
}

export default function feed(): AstroIntegration {
  return {
    name: "feed",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const dist = fileURLToPath(dir);
        const items = await readItems(dist);
        await writeFile(join(dist, links.feed), rss(items));
        logger.info(`Wrote ${links.feed} with ${items.length} entries.`);
      },
    },
  };
}
