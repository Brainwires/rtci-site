// A small reader of Rust source, enough to list a crate's public API: its public modules (from
// `pub mod`), the public items each one defines at its top level, and its `pub use` re-exports.
// It is not a Rust parser: it strips comments and string literals, tracks braces, and reads the
// header of each top-level item with regular expressions. Items made by macros are not seen.
// The pages built from it link every item to docs.rs, which has the complete reference.

import { normalize, type TaggedSource } from "./git.ts";

/** One top-level statement of a Rust file or inline module. */
interface Statement {
  /** `///` lines before it, without the slashes. */
  docs: string[];
  /** Its outer attributes (`#[...]`), verbatim. */
  attrs: string[];
  /** The rest of the statement, verbatim (header and body). */
  text: string;
}

/** Split Rust source into its top-level statements and its inner docs (`//!`). */
export function scanStatements(src: string): { inner: string[]; statements: Statement[] } {
  const inner: string[] = [];
  const statements: Statement[] = [];
  let docs: string[] = [];
  let buf = "";
  let depth = 0; // braces
  let nest = 0; // parens and brackets, at brace depth 0
  let i = 0;
  const n = src.length;

  const end = () => {
    const text = buf.trim();
    if (text) statements.push(splitAttrs(text, docs));
    docs = [];
    buf = "";
  };

  while (i < n) {
    const c = src[i];
    const next = src[i + 1];
    // Comments.
    if (c === "/" && next === "/") {
      const eol = src.indexOf("\n", i);
      const line = src.slice(i, eol === -1 ? n : eol);
      if (depth === 0) {
        if (line.startsWith("//!")) inner.push(line.slice(3).replace(/^ /, ""));
        else if (line.startsWith("///") && !line.startsWith("////")) {
          docs.push(line.slice(3).replace(/^ /, ""));
        }
      }
      // Inside a body, keep comments: an inner scan (impl blocks, inline modules) reads them.
      if (depth > 0) buf += line;
      i = eol === -1 ? n : eol;
      continue;
    }
    if (c === "/" && next === "*") {
      let level = 1;
      let j = i + 2;
      while (j < n && level > 0) {
        if (src[j] === "/" && src[j + 1] === "*") {
          level++;
          j += 2;
        } else if (src[j] === "*" && src[j + 1] === "/") {
          level--;
          j += 2;
        } else j++;
      }
      const body = src.slice(i, j);
      if (depth === 0 && body.startsWith("/**") && !body.startsWith("/**/")) {
        docs.push(...body.slice(3, -2).split("\n").map((l) => l.replace(/^\s*\*? ?/, "")));
      } else if (depth === 0 && body.startsWith("/*!")) {
        inner.push(...body.slice(3, -2).split("\n").map((l) => l.replace(/^\s*\*? ?/, "")));
      }
      buf += depth > 0 ? body : " ";
      i = j;
      continue;
    }
    // Raw strings: r"..", r#".."#, br#".."#.
    if ((c === "r" || (c === "b" && next === "r")) && !/[A-Za-z0-9_]/.test(src[i - 1] ?? "")) {
      const m = /^b?r(#*)"/.exec(src.slice(i, i + 260));
      if (m) {
        const close = '"' + m[1];
        const stop = src.indexOf(close, i + m[0].length);
        const j = stop === -1 ? n : stop + close.length;
        buf += src.slice(i, j);
        i = j;
        continue;
      }
    }
    if (c === '"') {
      let j = i + 1;
      while (j < n && src[j] !== '"') j += src[j] === "\\" ? 2 : 1;
      buf += src.slice(i, j + 1);
      i = j + 1;
      continue;
    }
    if (c === "'") {
      // A char literal ('a', '\n', '\u{1F600}', '\''), or a lifetime / label ('a).
      const m = /^'(?:\\u\{[0-9a-fA-F]+\}|\\.|[^\\'])'/.exec(src.slice(i, i + 12));
      if (m) {
        buf += m[0];
        i += m[0].length;
        continue;
      }
      buf += c;
      i++;
      continue;
    }
    if (c === "{") {
      depth++;
      buf += c;
      i++;
      continue;
    }
    if (c === "}") {
      depth--;
      buf += c;
      i++;
      if (depth === 0 && nest === 0) {
        // `use a::{b, c};`, `const X: T = T { .. };`: the statement goes on to its `;`.
        const rest = src.slice(i).match(/^\s*(;)?/);
        const head = headerOf(buf);
        if (rest?.[1]) {
          buf += ";";
          i += rest[0].length;
          end();
        } else if (!/^(?:pub(?:\([^)]*\))?\s+)?(?:use|const|static|type|let)\b/.test(head)) {
          end();
        }
      }
      continue;
    }
    if (depth === 0) {
      if (c === "(" || c === "[") nest++;
      else if (c === ")" || c === "]") nest = Math.max(0, nest - 1);
      else if (c === ";" && nest === 0) {
        buf += c;
        i++;
        end();
        continue;
      }
    }
    buf += c;
    i++;
  }
  end();
  return { inner, statements };
}

