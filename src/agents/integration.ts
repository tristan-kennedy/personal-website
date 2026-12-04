import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";
import { NodeHtmlMarkdown } from "node-html-markdown";
import { parse } from "node-html-parser";
import { site } from "../lib/site";
import { search } from "./catalog";
import { discoveryFiles } from "./discovery";
import type { Page } from "./pages";

const absolute = (path: string) => new URL(path, site.origin).href;

const decorative =
  "script, style, svg, canvas, noscript, template, [aria-hidden=true], [hidden]";

function tidy(markdown: string) {
  return markdown
    .split("\n")
    .map((line) => {
      const collapsed = line.replace(/(\S)[ \t]{2,}/g, "$1 ").trimEnd();
      return /^\s*([-*+]|\d+\.)\s/.test(collapsed)
        ? collapsed
        : collapsed.trimStart();
    })
    .filter((line) => !/^#+$/.test(line))
    .join("\n")
    .replace(
      /\[ +([^\]]*?) *\]\(|\[([^\]]*?) +\]\(/g,
      (_, a, b) => `[${a ?? b}](`,
    )
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function toPage(html: string, path: string): Page {
  const root = parse(html);
  const title =
    root.querySelector("title")?.text.trim().replace(` — ${site.name}`, "") ||
    site.name;
  const description =
    root.querySelector('meta[name="description"]')?.getAttribute("content") ??
    "";
  const main = root.querySelector("main") ?? root.querySelector("body")!;
  main.querySelectorAll(decorative).forEach((node) => node.remove());
  main
    .querySelectorAll("img")
    .filter((img) => !img.getAttribute("alt")?.trim())
    .forEach((img) => img.remove());
  for (const attribute of ["href", "src"])
    main.querySelectorAll(`[${attribute}^="/"]`).forEach((node) => {
      node.setAttribute(attribute, absolute(node.getAttribute(attribute)!));
    });

  const frontMatter = [
    "---",
    `title: ${JSON.stringify(title)}`,
    `url: ${JSON.stringify(absolute(path))}`,
    ...(description ? [`description: ${JSON.stringify(description)}`] : []),
    "agent:",
    `  instructions: ${JSON.stringify(search.instructions)}`,
    `  endpoint: ${JSON.stringify(search.endpoint)}`,
    `  method: "GET"`,
    `  documentation: ${JSON.stringify(search.documentation)}`,
    "---",
  ].join("\n");
  const body = tidy(NodeHtmlMarkdown.translate(main.innerHTML));
  return { path, title, description, markdown: `${frontMatter}\n\n${body}\n` };
}

async function htmlFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true, recursive: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name === "index.html")
    .map((entry) => join(entry.parentPath, entry.name));
}

export default function agents(): AstroIntegration {
  return {
    name: "agents",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const write = async (path: string, content: string) => {
          const file = join(root, path);
          await mkdir(dirname(file), { recursive: true });
          await writeFile(file, content);
        };

        const pages: Page[] = [];
        for (const file of await htmlFiles(root)) {
          const folder = relative(root, dirname(file)).split(sep).join("/");
          const path = folder ? `/${folder}/` : "/";
          const page = toPage(await readFile(file, "utf8"), path);
          pages.push(page);
          await write(join(folder, "index.md"), page.markdown);
        }
        pages.sort((a, b) => a.path.localeCompare(b.path));

        for (const [path, content] of Object.entries(discoveryFiles(pages)))
          await write(path, content);
        logger.info(
          `Wrote Markdown and agent files for ${pages.length} pages.`,
        );
      },
    },
  };
}
