// The API reference index: one card per crate, generated from data/api.json.
import { DocsShell } from "../../../components/ui.tsx";
import { API, crateInfo, CRATES, FFI_CALLS, itemCount } from "../../../lib/api.ts";
import { docsRs, FFI, HOST, RTCI } from "../../../lib/site.ts";

export const metadata = {
  title: "API reference",
  description:
    "The public API of rtci, every rtci-* crate, rtci-host and rtci-ffi, organised by crate and module, generated from the released sources, with links to docs.rs.",
};

export default function ApiIndex() {
  return (
    <DocsShell
      active="api"
      title="API reference"
      lead={`The public modules and items of each crate at its release (rtci ${RTCI.version}, rtci-host ${HOST.version}, rtci-ffi ${FFI.version}), generated from the tagged sources. Every item links to its docs.rs page for signatures and full documentation.`}
    >
      <p>
        How it is made: <code>scripts/sync.ts</code> reads each crate&apos;s <code>lib.rs</code>
        {" "}
        at the release tag and follows its <code>pub mod</code>{" "}
        declarations, listing the public items each module defines at its top level, with the first
        paragraph of their doc comments, and its <code>pub use</code>{" "}
        re-exports. Items made by macros, and methods, are not listed here: docs.rs has the complete
        reference ( <a href={docsRs("rtci", RTCI.version)} rel="noopener">rtci on docs.rs</a>).
      </p>
      <div class="api-index">
        {API.map((c) => {
          const info = crateInfo(c.crate);
          return (
            <a key={c.crate} class="api-card" href={`/docs/api/${c.crate}`}>
              <span class="api-card-head">
                <code>{c.crate}</code>
                <span class="api-card-count">
                  {c.modules.length} mod · {itemCount(c)} items
                </span>
              </span>
              <span class="api-card-blurb">{info?.description}</span>
            </a>
          );
        })}
        <a class="api-card" href="/docs/api/rtci-ffi">
          <span class="api-card-head">
            <code>rtci-ffi</code>
            <span class="api-card-count">{FFI_CALLS.calls.length} calls</span>
          </span>
          <span class="api-card-blurb">{CRATES.ffi.description}</span>
        </a>
      </div>
    </DocsShell>
  );
}
