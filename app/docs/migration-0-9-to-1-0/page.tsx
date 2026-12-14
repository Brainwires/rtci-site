// Upgrading from 0.9 to 1.0: rtci's docs/migration-0.9-to-1.0.md at the release tag, rendered
// verbatim (vendored by scripts/sync.ts), with its relative links pointed at site pages or GitHub.
import { DocsShell, Html } from "../../../components/ui.tsx";
import { readVendored, renderVendored, stripTitle } from "../../../lib/markdown.ts";
import { tocFromHtml } from "../../../lib/toc.ts";
import { blobAt, RTCI } from "../../../lib/site.ts";

export const metadata = {
  title: "Upgrading from 0.9 to 1.0",
  description:
    "Upgrading from rtci 0.9.x to 1.0.0: zero breaking API changes across all 26 published crates, plus VideoToolbox H.264 profile/QP controls and clean-sweep performance improvements.",
};

const SRC = "docs/migration-0.9-to-1.0.md";

export default async function Migration09To10() {
  const html = renderVendored(stripTitle(await readVendored("rtci", SRC)), "rtci", SRC);
  return (
    <DocsShell
      active="migration-0-9-to-1-0"
      title="Upgrading from 0.9 to 1.0"
      lead={`Drop-in upgrade guide from 0.9.x to 1.0.0 (zero breaking changes): rtci's ${SRC} at ${RTCI.tag}, verbatim.`}
      toc={tocFromHtml(html).filter((t) => t.level === 2)}
    >
      <p class="generated-note">
        Rendered from <a href={blobAt("rtci", SRC)} rel="noopener">{SRC}</a> at {RTCI.tag}.
      </p>
      <Html html={html} />
    </DocsShell>
  );
}
