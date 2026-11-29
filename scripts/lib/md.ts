// Read the structure of a Markdown document: its `##` sections, and the GitHub-style tables
// and prose of each. Cells are kept as Markdown source; the site renders them.

export interface MdTable {
  columns: string[];
  rows: string[][];
}

export interface MdSection {
  /** The heading text (Markdown), without the `##`. */
  heading: string;
  level: number;
  /** Prose blocks and tables, in document order. */
  blocks: Array<{ kind: "text"; md: string } | { kind: "table"; table: MdTable }>;
}

/** Split one table row into its cells (GFM: an unescaped `|` separates cells). */
export function splitRow(line: string): string[] {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1);
  const cells: string[] = [];
  let cur = "";
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "\\" && s[i + 1] === "|") {
      cur += "|";
      i++;
      continue;
    }
    if (s[i] === "|") {
      cells.push(cur.trim());
      cur = "";
      continue;
    }
    cur += s[i];
  }
  cells.push(cur.trim());
  return cells;
}

/** The document's sections at `level` (`##` = 2) and below, with a leading untitled one. */
export function sections(src: string, level = 2): MdSection[] {
  const lines = src.replace(/\r\n/g, "\n").split("\n");
  const out: MdSection[] = [{ heading: "", level: 1, blocks: [] }];
  let text: string[] = [];
  let fenced = false;
  const flushText = () => {
    const md = text.join("\n").trim();
    if (md) out[out.length - 1].blocks.push({ kind: "text", md });
    text = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*```/.test(line)) fenced = !fenced;
    const h = !fenced && /^(#{2,6})\s+(.*)$/.exec(line);
    if (h && h[1].length <= level) {
      flushText();
      out.push({ heading: h[2].trim(), level: h[1].length, blocks: [] });
      continue;
    }
    if (
      !fenced && line.trim().startsWith("|") && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1] ?? "")
    ) {
      flushText();
      const columns = splitRow(line);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      i--;
      out[out.length - 1].blocks.push({ kind: "table", table: { columns, rows } });
      continue;
    }
    text.push(line);
  }
  flushText();
  return out;
}
