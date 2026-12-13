// Performance & benchmarks: rtci's docs/performance.md at the release tag, rendered verbatim
// (vendored by scripts/sync.ts), with its relative links pointed at site pages or GitHub at the tag.
import { DocsShell, Html } from "../../../components/ui.tsx";
import { readVendored, renderVendored, stripTitle } from "../../../lib/markdown.ts";
import { tocFromHtml } from "../../../lib/toc.ts";
import { blobAt, RTCI } from "../../../lib/site.ts";

export const metadata = {
  title: "Performance & benchmarks",
  description:
    "Measured performance decisions, allocation budgets, and comparative 6-stack WebRTC benchmarks for rtci: the release's docs/performance.md.",
};

const SRC = "docs/performance.md";

export default async function Performance() {
  const html = renderVendored(stripTitle(await readVendored("rtci", SRC)), "rtci", SRC);
  return (
    <DocsShell
      active="performance"
      title="Performance & benchmarks"
      lead={`Measured performance decisions and comparative multi-stack benchmarks: rtci's ${SRC} at ${RTCI.tag}, verbatim.`}
      toc={tocFromHtml(html).filter((t) => t.level === 2)}
    >
      <p class="generated-note">
        Rendered from <a href={blobAt("rtci", SRC)} rel="noopener">{SRC}</a> at {RTCI.tag}.
      </p>
      <Html html={html} />
    </DocsShell>
  );
}
