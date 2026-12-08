// Observability: rtci's docs/observability.md at the release tag, rendered verbatim (vendored by
// scripts/sync.ts), with its relative links pointed at GitHub at the tag.
import { DocsShell, Html } from "../../../components/ui.tsx";
import { readVendored, renderVendored, stripTitle } from "../../../lib/markdown.ts";
import { tocFromHtml } from "../../../lib/toc.ts";
import { blobAt, RTCI } from "../../../lib/site.ts";

export const metadata = {
  title: "Observability",
  description:
    "Seeing a call from the application: the tracing feature's spans and events, the event log and plaintext capture to pcapng, all within the sans-I/O rules: the release's docs/observability.md.",
};

const SRC = "docs/observability.md";

export default async function Observability() {
  const html = renderVendored(stripTitle(await readVendored("rtci", SRC)), "rtci", SRC);
  return (
    <DocsShell
      active="observability"
      title="Observability"
      lead={`Spans and events, an event log and plaintext capture, with no clock read and no I/O: rtci's ${SRC} at ${RTCI.tag}, verbatim.`}
      toc={tocFromHtml(html).filter((t) => t.level === 2)}
    >
      <p class="generated-note">
        Rendered from <a href={blobAt("rtci", SRC)} rel="noopener">{SRC}</a> at {RTCI.tag}.
      </p>
      <Html html={html} />
    </DocsShell>
  );
}
