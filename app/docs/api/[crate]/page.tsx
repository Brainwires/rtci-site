// One API page per crate: its README (vendored from the release tag) and its public modules and
// items (data/api.json); for rtci-ffi, its exported calls (data/ffi.json). All generated.
import type { Metadata, PageProps } from "denext/server";
import { Callout, DocsShell, Html } from "../../../../components/ui.tsx";
import {
  API_PAGES,
  type ApiItem,
  type ApiModule,
  crateApi,
  crateInfo,
  FFI_CALLS,
  itemCount,
  KIND_LABEL,
  moduleId,
} from "../../../../lib/api.ts";
import {
  readVendored,
  renderInline,
  renderVendored,
  stripTitle,
} from "../../../../lib/markdown.ts";
import { blobAt, cratesIo, docsRs, type RepoKey } from "../../../../lib/site.ts";

export function generateStaticParams(): Array<{ crate: string }> {
  return API_PAGES.map((crate) => ({ crate }));
}

export function metadata(props: PageProps): Metadata {
  const name = String(props.params.crate);
  const info = crateInfo(name);
  return {
    title: `${name} API`,
    description: info
      ? `${info.description}. Public modules and items, generated from the release.`
      : "",
  };
}

function Item({ item, mod }: { item: ApiItem; mod: ApiModule }) {
  return (
    <li
      class="api-entry"
      id={`${moduleId(mod.path)}--${item.name.replace(/[^\w]/g, "-")}`}
      data-kind={item.kind}
      data-module={mod.path}
    >
      <span class={`api-kind k-${item.kind}`}>{KIND_LABEL[item.kind] ?? item.kind}</span>
      <a class="api-name" href={item.href} rel="noopener">
        <code>{item.name}</code>
      </a>
      {item.deprecated && <span class="api-flag">deprecated</span>}
      {item.cfg && (
        <span class="api-flag" title={item.cfg.join("; ")}>cfg({item.cfg.join("; ")})</span>
      )}
      {item.from && item.from !== item.name && (
        <span class="api-from">
          <span class="sep"></span>from <code>{item.from}</code>
        </span>
      )}
      {item.doc && (
        <span
          class="api-doc api-list-doc"
          dangerouslySetInnerHTML={{ __html: renderInline(item.doc) }}
        />
      )}
    </li>
  );
}

const ORDER = [
  "module",
  "struct",
  "enum",
  "trait",
  "fn",
  "type",
  "constant",
  "static",
  "union",
  "macro",
  "derive",
  "attr",
  "reexport",
];

function Module({ mod, crate, version }: { mod: ApiModule; crate: string; version: string }) {
  const items = [...mod.items].sort((a, b) =>
    ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || a.name.localeCompare(b.name)
  );
  const segs = mod.path.split("::").slice(1);
  const href = `https://docs.rs/${crate}/${version}/${mod.path.split("::")[0]}/${
    segs.length ? segs.join("/") + "/" : ""
  }index.html`;
  return (
    <section class="api-section">
      <h2 id={moduleId(mod.path)}>
        <a href={href} rel="noopener">
          <code>{mod.path}</code>
        </a>
        {mod.cfg && <span class="api-flag">cfg({mod.cfg.join("; ")})</span>}
      </h2>
      {mod.doc && (
        <p class="api-moddoc" dangerouslySetInnerHTML={{ __html: renderInline(mod.doc) }} />
      )}
      {items.length
        ? (
          <ul class="api-list">
            {items.map((i) => <Item key={i.kind + i.name} item={i} mod={mod} />)}
          </ul>
        )
        : <p>No public items at its top level.</p>}
    </section>
  );
}

/** Where each crate's README lives in its repository. */
function readmeOf(name: string): { repo: RepoKey; path: string } | undefined {
  const info = crateInfo(name);
  if (!info?.readme) return undefined;
  return { repo: info.repo as RepoKey, path: info.readme };
}

