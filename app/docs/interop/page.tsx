// Interoperability: rtci's docs/interop.md at the release tag, rendered verbatim (vendored by
// scripts/sync.ts), with its relative links pointed at GitHub at the tag.
import { DocsShell, Html } from "../../../components/ui.tsx";
import { readVendored, renderVendored, stripTitle } from "../../../lib/markdown.ts";
import { tocFromHtml } from "../../../lib/toc.ts";
import { blobAt, RTCI } from "../../../lib/site.ts";

export const metadata = {
  title: "Interoperability",
  description:
    "What rtci has been run against (browsers, Pion, str0m, aiortc, libdatachannel, GStreamer, native libwebrtc, webrtc-rs, mediasoup, Janus, LiveKit), how each cell runs, the matrix and the findings: the release's docs/interop.md.",
};

const SRC = "docs/interop.md";

export default async function Interop() {
  const html = renderVendored(stripTitle(await readVendored("rtci", SRC)), "rtci", SRC);
  return (
    <DocsShell
      active="interop"
      title="Interoperability"
      lead={`What the engine has been run against, how, and what each peer negotiated: rtci's ${SRC} at ${RTCI.tag}, verbatim.`}
      toc={tocFromHtml(html).filter((t) => t.level === 2)}
    >
      <p class="generated-note">
        Rendered from <a href={blobAt("rtci", SRC)} rel="noopener">{SRC}</a> at{" "}
        {RTCI.tag}. Round and run numbers are the repository&apos;s test-environment runs.
      </p>
      <Html html={html} />
    </DocsShell>
  );
}
