// Frame-level media API: rtci's docs/media.md at the release tag, rendered verbatim (vendored by scripts/sync.ts), with
// its relative links pointed at GitHub at the tag.
import { DocsShell, Html } from "../../../components/ui.tsx";
import { readVendored, renderVendored, stripTitle } from "../../../lib/markdown.ts";
import { tocFromHtml } from "../../../lib/toc.ts";
import { blobAt, RTCI } from "../../../lib/site.ts";

export const metadata = {
  title: "Frame-level media API",
  description:
    "Encoded frames in and out of a peer connection: FrameSender and FrameReceiver, what each codec gets on the wire, simulcast, SVC, the receive side's waits and key-frame policy, and moving from write_rtp: the release's docs/media.md.",
};

const SRC = "docs/media.md";

export default async function FrameApi() {
  const html = renderVendored(stripTitle(await readVendored("rtci", SRC)), "rtci", SRC);
  return (
    <DocsShell
      active="frame-api"
      title="Frame-level media API"
      lead={`Encoded frames in and out of a negotiated sender or receiver, with simulcast and SVC, for an application with an encoder of its own: rtci's ${SRC} at ${RTCI.tag}, verbatim.`}
      toc={tocFromHtml(html).filter((t) => t.level === 2)}
    >
      <p class="generated-note">
        Rendered from <a href={blobAt("rtci", SRC)} rel="noopener">{SRC}</a> at {RTCI.tag}.
      </p>
      <Html html={html} />
    </DocsShell>
  );
}
