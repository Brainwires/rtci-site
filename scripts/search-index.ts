// Build the site-search index from the exported HTML, run over out/ after `deno task export`.
// Adapted from the denext docs site's scripts/search-index.ts (MIT; see THIRD_PARTY_NOTICES.md).
//
// One entry per guide SECTION (h2/h3, so a hit deep-links to `#heading`) and one per API entry
// (`li.api-entry` on the /docs/api/<crate> pages). Written to out/search-index.json (what the site
// serves) and public/search-index.json (git-ignored). The /search island fetches it lazily.

import { DOMParser, type Element } from "deno-dom";

const OUT = new URL("../out", import.meta.url).pathname;
const PUBLIC = new URL("../public", import.meta.url).pathname;
const GUIDE_TEXT_CAP = 600;
const API_TEXT_CAP = 320;

interface Entry {
  u: string;
  p: string;
  t: string;
  x: string;
  k: "guide" | "api";
  d?: string;
}

const collapseWs = (s: string) => s.replace(/\s+/g, " ").trim();
const text = (el: Element | null | undefined) => collapseWs(el?.textContent ?? "");
const cap = (
  s: string,
  n: number,
) => (s.length <= n ? s : s.slice(0, n).replace(/\s\S*$/, "") + "…");

function urlPathFor(fileAbs: string): string {
  const rel = fileAbs.slice(OUT.length).replace(/\/index\.html$/, "").replace(/\.html$/, "");
  return rel === "" ? "/" : rel;
}

async function* walkHtml(dir: string): AsyncGenerator<string> {
  for await (const entry of Deno.readDir(dir)) {
    const p = `${dir}/${entry.name}`;
    if (entry.isDirectory) yield* walkHtml(p);
    else if (entry.isFile && entry.name.endsWith(".html")) yield p;
  }
}

const TEXT_TAGS = new Set(["P", "PRE", "DT", "DD", "TD", "TH", "LI"]);

function guideEntries(path: string, title: string, article: Element): Entry[] {
  const out: Entry[] = [];
  let heading = title;
  let anchor = "";
  let parts: string[] = [];
  const flush = () => {
    const x = collapseWs(parts.join(" "));
    if (x || anchor) {
      out.push({
        u: anchor ? `${path}#${anchor}` : path,
        p: title,
        t: heading,
        x: cap(x, GUIDE_TEXT_CAP),
        k: "guide",
      });
    }
    parts = [];
  };
  for (const el of Array.from(article.querySelectorAll("*")) as unknown as Element[]) {
    if (el.closest?.("li.api-entry")) continue;
    const tag = el.tagName.toUpperCase();
    if (tag === "H1") continue;
    if (tag === "H2" || tag === "H3") {
      flush();
      heading = text(el);
      anchor = el.getAttribute("id") ?? "";
      continue;
    }
    if (TEXT_TAGS.has(tag) && !(tag === "LI" && el.querySelector("p, li"))) parts.push(text(el));
  }
  flush();
  return out;
}

function apiEntries(path: string, article: Element): Entry[] {
  return (Array.from(article.querySelectorAll("li.api-entry")) as unknown as Element[]).map((
    li,
  ) => ({
    u: `${path}#${li.getAttribute("id")}`,
    p: li.getAttribute("data-module") ?? path,
    t: text(li.querySelector(".api-name")),
    x: cap(text(li.querySelector(".api-doc")), API_TEXT_CAP),
    k: "api" as const,
    d: li.getAttribute("data-kind") ?? undefined,
  }));
}

async function entriesFor(fileAbs: string): Promise<Entry[]> {
  const path = urlPathFor(fileAbs);
  if (path === "/search" || path === "/404") return [];
  const doc = new DOMParser().parseFromString(await Deno.readTextFile(fileAbs), "text/html");
  const article = doc?.querySelector(".article") as Element | null;
  if (!doc || !article) return [];
  const title = text(article.querySelector("h1")) || text(doc.querySelector("title")) || path;
  const api = /^\/docs\/api\/[^/]+$/.test(path) ? apiEntries(path, article) : [];
  const guide = guideEntries(path, title, article);
  // An API page's per-module sections are tables of contents: keep its lead and README only.
  return [
    ...(api.length ? guide.filter((e) => !e.u.includes("#") || e.u.endsWith("#readme")) : guide),
    ...api,
  ];
}

const entries: Entry[] = [];
for await (const file of walkHtml(OUT)) entries.push(...await entriesFor(file));
entries.sort((a, b) => a.u.localeCompare(b.u));
const json = JSON.stringify(entries);
await Deno.writeTextFile(`${OUT}/search-index.json`, json);
await Deno.writeTextFile(`${PUBLIC}/search-index.json`, json);
const guides = entries.filter((e) => e.k === "guide").length;
console.log(
  `search-index: ${entries.length} entries (${guides} guide sections, ${
    entries.length - guides
  } API entries), ${(json.length / 1024).toFixed(0)} KB`,
);
