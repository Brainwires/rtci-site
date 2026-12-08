// Congestion control vs GoogCC: rtci's docs/congestion-control.md at the release tag, rendered verbatim (vendored by scripts/sync.ts), with
// its relative links pointed at GitHub at the tag.
import { DocsShell, Html } from "../../../components/ui.tsx";
import { readVendored, renderVendored, stripTitle } from "../../../lib/markdown.ts";
import { tocFromHtml } from "../../../lib/toc.ts";
import { blobAt, RTCI } from "../../../lib/site.ts";

export const metadata = {
  title: "Congestion control vs GoogCC",
  description:
    "What rtci's congestion control does, how each piece maps to libwebrtc's GoogCC, LossBasedBweV2 and its defaults, and what is measured: the release's docs/congestion-control.md.",
};

const SRC = "docs/congestion-control.md";

export default async function GoogCc() {
  const html = renderVendored(stripTitle(await readVendored("rtci", SRC)), "rtci", SRC);
  return (
    <DocsShell
      active="goog-cc"
      title="Congestion control vs GoogCC"
      lead={`What the congestion controller does, how it maps to libwebrtc's GoogCC, LossBasedBweV2, and what is measured: rtci's ${SRC} at ${RTCI.tag}, verbatim.`}
      toc={tocFromHtml(html).filter((t) => t.level === 2)}
    >
      <p class="generated-note">
        Rendered from <a href={blobAt("rtci", SRC)} rel="noopener">{SRC}</a> at {RTCI.tag}.
      </p>
      <Html html={html} />
    </DocsShell>
  );
}
