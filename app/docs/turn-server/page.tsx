// TURN server: rtci's docs/turn-server.md at the release tag, rendered verbatim (vendored by scripts/sync.ts), with
// its relative links pointed at GitHub at the tag.
import { DocsShell, Html } from "../../../components/ui.tsx";
import { readVendored, renderVendored, stripTitle } from "../../../lib/markdown.ts";
import { tocFromHtml } from "../../../lib/toc.ts";
import { blobAt, RTCI } from "../../../lib/site.ts";

export const metadata = {
  title: "TURN server",
  description:
    "rtci-turn's sans-I/O TURN server (RFC 8656) and examples/turn-server: the core's I/O boundary, deploying it, the hardening defaults and the coturn option mapping: the release's docs/turn-server.md.",
};

const SRC = "docs/turn-server.md";

export default async function TurnServer() {
  const html = renderVendored(stripTitle(await readVendored("rtci", SRC)), "rtci", SRC);
  return (
    <DocsShell
      active="turn-server"
      title="TURN server"
      lead={`A sans-I/O TURN server in rtci-turn (feature server) and a tokio example to deploy, with coturn's hardening defaults: rtci's ${SRC} at ${RTCI.tag}, verbatim.`}
      toc={tocFromHtml(html).filter((t) => t.level === 2)}
    >
      <p class="generated-note">
        Rendered from <a href={blobAt("rtci", SRC)} rel="noopener">{SRC}</a> at {RTCI.tag}.
      </p>
      <Html html={html} />
    </DocsShell>
  );
}
