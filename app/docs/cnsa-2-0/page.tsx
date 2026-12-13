// CNSA 2.0, FIPS 140-3 & ML-DSA-87: rtci's docs/cnsa-2.0.md at the release tag, rendered verbatim
// (vendored by scripts/sync.ts), with its relative links pointed at site pages or GitHub at the tag.
import { DocsShell, Html } from "../../../components/ui.tsx";
import { readVendored, renderVendored, stripTitle } from "../../../lib/markdown.ts";
import { tocFromHtml } from "../../../lib/toc.ts";
import { blobAt, RTCI } from "../../../lib/site.ts";

export const metadata = {
  title: "CNSA 2.0, FIPS 140-3 & ML-DSA-87",
  description:
    "NSA CNSA 2.0 compliance profile, FIPS 140-3 mode (crypto-aws-lc-fips), and FIPS 204 ML-DSA-87 DTLS 1.3 authentication in rtci: the release's docs/cnsa-2.0.md.",
};

const SRC = "docs/cnsa-2.0.md";

export default async function Cnsa20() {
  const html = renderVendored(stripTitle(await readVendored("rtci", SRC)), "rtci", SRC);
  return (
    <DocsShell
      active="cnsa-2-0"
      title="CNSA 2.0, FIPS 140-3 & ML-DSA-87"
      lead={`NSA CNSA 2.0 policy, closed AWS-LC FIPS 140-3 boundary, and FIPS 204 ML-DSA-87 DTLS 1.3 authentication: rtci's ${SRC} at ${RTCI.tag}, verbatim.`}
      toc={tocFromHtml(html).filter((t) => t.level === 2)}
    >
      <p class="generated-note">
        Rendered from <a href={blobAt("rtci", SRC)} rel="noopener">{SRC}</a> at {RTCI.tag}.
      </p>
      <Html html={html} />
    </DocsShell>
  );
}