/** The statement's text after its attributes, up to its first brace. */
function headerOf(text: string): string {
  const { text: rest } = splitAttrs(text.trim(), []);
  const brace = rest.indexOf("{");
  return (brace === -1 ? rest : rest.slice(0, brace)).trim();
}

/** Peel the leading `#[...]` attributes (and `#![...]`) off a statement. */
function splitAttrs(text: string, docs: string[]): Statement {
  const attrs: string[] = [];
  let rest = text;
  for (;;) {
    rest = rest.trimStart();
    if (!rest.startsWith("#[") && !rest.startsWith("#![")) break;
    let level = 0;
    let j = rest.indexOf("[");
    for (; j < rest.length; j++) {
      const ch = rest[j];
      if (ch === '"') {
        j++;
        while (j < rest.length && rest[j] !== '"') j += rest[j] === "\\" ? 2 : 1;
        continue;
      }
      if (ch === "[") level++;
      else if (ch === "]") {
        level--;
        if (level === 0) break;
      }
    }
    attrs.push(rest.slice(0, j + 1));
    rest = rest.slice(j + 1);
  }
  return { docs, attrs, text: rest.trim() };
}

/** What a `#[cfg(...)]` makes of an item: dropped (tests, fuzzing), or shown with its condition. */
function cfgOf(attrs: string[]): { skip: boolean; cfg: string[] } {
  const cfg: string[] = [];
  let skip = false;
  for (const a of attrs) {
    const m = /^#\[\s*cfg\s*\(([\s\S]*)\)\s*\]$/.exec(a);
    if (m) {
      const bare = m[1].replace(/"[^"]*"/g, '""');
      if (/\b(test|doctest|fuzzing)\b/.test(bare) && !/\bnot\s*\(/.test(bare)) skip = true;
      cfg.push(m[1].replace(/\s+/g, " ").trim());
    }
    if (/^#\[\s*doc\s*\(\s*hidden\s*\)\s*\]$/.test(a)) skip = true;
  }
  return { skip, cfg };
}

/** The first paragraph of a doc comment, as one line of Markdown. */
export function summary(lines: string[]): string {
  const para: string[] = [];
  for (const l of lines) {
    const t = l.trim();
    if (t.startsWith("```") || t.startsWith("#")) {
      if (para.length) break;
      if (t.startsWith("#")) continue;
      break;
    }
    if (!t) {
      if (para.length) break;
      continue;
    }
    para.push(t);
  }
  let s = para.join(" ");
  // Intra-doc links and Markdown links keep their text.
  s = s.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\[(`[^`]+`)\]/g, "$1")
    .replace(/\[([A-Za-z_][\w:]*(?:\(\))?)\]/g, "`$1`");
  return s.length > 400 ? s.slice(0, 397).replace(/\s\S*$/, "") + " …" : s;
}

export type ItemKind =
  | "struct"
  | "enum"
  | "trait"
  | "fn"
  | "type"
  | "constant"
  | "static"
  | "union"
  | "macro"
  | "derive"
  | "attr";

/** A public item: defined in its module, or re-exported into it. */
export interface ApiItem {
  kind: ItemKind | "module" | "reexport";
  name: string;
  doc: string;
  /** `cfg` conditions, verbatim. */
  cfg?: string[];
  deprecated?: boolean;
  /** For a re-export: the path it names, as written. */
  from?: string;
  /** docs.rs page of the item, or a docs.rs search when the page's path is not certain. */
  href: string;
}

export interface ApiModule {
  /** `rtci::peer_connection::configuration` */
  path: string;
  doc: string;
  cfg?: string[];
  items: ApiItem[];
}

export interface ApiCrate {
  crate: string;
  version: string;
  modules: ApiModule[];
}

interface ModSource {
  /** The file the module's own items live in. */
  file: string;
  /** For an inline module, its body; else read from `file`. */
  inline?: string;
  /** The directory its child modules' files are in. */
  childDir: string;
}

interface Parsed {
  inner: string[];
  statements: Statement[];
}

const KIND_RE =
  /^pub\s+(?:(?:unsafe|async|const|extern(?:\s+"[^"]*")?|default)\s+)*(struct|enum|trait|fn|type|const|static|union|mod)\s+(?:r#)?([A-Za-z_]\w*)/;
const PRIV_MOD_RE = /^(?:pub\s*\([^)]*\)\s+)?mod\s+(?:r#)?([A-Za-z_]\w*)/;
const DOC_KIND: Record<string, ItemKind> = {
  struct: "struct",
  enum: "enum",
  trait: "trait",
  fn: "fn",
  type: "type",
  const: "constant",
  static: "static",
  union: "union",
};

/** Walk a crate's public module tree from its `lib.rs` at the tag. */
export async function readCrateApi(
  src: TaggedSource,
  opts: { crate: string; version: string; libRs: string },
): Promise<ApiCrate> {
  const ident = opts.crate.replace(/-/g, "_");
  const base = `https://docs.rs/${opts.crate}/${opts.version}/${ident}`;
  const search = (name: string) => `${base}/?search=${encodeURIComponent(name)}`;
  const parsedCache = new Map<string, Parsed>();

  const parse = async (m: ModSource): Promise<Parsed> => {
    if (m.inline !== undefined) return scanStatements(m.inline);
    const hit = parsedCache.get(m.file);
    if (hit) return hit;
    const parsed = scanStatements(await src.read(m.file));
    parsedCache.set(m.file, parsed);
    return parsed;
  };

  /** The child module `name` declared by statement `st` inside module `parent`. */
  const childSource = async (parent: ModSource, st: Statement, name: string) => {
    const pathAttr = st.attrs.map((a) => /^#\[\s*path\s*=\s*"([^"]+)"\s*\]$/.exec(a)?.[1]).find(
      Boolean,
    );
    const brace = st.text.indexOf("{");
    const semi = st.text.indexOf(";");
    if (brace !== -1 && (semi === -1 || brace < semi)) {
      const body = st.text.slice(brace + 1, st.text.lastIndexOf("}"));
      return { file: parent.file, inline: body, childDir: `${parent.childDir}/${name}` };
    }
    const candidates = pathAttr
      ? [normalize(`${parent.childDir}/${pathAttr}`)]
      : [`${parent.childDir}/${name}.rs`, `${parent.childDir}/${name}/mod.rs`];
    for (const file of candidates) {
      if (await src.has(file)) {
        const isModRs = file.endsWith("/mod.rs") || !!pathAttr;
        const childDir = isModRs ? file.slice(0, file.lastIndexOf("/")) : file.slice(0, -3);
        return { file, childDir } as ModSource;
      }
    }
    return undefined;
  };

  /** The declared child modules of a module: name → its source and whether it is `pub`. */
  const childMods = async (m: ModSource) => {
    const out = new Map<string, { st: Statement; isPub: boolean }>();
    for (const st of (await parse(m)).statements) {
      const pub = KIND_RE.exec(st.text);
      if (pub && pub[1] === "mod") out.set(pub[2], { st, isPub: true });
      else {
        const priv = PRIV_MOD_RE.exec(st.text);
        if (priv) out.set(priv[1], { st, isPub: false });
      }
    }
    return out;
  };

  /** Find what `name` is in module `m`: a defined item, a module, or (one level on) a re-export. */
  const resolveIn = async (
    m: ModSource,
    name: string,
    hops: number,
  ): Promise<{ kind: ItemKind | "module"; doc: string; defined: boolean } | undefined> => {
    const parsed = await parse(m);
    for (const st of parsed.statements) {
      if (cfgOf(st.attrs).skip) continue;
      const k = KIND_RE.exec(st.text);
      if (k && k[2] === name) {
        if (k[1] === "mod") {
          const child = await childSource(m, st, name);
          const doc = st.docs.length || !child ? summary(st.docs) : summary(
            (await parse(child)).inner,
          );
          return { kind: "module", doc, defined: true };
        }
        return { kind: DOC_KIND[k[1]], doc: summary(st.docs), defined: true };
      }
    }
    if (hops > 0) {
      for (const st of parsed.statements) {
        if (!/^pub\s+use\b/.test(st.text) || cfgOf(st.attrs).skip) continue;
        for (const u of flattenUse(st.text)) {
          if ((u.alias ?? u.segments.at(-1)) !== name || u.segments.at(-1) === "*") continue;
          const target = await walk(m, u.segments.slice(0, -1));
          if (target) {
            const r = await resolveIn(target.mod, u.segments.at(-1)!, hops - 1);
            if (r) return { ...r, defined: false };
          }
        }
      }
    }
    return undefined;
  };

  // Module sources by their path within the crate (`[]` is the root).
  const root: ModSource = {
    file: opts.libRs,
    childDir: opts.libRs.slice(0, opts.libRs.lastIndexOf("/")),
  };
  const parentOf = new Map<ModSource, ModSource>();

  /** Follow module segments (`crate`, `self`, `super`, names) from `from`; whether all were `pub`. */
  const walk = async (
    from: ModSource,
    segments: string[],
  ): Promise<{ mod: ModSource; allPub: boolean } | undefined> => {
    let cur = from;
    let allPub = true;
    for (const [idx, seg] of segments.entries()) {
      if (seg === "crate" && idx === 0) {
        cur = root;
        continue;
      }
      if (seg === "self") continue;
      if (seg === "super") {
        const p = parentOf.get(cur);
        if (!p) return undefined;
        cur = p;
        continue;
      }
      const decl = (await childMods(cur)).get(seg);
      if (!decl) return undefined;
      const child = await childSource(cur, decl.st, seg);
      if (!child) return undefined;
      parentOf.set(child, cur);
      allPub &&= decl.isPub;
      cur = child;
    }
    return { mod: cur, allPub };
  };

  const modules: ApiModule[] = [];

  const visit = async (m: ModSource, path: string[], doc: string, cfg: string[] | undefined) => {
    const parsed = await parse(m);
    const modPath = [ident, ...path].join("::");
    const pageBase = [base, ...path].join("/");
    const items: ApiItem[] = [];
    const children: Array<{ src: ModSource; name: string; doc: string; cfg?: string[] }> = [];
    const locals = await childMods(m);
    for (const st of parsed.statements) {
      const { skip, cfg: itemCfg } = cfgOf(st.attrs);
      if (skip) continue;
      const deprecated = st.attrs.some((a) => /^#\[\s*deprecated\b/.test(a)) || undefined;
      const extra = {
        ...(itemCfg.length ? { cfg: itemCfg } : {}),
        ...(deprecated ? { deprecated } : {}),
      };
      // Procedural macros (a proc-macro crate's root).
      const pm = st.attrs.map((a) =>
        /^#\[\s*proc_macro_derive\s*\(\s*([A-Za-z_]\w*)/.exec(a)?.[1] ??
          (/^#\[\s*proc_macro_attribute\s*\]$/.test(a) ? "#attr" : undefined) ??
          (/^#\[\s*proc_macro\s*\]$/.test(a) ? "#bang" : undefined)
      ).find(Boolean);
      if (pm) {
        const fname = /^pub\s+fn\s+([A-Za-z_]\w*)/.exec(st.text)?.[1];
        if (!fname) continue;
        const kind: ItemKind = pm === "#attr" ? "attr" : pm === "#bang" ? "macro" : "derive";
        const name = kind === "derive" ? pm : fname;
        items.push({
          kind,
          name,
          doc: summary(st.docs),
          href: `${pageBase}/${kind}.${name}.html`,
          ...extra,
        });
        continue;
      }
      if (/^macro_rules!\s*([A-Za-z_]\w*)/.test(st.text)) {
        if (!st.attrs.some((a) => /macro_export/.test(a))) continue;
        const name = /^macro_rules!\s*([A-Za-z_]\w*)/.exec(st.text)![1];
        // `#[macro_export]` macros live at the crate root.
        items.push({
          kind: "macro",
          name,
          doc: summary(st.docs),
          href: `${base}/macro.${name}.html`,
          ...extra,
        });
        continue;
      }
      const k = KIND_RE.exec(st.text);
      if (k) {
        const [, kw, name] = k;
        if (kw === "mod") {
          const child = await childSource(m, st, name);
          if (!child) continue;
          parentOf.set(child, m);
          const childDoc = st.docs.length ? summary(st.docs) : summary((await parse(child)).inner);
          children.push({
            src: child,
            name,
            doc: childDoc,
            cfg: itemCfg.length ? itemCfg : undefined,
          });
          items.push({
            kind: "module",
            name,
            doc: childDoc,
            href: `${pageBase}/${name}/index.html`,
            ...extra,
          });
          continue;
        }
        const kind = DOC_KIND[kw];
        items.push({
          kind,
          name,
          doc: summary(st.docs),
          href: `${pageBase}/${kind}.${name}.html`,
          ...extra,
        });
        continue;
      }
      if (/^pub\s+use\b/.test(st.text)) {
        for (const u of flattenUse(st.text)) {
          const last = u.segments.at(-1)!;
          const shown = u.alias ?? last;
          const from = u.segments.join("::");
          const first = u.segments[0];
          const local = first === "crate" || first === "self" || first === "super" ||
            locals.has(first);
          if (last === "*") {
            // A glob of a private local module: its public items are inlined here.
            const target = local ? await walk(m, u.segments.slice(0, -1)) : undefined;
            if (target && !target.allPub) {
              for (const st2 of (await parse(target.mod)).statements) {
                if (cfgOf(st2.attrs).skip) continue;
                const k2 = KIND_RE.exec(st2.text);
                if (!k2 || k2[1] === "mod") continue;
                const kind = DOC_KIND[k2[1]];
                items.push({
                  kind,
                  name: k2[2],
                  doc: summary(st2.docs),
                  href: `${pageBase}/${kind}.${k2[2]}.html`,
                  ...extra,
                });
              }
            } else {
              items.push({
                kind: "reexport",
                name: `${from}`,
                doc: "",
                from,
                href: search(u.segments.at(-2) ?? from),
                ...extra,
              });
            }
            continue;
          }
          if (shown === "_") continue;
          if (local) {
            const target = await walk(m, u.segments.slice(0, -1));
            const r = target ? await resolveIn(target.mod, last, 2) : undefined;
            if (r && r.kind !== "module" && target && !target.allPub && r.defined && !u.alias) {
              // Defined in a private module and named here: docs.rs shows it at this path.
              items.push({
                kind: r.kind,
                name: shown,
                doc: r.doc,
                from,
                href: `${pageBase}/${r.kind}.${shown}.html`,
                ...extra,
              });
              continue;
            }
            items.push({
              kind: "reexport",
              name: shown,
              doc: r?.doc ?? "",
              from,
              href: search(shown),
              ...extra,
            });
            continue;
          }
          items.push({
            kind: "reexport",
            name: shown,
            doc: "",
            from,
            href: search(shown),
            ...extra,
          });
        }
      }
    }
    modules.push({ path: modPath, doc, ...(cfg?.length ? { cfg } : {}), items });
    for (const c of children) {
      await visit(c.src, [...path, c.name], c.doc, c.cfg);
    }
  };

  const rootParsed = await parse(root);
  await visit(root, [], summary(rootParsed.inner), undefined);
  return { crate: opts.crate, version: opts.version, modules };
}

/** `pub use a::{b, c::{d as e, *}};` → `[a,b]`, `[a,c,d] as e`, `[a,c,*]`. */
export function flattenUse(text: string): Array<{ segments: string[]; alias?: string }> {
  const out: Array<{ segments: string[]; alias?: string }> = [];
  const tree = text.replace(/^pub\s+use\s+/, "").replace(/;\s*$/, "")
    .replace(/\s+as\s+/g, " as ").replace(/\s*([{},])\s*/g, "$1").replace(/\s*::\s*/g, "::");
  walkTreeSpaced([], tree, out);
  return out;
}

function walkTreeSpaced(
  prefix: string[],
  s: string,
  out: Array<{ segments: string[]; alias?: string }>,
) {
  const brace = s.indexOf("{");
  if (brace === -1) {
    const m = /^(.*?)(?: as ([A-Za-z_]\w*))?$/.exec(s.trim())!;
    const segs = [...prefix, ...m[1].split("::").map((x) => x.trim()).filter(Boolean)];
    if (segs.at(-1) === "self") segs.pop();
    if (segs.length) out.push({ segments: segs, ...(m[2] ? { alias: m[2] } : {}) });
    return;
  }
  const head = s.slice(0, brace).split("::").map((x) => x.trim()).filter(Boolean);
  const inner = s.slice(brace + 1, s.lastIndexOf("}"));
  let level = 0;
  let start = 0;
  for (let i = 0; i <= inner.length; i++) {
    const ch = inner[i];
    if (ch === "{") level++;
    else if (ch === "}") level--;
    else if ((ch === "," && level === 0) || i === inner.length) {
      const part = inner.slice(start, i).trim();
      if (part) walkTreeSpaced([...prefix, ...head], part, out);
      start = i + 1;
    }
  }
}
