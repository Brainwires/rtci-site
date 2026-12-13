// Migrating to 0.9: rtci's docs/migration-0.9.md at the release tag, rendered verbatim (vendored
// by scripts/sync.ts), with its relative links pointed at site pages or GitHub at the tag.
import { DocsShell, Html } from "../../../components/ui.tsx";
import { readVendored, renderVendored, stripTitle } from "../../../lib/markdown.ts";
import { tocFromHtml } from "../../../lib/toc.ts";
import { blobAt, RTCI } from "../../../lib/site.ts";

export const metadata = {
  title: "Migrating to 0.9",
  description:
    "Upgrading from rtci 0.8 to 0.9: typed per-crate errors, SettingEngineBuilder grouped sub-configurations, #[non_exhaustive] enums and structs, third-party leak cleanup, and rtci-c ABI v1.",
};

const SRC = "docs/migration-0.9.md";

export default async function Migration09() {
  const html = renderVendored(stripTitle(await readVendored("rtci", SRC)), "rtci", SRC);
  return (
    <DocsShell
      active="migration-0-9"
      title="Migrating from 0.8 to 0.9"
      lead={`Before/after upgrade guide for the coordinated pre-1.0 API stabilisation release: rtci's ${SRC} at ${RTCI.tag}, verbatim.`}
      toc={tocFromHtml(html).filter((t) => t.level === 2)}
    >
      <p class="generated-note">
        Rendered from <a href={blobAt("rtci", SRC)} rel="noopener">{SRC}</a> at {RTCI.tag}.
      </p>
      <Html html={html} />
    </DocsShell>
  );
}
