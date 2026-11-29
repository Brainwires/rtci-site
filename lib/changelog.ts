// The changelogs, split into one page per release. rtci's CHANGELOG.md has a `## [version] -
// date` heading per release; rtci-host's and rtci-ffi's keep their released versions as `###`
// headings under `## [Unreleased]`, so only those (and not their unreleased notes) are taken.

import { readVendored } from "./markdown.ts";
import type { RepoKey } from "./site.ts";

export interface Release {
  slug: string;
  repo: RepoKey;
  title: string;
  date?: string;
  body: string;
}

export async function rtciReleases(): Promise<Release[]> {
  const src = await readVendored("rtci", "CHANGELOG.md");
  const parts = src.split(/^## /m).slice(1);
  const out: Release[] = [];
  for (const part of parts) {
    const nl = part.indexOf("\n");
    const head = part.slice(0, nl).trim();
    const body = part.slice(nl + 1).trim();
    if (/^\[Unreleased\]/i.test(head)) continue;
    const m = /^\[([^\]]+)\](?:\s*-\s*(\S+))?/.exec(head);
    const title = m ? m[1] : head.replace(/`/g, "");
    const slug = "rtci-" +
      (m ? m[1] : title.toLowerCase()).replace(/[^\w.-]+/g, "-").replace(/-+$/, "");
    out.push({ slug, repo: "rtci", title: m ? `rtci ${m[1]}` : title, date: m?.[2], body });
  }
  return out;
}

/** The `### <version>` sections of a sibling's changelog (its released versions). */
async function siblingReleases(repo: RepoKey, name: string): Promise<Release> {
  const src = await readVendored(repo, "CHANGELOG.md");
  const sections = src.split(/^### /m).slice(1);
  const isVersion = (s: string) => /^\d+\.\d+\.\d+$/.test(s.slice(0, s.indexOf("\n")).trim());
  const versions = sections.filter(isVersion).map((s) => s.slice(0, s.indexOf("\n")).trim());
  const body = sections.filter(isVersion)
    .map((s) => "## " + s.trim()).join("\n\n");
  return { slug: name, repo, title: `${name} ${versions.join(", ")}`, body };
}

export async function allReleases(): Promise<Release[]> {
  return [
    ...await rtciReleases(),
    await siblingReleases("rtci-host", "rtci-host"),
    await siblingReleases("rtci-ffi", "rtci-ffi"),
  ];
}
