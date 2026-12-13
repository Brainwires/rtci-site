// The changelogs, split into one page per release. rtci's CHANGELOG.md has a `## [version] -
// date` heading per release; rtci-host's and rtci-ffi's use the same Keep a Changelog format
// (ignoring `## [Unreleased]`), with a fallback for older `### <version>` entries.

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

/** The released sections (`## [<version>] - <date>` or legacy `### <version>`) of a sibling's changelog. */
async function siblingReleases(repo: RepoKey, name: string): Promise<Release> {
  const src = await readVendored(repo, "CHANGELOG.md");
  const h2 = src.split(/^## /m).slice(1).filter((s) => {
    const head = s.slice(0, s.indexOf("\n")).trim();
    return /^\[?\d+\.\d+\.\d+\]?/.test(head);
  });
  if (h2.length) {
    const versions = h2.map((s) =>
      /^\[?(\d+\.\d+\.\d+)\]?/.exec(s.slice(0, s.indexOf("\n")).trim())![1]
    );
    const body = h2.map((s) => "## " + s.trim()).join("\n\n");
    return { slug: name, repo, title: `${name} ${versions.join(", ")}`, body };
  }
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
