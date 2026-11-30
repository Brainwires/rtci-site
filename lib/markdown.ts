// Markdown for the site: the hand-written guides (`app/docs/<slug>/content.md`, with a small
// frontmatter block) and the documents vendored from the release tags (`vendor/`), whose
// relative links are rewritten to the site's pages or to GitHub at the tag.
//
// The renderer is denext's own (`denext/markdown`, first-party, escapes raw HTML).

import { renderMarkdown } from "denext/markdown";
import { blobAt, PAGE_FOR, RELEASE, type RepoKey, treeAt } from "./site.ts";
import { applyOverrides, loadOverrides } from "./overrides.ts";

export { renderMarkdown };

export interface DocFrontmatter {
  title?: string;
  lead?: string;
  slug?: string;
  [key: string]: string | undefined;
}

/** Split a leading `--- ... ---` frontmatter block off the body. */
export function parseFrontmatter(src: string): { frontmatter: DocFrontmatter; body: string } {
  const text = src.replace(/\r\n/g, "\n");
  if (!text.startsWith("---\n")) return { frontmatter: {}, body: text };
  const end = text.indexOf("\n---", 4);
  if (end === -1) return { frontmatter: {}, body: text };
  const frontmatter: DocFrontmatter = {};
  for (const line of text.slice(4, end).split("\n")) {
    const m = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    frontmatter[m[1]] = v;
  }
  return { frontmatter, body: text.slice(end + 4).replace(/^\n/, "") };
}

const ABSOLUTE = /^(?:[a-z][a-z0-9+.-]*:|\/\/|\/|#|$)/i;

function normalize(path: string): string {
  const out: string[] = [];
  for (const seg of path.split("/")) {
    if (seg === "" || seg === ".") continue;
    if (seg === "..") {
      if (out.length && out[out.length - 1] !== "..") out.pop();
      else out.push("..");
    } else out.push(seg);
  }
  return out.join("/");
}

/** Where a relative link of a vendored document goes: a page of this site, or GitHub at the tag. */
export function resolveRepoLink(repo: RepoKey, sourcePath: string, href: string): string | null {
  if (ABSOLUTE.test(href)) return null;
  const hash = href.indexOf("#");
  const anchor = hash === -1 ? "" : href.slice(hash);
  const rel = hash === -1 ? href : href.slice(0, hash);
  const dir = sourcePath.includes("/") ? sourcePath.slice(0, sourcePath.lastIndexOf("/")) : "";
  const path = normalize(dir ? `${dir}/${rel}` : rel).replace(/\/$/, "");
  if (path.startsWith("..")) return null;
  const page = PAGE_FOR[repo][path];
  // A page of ours keeps no anchor of the source document (its headings differ).
  if (page) return page;
  if (path === "") return treeAt(repo, "");
  const last = path.slice(path.lastIndexOf("/") + 1);
  return last.lastIndexOf(".") > 0 ? blobAt(repo, path) + anchor : treeAt(repo, path);
}

/** Rewrite the relative links of rendered HTML from `sourcePath` of `repo`. */
export function rewriteLinks(html: string, repo: RepoKey, sourcePath: string): string {
  return html.replace(/href="([^"]*)"/g, (m, href: string) => {
    const next = resolveRepoLink(repo, sourcePath, href.replace(/&amp;/g, "&"));
    return next === null ? m : `href="${next}"`;
  });
}

/** Render a vendored document (or a part of one) with its links resolved. */
export function renderVendored(md: string, repo: RepoKey, sourcePath: string): string {
  // HTML comments (generator markers) would be escaped and shown as text.
  return rewriteLinks(renderMarkdown(md.replace(/<!--[\s\S]*?-->\n?/g, "")), repo, sourcePath);
}

/** One line of Markdown as inline HTML (a table cell, a doc summary). */
export function renderInline(md: string, repo?: RepoKey, sourcePath?: string): string {
  if (!md) return "";
  let html = renderMarkdown(md).trim();
  const m = /^<p>([\s\S]*)<\/p>$/.exec(html);
  if (m && !m[1].includes("<p>")) html = m[1];
  return repo && sourcePath ? rewriteLinks(html, repo, sourcePath) : html;
}

/**
 * Read a vendored file (`vendor/<repo>/<path>`), with the site's overrides for that release
 * applied (`overrides/<repo>/<tag>/`, `lib/overrides.ts`): each revised passage carries a note
 * and a link to the text as released.
 */
export async function readVendored(repo: RepoKey, path: string): Promise<string> {
  const text = await Deno.readTextFile(new URL(`../vendor/${repo}/${path}`, import.meta.url));
  const { tag, version } = RELEASE[repo];
  return applyOverrides(loadOverrides(repo, tag), path, text, version, blobAt(repo, path));
}

/** Drop the leading `# Title` and a raw-HTML banner, which the page shell replaces. */
export function stripTitle(md: string): string {
  let body = md.replace(/^\s*#[ \t]+.+\n+/, "");
  body = body.replace(/^\s*<p[\s\S]*?<\/p>\s*\n/, "");
  return body;
}
