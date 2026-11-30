// Conformance: the audit's counts as released (data/conformance.json, from
// docs/conformance/audit/COUNTS.md at the tag), the README's Status section verbatim, and the
// open MUST rows' arithmetic from OPEN-MUST.md (vendored).
import { DocsShell, Html } from "../../../components/ui.tsx";
import { readVendored, renderInline, renderVendored } from "../../../lib/markdown.ts";
import { blobAt, RTCI, treeAt } from "../../../lib/site.ts";
import conformance from "../../../data/conformance.json" with { type: "json" };

export const metadata = {
  title: "Conformance",
  description:
    "How rtci is audited clause by clause against the WebRTC specifications, the counts as released, how the defaults follow the RFCs, and the interop gate.",
};

type Table = { columns: string[]; rows: string[][] };

function T({ table, cls }: { table: Table; cls?: string }) {
  return (
    <div class="table-wrap">
      <table class={cls}>
        <thead>
          <tr>
            {table.columns.map((c, i) => (
              <th key={i} dangerouslySetInnerHTML={{ __html: renderInline(c) }} />
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td
                  key={j}
                  dangerouslySetInnerHTML={{
                    __html: renderInline(c, "rtci", "docs/conformance/audit/COUNTS.md"),
                  }}
                />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const AUDIT = "docs/conformance/audit";

export default async function Conformance() {
  const openMust = await readVendored("rtci", `${AUDIT}/OPEN-MUST.md`);
  const arithmetic = /## Arithmetic\n([\s\S]*?)\n## /.exec(openMust)?.[1] ?? "";
  return (
    <DocsShell
      active="conformance"
      title="Conformance"
      lead={`rtci ${RTCI.version} is audited clause by clause against ${conformance.specFiles.length} specifications. Every number on this page is copied from the audit's generated files at ${RTCI.tag}.`}
    >
      <h2>Status, in the README&apos;s words</h2>
      <blockquote class="quoted">
        <Html html={renderVendored(conformance.readmeStatus, "rtci", "README.md")} />
      </blockquote>
      <p class="generated-note">
        The README&apos;s "Status" section at {RTCI.tag}, verbatim.
      </p>

      <h2>What the audit is</h2>
      <p>
        One file per specification under{" "}
        <a href={treeAt("rtci", AUDIT)} rel="noopener">{AUDIT}</a>: the W3C WebRTC API, statistics,
        extensions, encoded transform and SVC specifications, and the IETF RFCs and drafts WebRTC
        uses. Each normative clause that binds an implementation of the kind this engine is
        (endpoint; client for TURN and STUN) is a row with its level (MUST, SHOULD, MAY, or a
        procedure step), a verdict, the code and the test. A verdict is decided by reading the code
        and the test; when unsure, the lower verdict (
        <a href={blobAt("rtci", `${AUDIT}/RULES.md`)} rel="noopener">RULES.md</a>).
      </p>
      <p>
        Verdicts, as COUNTS.md defines them: <code>tested</code>; <code>setting</code>{" "}
        (the RFC behaviour is implemented and tested, selected by a named setting; the default
        differs because a named browser cell or deployed peer cannot interoperate with it);{" "}
        <code>conflict</code>{" "}
        (two specifications conflict; the clause&apos;s form is a named setting, the W3C form that
        governs the API is the default, both tested); <code>untested</code>, <code>partial</code>,
        {" "}
        <code>missing</code>, <code>violated</code>; and <code>n/a</code>{" "}
        (the clause does not bind this engine). <code>scripts/audit-count.py</code>{" "}
        counts the tables and CI runs it with <code>--check</code>.
      </p>

      <h2>The counts as released</h2>
      <p>
        Of the rows that bind the engine (all but <code>n/a</code>): "RFC behaviour tested" counts
        {" "}
        <code>tested</code> + <code>setting</code> +{" "}
        <code>conflict</code>, "tested as the default" counts <code>tested</code> alone.
      </p>
      <T table={conformance.rfcBehaviour as Table} />
      <h3>Every verdict</h3>
      <T table={conformance.total as Table} />
      <details class="perfile">
        <summary>Per specification file ({conformance.perFile.rows.length} rows)</summary>
        <T table={conformance.perFile as Table} cls="small" />
      </details>
      <p class="generated-note">
        From <a href={blobAt("rtci", `${AUDIT}/COUNTS.md`)} rel="noopener">COUNTS.md</a> at{" "}
        {RTCI.tag}.
      </p>

      <h2>Open MUST rows</h2>
      <Html html={renderVendored(arithmetic, "rtci", `${AUDIT}/OPEN-MUST.md`)} />
      <p>
        Each open row, its class and what would close it:{" "}
        <a href={blobAt("rtci", `${AUDIT}/OPEN-MUST.md`)} rel="noopener">OPEN-MUST.md</a>.
      </p>

      <h2>How the defaults follow the RFCs</h2>
      <p>
        The defaults follow the RFCs, MUST and SHOULD alike, except where a named browser or
        deployed peer cannot interoperate with the RFC form (the audit&apos;s <code>setting</code>
        {" "}
        rows), the <code>conflict</code>{" "}
        rows where a W3C specification governing the API wins, and the standing departures listed
        in{" "}
        <a href={blobAt("rtci", "docs/conformance.md")} rel="noopener">docs/conformance.md</a>{" "}
        each with its ground and the setting that gives the RFC form. A default that is not the
        RFC text is justified first by the standards bodies&apos; current work (errata, bis drafts,
        W3C candidate corrections), then by what libwebrtc as shipped in Chrome does, then by a
        measurement recorded in the repository; where none of these supports it, the
        documentation says it is a choice of rtci&apos;s default profile. Every one of these is a setting, and the{" "}
        <code>StrictRfc</code>{" "}
        profile selects the RFC forms (it does not interoperate with browsers). The full list, with
        each value per profile:{" "}
        <a href="/docs/profiles">
          Behaviour profiles
        </a>.
      </p>

      <h2>The interop gate</h2>
      <p>
        The browser cells (Chromium, Firefox, WebKit) and the independent-peer cells (Pion, str0m,
        aiortc) run in the test environment; <code>interop/gate.mjs</code>{" "}
        fails the run unless every cell is a pass or a cited n/a. A known engine gap stands as a
        marked expected failure until the cell starts passing, and a scenario a peer&apos;s stack
        cannot express is <code>na-peer</code>{" "}
        with a citation, never a silent skip. The release&apos;s matrix and findings:{" "}
        <a href="/docs/interop">Interoperability</a>.
      </p>

      <h2>Other evidence</h2>
      <ul>
        <li>
          <a href={blobAt("rtci", "docs/conformance.md")} rel="noopener">docs/conformance.md</a>:
          one row per claim (README feature list, FORK.md, public options, the default SDP, the
          statistics members) with its specification section, code and test.
        </li>
        <li>
          <a href={blobAt("rtci", "docs/test-exclusions.md")} rel="noopener">
            docs/test-exclusions.md
          </a>{" "}
          and{" "}
          <a href={blobAt("rtci", "docs/upstream-test-parity.md")} rel="noopener">
            docs/upstream-test-parity.md
          </a>: every test runs, and every upstream test is accounted for.
        </li>
        <li>
          <a href={blobAt("rtci", "docs/conformance/spec-issues.md")} rel="noopener">
            docs/conformance/spec-issues.md
          </a>: defects found in the specifications themselves.
        </li>
      </ul>
      <p>
        Not implemented, by design: media encoding, decoding, capture and playout (the engine is a
        transport), a TURN server, and DTLS renegotiation (refused: RFC 8827 section 6.5).
      </p>
    </DocsShell>
  );
}
