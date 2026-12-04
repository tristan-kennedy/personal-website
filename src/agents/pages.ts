import { site } from "../lib/site";
import { pagesPath } from "./catalog";

export interface Page {
  path: string;
  title: string;
  description: string;
  markdown: string;
}

let cached: Promise<Page[]> | undefined;

export function loadPages(assets: Fetcher) {
  cached ??= assets
    .fetch(new URL(pagesPath, site.origin))
    .then((response) => {
      if (!response.ok) throw new Error(`${pagesPath}: ${response.status}`);
      return response.json<Page[]>();
    })
    .catch((error) => {
      cached = undefined;
      throw error;
    });
  return cached;
}

const terms = (text: string) => [
  ...new Set(text.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) ?? []),
];

const occurrences = (haystack: string, term: string) =>
  haystack.split(term).length - 1;

function excerpt(markdown: string, words: string[]) {
  const text = markdown
    .replace(/^---[\s\S]*?\n---\n/, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\\(.)/g, "$1")
    .replace(/[#>*_`|]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const lower = text.toLowerCase();
  const hit = Math.min(
    ...words.map((word) => lower.indexOf(word)).filter((index) => index >= 0),
  );
  const start = Number.isFinite(hit) ? Math.max(0, hit - 120) : 0;
  const slice = text.slice(start, start + 320).trim();
  return `${start > 0 ? "…" : ""}${slice}${start + 320 < text.length ? "…" : ""}`;
}

export function searchPages(pages: Page[], query: string, limit = 5) {
  const words = terms(query);
  const results = pages
    .map((page) => {
      const title = page.title.toLowerCase();
      const description = page.description.toLowerCase();
      const body = page.markdown.toLowerCase();
      let score = 0;
      for (const word of words) {
        score += occurrences(title, word) * 8;
        score += occurrences(description, word) * 4;
        score += Math.min(occurrences(body, word), 10);
      }
      return { page, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  const heading = `# Search results for: "${query}"\n\n`;
  if (!results.length)
    return `${heading}Nothing on ${site.origin} matched. Try fewer or different words, or list every page at ${site.origin}/llms.txt.\n`;
  return (
    heading +
    results
      .map(
        ({ page }, index) =>
          `${index + 1}. [${page.title}](${site.origin}${page.path})\n` +
          (page.description ? `   ${page.description}\n` : "") +
          `   > ${excerpt(page.markdown, words)}\n`,
      )
      .join("\n")
  );
}

export function listPages(pages: Page[]) {
  return (
    `# Pages on ${site.origin}\n\n` +
    pages
      .map(
        (page) =>
          `- [${page.title}](${site.origin}${page.path})` +
          (page.description ? `: ${page.description}` : ""),
      )
      .join("\n") +
    "\n"
  );
}

export function findPage(pages: Page[], path: string) {
  let pathname: string;
  try {
    pathname = new URL(path, site.origin).pathname;
  } catch {
    return undefined;
  }
  pathname = pathname.replace(/index\.(md|html)$/, "");
  if (!pathname.endsWith("/")) pathname += "/";
  return pages.find((page) => page.path === pathname);
}
