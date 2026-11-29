// Behaviour profiles: generated. data/profiles.json is rtci's docs/behaviour-profiles.md at the
// release tag, read into sections and tables by scripts/sync.ts (which checks the document's own
// counts against its table). That document is itself generated from the table in the code
// (src/peer_connection/configuration/behaviour_profile.rs) and checked by rtci's CI.
import { DocsShell, Html } from "../../../components/ui.tsx";
import { renderInline, renderVendored } from "../../../lib/markdown.ts";
import { blobAt, RTCI } from "../../../lib/site.ts";
import profiles from "../../../data/profiles.json" with { type: "json" };

export const metadata = {
  title: "Behaviour profiles",
  description:
    "Every governed rtci default with its setting, clause and value in the Rfc, Chrome, StrictRfc and Performance profiles, generated from the release's docs/behaviour-profiles.md.",
};

const SRC = "docs/behaviour-profiles.md";
type Block = { kind: "text"; md: string } | {
  kind: "table";
  table: { columns: string[]; rows: string[][] };
};
type Section = { heading: string; blocks: Block[] };
const SECTIONS = profiles.sections as Section[];

const cell = (md: string) => (
  <span dangerouslySetInnerHTML={{ __html: renderInline(md, "rtci", SRC) }} />
);
const plain = (s: string) => s.replace(/`/g, "").replace(/\*\*/g, "");
const idOf = (heading: string) =>
  /^1a\./.test(heading)
    ? "what-performance-changes"
    : plain(heading).toLowerCase().replace(/^\d+[a-z]?\.\s*/, "").replace(/\(\d+\)/, "")
      .replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-");

function GenericTable({ table }: { table: { columns: string[]; rows: string[][] } }) {
  return (
    <div class="table-wrap">
      <table>
        <thead>
          <tr>{table.columns.map((c, i) => <th key={i}>{cell(c)}</th>)}</tr>
        </thead>
        <tbody>
          {table.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{cell(c)}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  );
}

/** Section 1, grouped by the behaviour id's prefix (`ice.`, `dtls.`, ...). */
function Governed({ table }: { table: { columns: string[]; rows: string[][] } }) {
  const cols = table.columns.map(plain);
  const at = (n: string) => cols.indexOf(n);
  const [iB, iS, iC, iR, iCh, iSt, iP, iSrc] = [
    "Behaviour",
    "Setting",
    "Clause",
    "Rfc",
    "Chrome",
    "StrictRfc",
    "Performance",
    "Source of the Chrome value",
  ].map(at);
  const groups = new Map<string, string[][]>();
  for (const r of table.rows) {
    const g = plain(r[iB]).split(".")[0];
    groups.set(g, [...(groups.get(g) ?? []), r]);
  }
  return (
    <>
      <p class="group-index">
        {[...groups.keys()].map((g, i) => (
          <span key={g}>
            {i > 0 && " · "}
            <a href={`#group-${g}`}>
              <code>{g}</code> ({groups.get(g)!.length})
            </a>
          </span>
        ))}
      </p>
      {[...groups.entries()].map(([g, rows]) => (
        <section key={g} class="profile-group">
          <h3 id={`group-${g}`}>
            <code>{g}.*</code>
          </h3>
          <div class="table-wrap">
            <table class="profiles">
              <thead>
                <tr>
                  <th>Behaviour / setting / clause</th>
                  <th>Rfc</th>
                  <th>Chrome</th>
                  <th>StrictRfc</th>
                  <th>Performance</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r[iB]} id={plain(r[iB])}>
                    <td>
                      <div class="beh">{cell(r[iB])}</div>
                      <div class="setting">
                        <span class="sep">; setting:</span>
                        {cell(r[iS])}
                      </div>
                      <div class="clause">
                        <span class="sep">; clause:</span>
                        {cell(r[iC])}
                      </div>
                      {iSrc >= 0 && r[iSrc] && (
                        <details class="chrome-src">
                          <summary>Source of the Chrome value</summary>
                          <span class="sep">:</span>
                          {cell(r[iSrc])}
                        </details>
                      )}
                    </td>
                    <td class="val">{cell(r[iR])}</td>
                    {[iCh, iSt, iP].map((i) => (
                      <td key={i} class={r[i] !== r[iR] ? "val differs" : "val"}>{cell(r[i])}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </>
  );
}

export default function Profiles() {
  const [intro, ...rest] = SECTIONS;
  const introMd = intro.blocks.map((b) => (b.kind === "text" ? b.md : "")).join("\n\n")
    .replace(/^#\s+Behaviour profiles\s*\n/, "");
  const toc = rest.map((s) => ({ id: idOf(s.heading), text: plain(s.heading), level: 2 as const }));
  return (
    <DocsShell
      active="profiles"
      title="Behaviour profiles"
      lead={`rtci ${RTCI.version}: ${profiles.counts.governed} governed behaviours. The Chrome value differs from Rfc in ${profiles.counts.chrome}, StrictRfc in ${profiles.counts.strictRfc}, Performance in ${profiles.counts.performance}. Generated from the release's ${SRC}.`}
      toc={toc}
    >
      <p class="generated-note">
        This page is generated from <a href={blobAt("rtci", SRC)} rel="noopener">{SRC}</a> at{" "}
        {RTCI.tag}, which rtci generates from the table in its code and checks in CI. A value is
        what <code>{"{:?}"}</code> of the setting writes. Highlighted cells differ from{" "}
        <code>Rfc</code>.
      </p>
      <Html html={renderVendored(introMd, "rtci", SRC)} />
      <div class="profile-sections">
        {rest.map((s) => (
          <section key={s.heading}>
            <h2
              id={idOf(s.heading)}
              dangerouslySetInnerHTML={{
                __html: renderInline(s.heading.replace(/^(\d+[a-z]?)\./, "$1\\.")),
              }}
            />
            {s.blocks.map((b, i) =>
              b.kind === "text"
                ? <Html key={i} html={renderVendored(b.md, "rtci", SRC)} />
                : /^1\. /.test(s.heading)
                ? <Governed key={i} table={b.table} />
                : <GenericTable key={i} table={b.table} />
            )}
          </section>
        ))}
      </div>
    </DocsShell>
  );
}
