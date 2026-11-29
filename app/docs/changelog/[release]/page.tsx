// One release's changelog entry, rendered from the vendored CHANGELOG.md of its repository.
import type { Metadata, PageProps } from "denext/server";
import { DocsShell, Html } from "../../../../components/ui.tsx";
import { allReleases } from "../../../../lib/changelog.ts";
import { renderVendored } from "../../../../lib/markdown.ts";
import { tocFromHtml } from "../../../../lib/toc.ts";
import { blobAt } from "../../../../lib/site.ts";

export async function generateStaticParams(): Promise<Array<{ release: string }>> {
  return (await allReleases()).map((r) => ({ release: r.slug }));
}

export async function metadata(props: PageProps): Promise<Metadata> {
  const r = (await allReleases()).find((x) => x.slug === String(props.params.release));
  return {
    title: r ? `${r.title}: changelog` : "Changelog",
    description: r ? `What changed in ${r.title}.` : "",
  };
}

export default async function ReleasePage(props: PageProps) {
  const releases = await allReleases();
  const r = releases.find((x) => x.slug === String(props.params.release));
  if (!r) {
    return (
      <DocsShell active="changelog" title="Changelog">
        <p>
          Unknown release. <a href="/docs/changelog">All releases</a>
        </p>
      </DocsShell>
    );
  }
  const html = renderVendored(r.body, r.repo, "CHANGELOG.md");
  return (
    <DocsShell
      active="changelog"
      title={r.title}
      lead={r.date ? `Released ${r.date}.` : undefined}
      toc={tocFromHtml(html).filter((t) => t.level === 2 || t.level === 3).slice(0, 40)}
      navChildren={releases.filter((x) => x.repo === r.repo).slice(0, 8).map((x) => ({
        href: `/docs/changelog/${x.slug}`,
        label: x.title,
        current: x.slug === r.slug,
      }))}
    >
      <p class="generated-note">
        From <a href={blobAt(r.repo, "CHANGELOG.md")} rel="noopener">CHANGELOG.md</a> of {r.repo}
        {" "}
        at its release tag.
      </p>
      <Html html={html} />
    </DocsShell>
  );
}
