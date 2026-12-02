// The releases: rtci's CHANGELOG.md, rtci-host's and rtci-ffi's, split by lib/changelog.ts into
// one page per release (vendored from the release tags).
import { DocsShell } from "../../../components/ui.tsx";
import { allReleases } from "../../../lib/changelog.ts";
import { renderInline } from "../../../lib/markdown.ts";
import {
  AUDIT_SCOPE,
  FFI,
  HOST,
  RTCI,
  SECURITY_HISTORY,
  WHATS_NEW,
  WHATS_NEW_EARLIER,
} from "../../../lib/site.ts";

export const metadata = {
  title: "Changelog",
  description:
    "Every rtci release, and rtci-host's and rtci-ffi's, from their CHANGELOG.md files at the release tags.",
};

export default async function Changelog() {
  const releases = await allReleases();
  const rtci = releases.filter((r) => r.repo === "rtci");
  const firstPara = (body: string) => body.split(/\n\s*\n/)[0].replace(/\s+/g, " ").slice(0, 320);
  return (
    <DocsShell
      active="changelog"
      title="Changelog"
      lead={`From each repository's CHANGELOG.md at its release tag (rtci ${RTCI.tag}, rtci-host ${HOST.tag}, rtci-ffi ${FFI.tag}). Newest first.`}
    >
      {WHATS_NEW && (
        <>
          <h2 id="whats-new">What&apos;s new in {WHATS_NEW.version}</h2>
          <p>
            rtci {WHATS_NEW.version} is{" "}
            <span dangerouslySetInnerHTML={{ __html: renderInline(WHATS_NEW.headline) }} />
          </p>
          <ul>
            {WHATS_NEW.points.map((p, i) => (
              <li key={i} dangerouslySetInnerHTML={{ __html: renderInline(p) }} />
            ))}
          </ul>
          {AUDIT_SCOPE && <p dangerouslySetInnerHTML={{ __html: renderInline(AUDIT_SCOPE) }} />}
          <p>
            Every change, with its RFC section, setting and test:{" "}
            <a href={`/docs/changelog/${WHATS_NEW.slug}`}>rtci {WHATS_NEW.version}</a>.
          </p>
        </>
      )}
      {WHATS_NEW_EARLIER.map((w) => (
        <>
          <h2 id={`whats-new-${w.version.replace(/\./g, "-")}`}>What&apos;s new in {w.version}</h2>
          <p>
            rtci {w.version} is{" "}
            <span dangerouslySetInnerHTML={{ __html: renderInline(w.headline) }} />
          </p>
          <ul>
            {w.points.map((p, i) => (
              <li key={i} dangerouslySetInnerHTML={{ __html: renderInline(p) }} />
            ))}
          </ul>
          <p>
            Every change: <a href={`/docs/changelog/${w.slug}`}>rtci {w.version}</a>.
          </p>
        </>
      ))}
      <h2>rtci</h2>
      <ul class="releases">
        {rtci.map((r) => (
          <li key={r.slug}>
            <a href={`/docs/changelog/${r.slug}`}>{r.title}</a>
            {r.date && <span class="rel-date">{r.date}</span>}
            <p class="rel-sum">{firstPara(r.body)}{firstPara(r.body).length >= 320 ? " …" : ""}</p>
          </li>
        ))}
      </ul>
      {SECURITY_HISTORY.length > 0 && (
        <>
          <h3>Security fixes in earlier releases</h3>
          <ul>
            {SECURITY_HISTORY.map((s) => (
              <li key={s.slug}>
                <a href={`/docs/changelog/${s.slug}`}>rtci {s.version}</a>{" "}
                <span dangerouslySetInnerHTML={{ __html: renderInline(s.line) }} />
              </li>
            ))}
          </ul>
        </>
      )}
      <h2>rtci-host and rtci-ffi</h2>
      <ul class="releases">
        {releases.filter((r) => r.repo !== "rtci").map((r) => (
          <li key={r.slug}>
            <a href={`/docs/changelog/${r.slug}`}>{r.title}</a>
          </li>
        ))}
      </ul>
      <p class="generated-note">
        Releases before 0.1.0 were published under the version line <code>0.22.0+brainwires.N</code>
        {" "}
        (and earlier upstream versions); the version restarted at 0.1.0 with the rename to rtci.
      </p>
    </DocsShell>
  );
}
