// Stability & path to 1.0: rtci's docs/stability.md at the release tag, rendered verbatim
// (vendored by scripts/sync.ts), with its relative links pointed at site pages or GitHub at the tag.
import { DocsShell, Html } from "../../../components/ui.tsx";
import { readVendored, renderVendored, stripTitle } from "../../../lib/markdown.ts";
import { tocFromHtml } from "../../../lib/toc.ts";
import { blobAt, RTCI } from "../../../lib/site.ts";

export const metadata = {
  title: "Stability, MSRV & path to 1.0",
  description:
    "SemVer commitment, workspace crate stability tiers, MSRV policy, deprecation rules and the pre-1.0 stabilisation checklist: the release's docs/stability.md.",
};

const SRC = "docs/stability.md";

export default async function Stability() {
  const html = renderVendored(stripTitle(await readVendored("rtci", SRC)), "rtci", SRC);
  return (
    <DocsShell
      active="stability"
      title="Stability, MSRV & path to 1.0"
      lead={`Crate stability tiers, MSRV policy, deprecation rules and the graduation bar for 1.0.0: rtci's ${SRC} at ${RTCI.tag}, verbatim.`}
      toc={tocFromHtml(html).filter((t) => t.level === 2)}
    >
      <p class="generated-note">
        Rendered from <a href={blobAt("rtci", SRC)} rel="noopener">{SRC}</a> at {RTCI.tag}.
      </p>
      <Html html={html} />
    </DocsShell>
  );
}