async function Ffi() {
  const info = crateInfo("rtci-ffi")!;
  const readme = stripTitle(await readVendored("rtci-ffi", "README.md"));
  const calls = FFI_CALLS.calls;
  return (
    <DocsShell
      active="api"
      title="rtci-ffi"
      lead={`${info.description}. ${calls.length} exported calls, generated from src/lib.rs (the #[dodo_bindgen] items and their Rust documentation) and the generated bindings/rtci_ffi.ts at ${info.version}.`}
      toc={[
        { id: "calls", text: "Exported calls", level: 2 },
        { id: "readme", text: "README", level: 2 },
      ]}
    >
      <p class="crate-links">
        <a href={cratesIo("rtci-ffi", info.version)} rel="noopener">crates.io</a> ·{" "}
        <a href={blobAt("rtci-ffi", "src/lib.rs")} rel="noopener">src/lib.rs</a> ·{" "}
        <a href={blobAt("rtci-ffi", "bindings/rtci_ffi.ts")} rel="noopener">bindings/rtci_ffi.ts</a>
      </p>
      <h2 id="calls">Exported calls</h2>
      <p>
        Names are the TypeScript ones (the Rust name in parentheses); each parameter shows its Rust
        type and, after the arrow, the type the generated binding takes. <code>OutBuf</code>{" "}
        parameters are the <code>(out, cap)</code> result buffer described in the README.
      </p>
      <ul class="api-list ffi">
        {calls.map((c) => (
          <li
            key={c.rust}
            class="api-entry"
            id={`ffi--${c.rust}`}
            data-kind={c.kind}
            data-module="rtci-ffi Engine"
          >
            <span class={`api-kind k-${c.kind === "function" ? "fn" : "struct"}`}>{c.kind}</span>
            <code class="api-name">
              {c.ts}({c.params.map((p) => p.name).join(", ")})
              {c.async ? " → Promise" : ""}
            </code>
            <span class="api-from">
              <span class="sep"></span>({c.rust})
            </span>
            <div class="ffi-sig">
              <span class="sep">:</span>
              {c.params.map((p) => (
                <span key={p.name}>
                  <span class="sep">;</span>
                  <code>{p.name}: {p.rust}</code>
                  {"ts" in p && p.ts
                    ? (
                      <>
                        → <code>{p.ts as string}</code>
                      </>
                    )
                    : null}
                </span>
              ))}
              <span>
                <span class="sep">;</span>returns <code>{c.returns}</code>
              </span>
            </div>
            {c.doc.length > 0 && (
              <Html
                class="api-doc md"
                html={renderVendored(c.doc.join("\n"), "rtci-ffi", "src/lib.rs")}
              />
            )}
          </li>
        ))}
      </ul>
      <h2 id="readme">README</h2>
      <Html html={renderVendored(readme, "rtci-ffi", "README.md")} />
    </DocsShell>
  );
}

export default async function ApiCratePage(props: PageProps) {
  const name = String(props.params.crate);
  if (name === "rtci-ffi") return await Ffi();
  const c = crateApi(name);
  const info = crateInfo(name);
  if (!c || !info) {
    return (
      <DocsShell active="api" title="API reference">
        <p>
          Unknown crate. <a href="/docs/api">All crates</a>
        </p>
      </DocsShell>
    );
  }
  const readme = readmeOf(name);
  // The root crate's README is the repository's: long, and the guides cover it.
  const readmeHtml = readme && name !== "rtci"
    ? renderVendored(
      stripTitle(await readVendored(readme.repo, readme.path)),
      readme.repo,
      readme.path,
    )
    : undefined;
  const toc = [
    ...(readmeHtml ? [{ id: "readme", text: "README", level: 2 as const }] : []),
    ...c.modules.map((m) => ({ id: moduleId(m.path), text: m.path, level: 2 as const })),
  ];
  return (
    <DocsShell
      active="api"
      title={name}
      lead={`${info.description}. ${c.modules.length} public module${
        c.modules.length === 1 ? "" : "s"
      }, ${itemCount(c)} items at ${c.version}.`}
      toc={toc}
      navChildren={[{ href: `/docs/api/${name}`, label: name, current: true }]}
    >
      <p class="crate-links">
        <code>cargo add {name}@{c.version}</code> ·{" "}
        <a href={cratesIo(name, c.version)} rel="noopener">crates.io</a> ·{" "}
        <a href={docsRs(name, c.version)} rel="noopener">docs.rs</a> ·{" "}
        {readme && <a href={blobAt(readme.repo, readme.path)} rel="noopener">README on GitHub</a>}
        {"rustVersion" in info && info.rustVersion && <>· MSRV {info.rustVersion}</>}
      </p>
      {name === "rtci" && (
        <Callout>
          The repository README is the engine&apos;s guide; this site&apos;s{" "}
          <a href="/docs/getting-started">Getting started</a>, <a href="/docs/sans-io">sans-I/O</a>
          {" "}
          and the other guides quote it. The protocol crates are re-exported by rtci (
          <code>rtci::ice</code>, <code>rtci::dtls</code>, ...); each has its own page.
        </Callout>
      )}
      {readmeHtml && (
        <section class="crate-readme">
          <h2 id="readme">README</h2>
          <Html html={readmeHtml} />
        </section>
      )}
      <div class="api-modules">
        {c.modules.map((m) => <Module key={m.path} mod={m} crate={name} version={c.version} />)}
      </div>
      <p class="generated-note">
        Generated from the sources of {name} {c.version}{" "}
        at its release tag. Items made by macros and methods are on docs.rs.
      </p>
    </DocsShell>
  );
}
