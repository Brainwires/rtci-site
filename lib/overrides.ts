// Site-authored corrections to documents vendored from a release tag.
//
// The site renders rtci's documents as released. Where a released document's wording was
// revised after the release (a correction, or a justification restated on its grounds), the
// revised text lives in `overrides/<repo>/<tag>/*.md`, one file per change, and is applied
// when a page reads the document (`lib/markdown.ts` `readVendored`) and when `scripts/sync.ts`
// derives data from it. `vendor/` itself stays a verbatim copy of the tag.
//
// An override file is Markdown with a frontmatter block:
//
//   ---
//   file: docs/behaviour-profiles.md      the vendored file (path in its repository)
//   replace: section                      `section` or `text`
//   heading: "## Standing departures"     section: the heading line, exactly; the section's
//                                         body (to the next heading of the same or a higher
//                                         level) is replaced, the heading is kept
//   reason: one line: why the released text is replaced
//   ---
//   <replacement body>
//
// For `replace: text` the body is `<!-- original -->`, the exact released passage (it must
// occur exactly once), then `<!-- replacement -->` and the new passage.
//
// Every replaced passage carries a visible note saying it was revised after the release and
// linking the text at the tag. `scripts/sync.ts --check` fails when an override's section or
// passage is no longer in the tag's document, and reports an override whose replacement the
// tag's document already says (delete it).

export interface Override {
  /** The override file, relative to the site root. */
  source: string;
  repo: string;
  tag: string;
  file: string;
  replace: "section" | "text";
  heading?: string;
  reason: string;
  original?: string;
  replacement: string;
}

const ROOT = new URL("..", import.meta.url);

function frontmatter(src: string, source: string): { fm: Record<string, string>; body: string } {
  const text = src.replace(/\r\n/g, "\n");
  if (!text.startsWith("---\n")) throw new Error(`${source}: no frontmatter`);
  const end = text.indexOf("\n---\n", 4);
  if (end === -1) throw new Error(`${source}: unterminated frontmatter`);
  const fm: Record<string, string> = {};
  for (const line of text.slice(4, end).split("\n")) {
    const m = /^([A-Za-z]+):\s*(.*)$/.exec(line);
    if (!m) continue;
    let v = m[2].trim();
    if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1);
    fm[m[1]] = v;
  }
  return { fm, body: text.slice(end + 5) };
}

/** Parse one override file. */
export function parseOverride(src: string, source: string, repo: string, tag: string): Override {
  const { fm, body } = frontmatter(src, source);
  for (const key of ["file", "replace", "reason"]) {
    if (!fm[key]) throw new Error(`${source}: frontmatter needs \`${key}\``);
  }
  if (fm.replace !== "section" && fm.replace !== "text") {
    throw new Error(`${source}: replace must be \`section\` or \`text\``);
  }
  const o: Override = {
    source,
    repo,
    tag,
    file: fm.file,
    replace: fm.replace,
    reason: fm.reason,
    replacement: "",
  };
  if (fm.replace === "section") {
    if (!fm.heading || !/^#{2,6} /.test(fm.heading)) {
      throw new Error(`${source}: a section override needs \`heading: "## ..."\``);
    }
    o.heading = fm.heading;
    o.replacement = body.replace(/^\n+/, "").replace(/\n+$/, "");
  } else {
    const m = /^<!-- original -->\n([\s\S]*?)\n<!-- replacement -->\n([\s\S]*)$/.exec(
      body.replace(/^\n+/, ""),
    );
    if (!m) {
      throw new Error(
        `${source}: a text override is <!-- original --> ... <!-- replacement --> ...`,
      );
    }
    o.original = m[1].replace(/\n+$/, "");
    o.replacement = m[2].replace(/\n+$/, "");
  }
  return o;
}

/** Every override for `repo` at `tag` (files `overrides/<repo>/<tag>/*.md`, sorted by name). */
export function loadOverrides(repo: string, tag: string): Override[] {
  const dir = new URL(`overrides/${repo}/${tag}/`, ROOT);
  const names: string[] = [];
  try {
    for (const e of Deno.readDirSync(dir)) {
      if (e.isFile && e.name.endsWith(".md")) names.push(e.name);
    }
  } catch (e) {
    if (e instanceof Deno.errors.NotFound) return [];
    throw e;
  }
  return names.sort().map((n) =>
    parseOverride(
      Deno.readTextFileSync(new URL(n, dir)),
      `overrides/${repo}/${tag}/${n}`,
      repo,
      tag,
    )
  );
}

/** The span [start, end) of the body of the section under `heading` (outside code fences). */
export function sectionSpan(text: string, heading: string): { start: number; end: number } | null {
  const level = /^(#+)/.exec(heading)![1].length;
  const lines = text.split("\n");
  let offset = 0;
  let fenced = false;
  let start = -1;
  for (const line of lines) {
    const lineStart = offset;
    offset += line.length + 1;
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    if (fenced) continue;
    if (start === -1) {
      if (line.trimEnd() === heading) start = offset;
      continue;
    }
    const h = /^(#{1,6})\s/.exec(line);
    if (h && h[1].length <= level) return { start, end: lineStart };
  }
  return start === -1 ? null : { start, end: text.length };
}

function count(haystack: string, needle: string): number {
  let n = 0;
  for (let i = haystack.indexOf(needle); i !== -1; i = haystack.indexOf(needle, i + 1)) n++;
  return n;
}

/** What is wrong with `o` against the tag's document `text`: an error, a stale notice, or none. */
export function checkOverride(o: Override, text: string): { error?: string; identical?: string } {
  if (o.replace === "section") {
    const span = sectionSpan(text, o.heading!);
    if (!span) return { error: `${o.source}: ${o.file} at ${o.tag} has no heading "${o.heading}"` };
    if (text.slice(span.start, span.end).trim() === o.replacement.trim()) {
      return { identical: `${o.source}: ${o.file} at ${o.tag} already says this; delete it` };
    }
    return {};
  }
  const n = count(text, o.original!);
  if (n === 1) return {};
  if (n === 0 && count(text, o.replacement) > 0) {
    return { identical: `${o.source}: ${o.file} at ${o.tag} already says this; delete it` };
  }
  return {
    error: `${o.source}: the original passage occurs ${n} times in ${o.file} at ${o.tag} (needs 1)`,
  };
}

/** The visible note a revised passage carries. */
export function revisedNote(version: string, atTag: string): string {
  return `*Revised on rtci.dev after the ${version} release; it describes ${version} as released. [The text as released](${atTag}).*`;
}

/**
 * Apply the overrides of `file` to the tag's text. `atTag` is the file's URL at the tag (for
 * the note). An override that does not apply throws: `sync:check` reports it first.
 */
export function applyOverrides(
  overrides: Override[],
  file: string,
  text: string,
  version: string,
  atTag: string,
): string {
  const note = revisedNote(version, atTag);
  let out = text;
  for (const o of overrides.filter((x) => x.file === file)) {
    const check = checkOverride(o, out);
    if (check.error) throw new Error(check.error);
    if (check.identical) continue;
    if (o.replace === "section") {
      const span = sectionSpan(out, o.heading!)!;
      out = out.slice(0, span.start) + `\n${note}\n\n${o.replacement.trim()}\n\n` +
        out.slice(span.end);
    } else {
      // Inline: the note goes at the end of the passage, inside a table row's last cell when
      // the passage ends one.
      const rep = o.replacement.endsWith(" |")
        ? `${o.replacement.slice(0, -2)} ${note} |`
        : `${o.replacement} ${note}`;
      out = out.replace(o.original!, () => rep);
    }
  }
  return out;
}
