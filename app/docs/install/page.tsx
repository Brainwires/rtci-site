// Install & download. Crates, versions, features and their manifest comments come from
// data/crates.json; the rtci-ffi assets and checksums from the release's own SHA256SUMS
// (data/releases.json). Both are written by scripts/sync.ts from the release tags.
import { Callout, Code, DocsShell } from "../../../components/ui.tsx";
import { blobAt, cratesIo, docsRs, FFI, HOST, RTCI, WHATS_NEW } from "../../../lib/site.ts";
import { renderInline } from "../../../lib/markdown.ts";
import crates from "../../../data/crates.json" with { type: "json" };

export const metadata = {
  title: "Install & download",
  description:
    "cargo add lines for rtci and every rtci-* crate with their features, the MSRV, the platforms CI tests, the rtci-ffi prebuilt libraries with their SHA-256 checksums, and the licence.",
};

/** What each feature of the `rtci` crate does, in the README's words ("Crypto providers"). */
const RTCI_FEATURES: Record<string, string> = {
  "crypto-ring":
    "Default. The ring crypto provider; like ring, it compiles C and assembly with the `cc` crate, so the build needs a C compiler (cc, clang or MSVC), no CMake and no system library. Additive with `crypto-aws-lc-rs`: with both on, ring is preferred.",
  "crypto-aws-lc-rs":
    "The aws-lc-rs crypto provider: aws-lc-sys builds AWS-LC (C), with a C compiler and, on some targets, CMake (and NASM on Windows). Use it with `default-features = false` to leave ring out.",
  "crypto-aws-lc-fips":
    "FIPS 140-3 mode backed by AWS-LC's validated FIPS module (`aws-lc-fips-sys`). Additive on top of `crypto-aws-lc-rs`: routes all DTLS, SRTP, SFrame, ICE, STUN and TURN primitives through the FIPS 140-3 boundary ([CNSA 2.0 & FIPS 140-3](/docs/cnsa-2-0)). Requires CMake, Go and Perl to build.",
  pem:
    "Changes nothing: PEM certificate import and export is always built, and the feature is kept so that dependents that enable it still build.",
  "ecdsa-rfc6979":
    "RFC 6979 deterministic ECDSA for the certificate key (RFC 8446 appendix C.3): RustCrypto's `p256` / `p384`, selected by `DtlsSettings::with_deterministic_ecdsa` and the `StrictRfc` profile, which needs it.",
  "turn-tls-webpki-roots":
    "The Mozilla root certificates (webpki-roots, CDLA-Permissive-2.0) for the engine's TURN-over-TLS connections (`TurnTlsConfig::with_webpki_roots`); without it the application supplies DER/PEM roots or a verifier via `.turn(|t| t.with_tls(...))`.",
  openssl: "An OpenSSL AES-CTR cipher for SRTP.",
  "vendored-openssl": "As `openssl`, with OpenSSL built from source.",
};

function FeatureTable(
  { features, defaults, describe }: {
    features: { name: string; enables: string[]; comment?: string }[];
    defaults: string[];
    describe?: Record<string, string>;
  },
) {
  if (!features.length) return <p>No Cargo features.</p>;
  return (
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Feature</th>
            <th>Default</th>
            <th>What it does</th>
          </tr>
        </thead>
        <tbody>
          {features.map((f) => (
            <tr key={f.name}>
              <td>
                <code>{f.name}</code>
              </td>
              <td>{defaults.includes(f.name) ? "yes" : ""}</td>
              <td>
                <span
                  dangerouslySetInnerHTML={{
                    __html: renderInline(describe?.[f.name] ?? f.comment ?? ""),
                  }}
                />
                {f.enables.length > 0 && (
                  <span class="enables">
                    enables {f.enables.map((e, i) => (
                      <span key={e}>
                        {i > 0 && ", "}
                        <code>{e}</code>
                      </span>
                    ))}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const root = crates.rtci.find((c) => c.name === "rtci")!;
const others = crates.rtci.filter((c) => c.name !== "rtci");
const ffiLibs = FFI.assets.files.filter((f) => /\.(so|dylib|dll)$/.test(f.file));
const ffiOther = FFI.assets.files.filter((f) => !/\.(so|dylib|dll)$/.test(f.file));
const targetOf = (file: string) => file.replace(/^rtci_ffi\./, "").replace(/\.(so|dylib|dll)$/, "");
const pinRtci = crates.pins["rtci-host"].rtci as { version: string; features?: string[] };
const pinFfiRtci = crates.pins["rtci-ffi"].rtci as { version: string; features?: string[] };

export default function Install() {
  return (
    <DocsShell
      active="install"
      title="Install & download"
      lead={`rtci ${RTCI.version}, rtci-host ${HOST.version} and rtci-ffi ${FFI.version}, as released on crates.io and GitHub.`}
    >
      <h2>Requirements</h2>
      <ul>
        <li>
          <strong>Rust:</strong> the rtci crates use edition{" "}
          {RTCI.edition}; the minimum supported Rust version is <strong>{RTCI.rustVersion}</strong>
          {" "}
          (<code>rust-version</code>{" "}
          in the manifests, checked by CI&apos;s MSRV job). rtci-host and rtci-ffi use edition{" "}
          {HOST.edition} and declare no <code>rust-version</code>.
        </li>
        <li>
          <strong>Platforms:</strong>{" "}
          rtci&apos;s CI builds and tests the workspace on Linux, macOS and Windows (<a
            href={blobAt("rtci", ".github/workflows/cargo.yml")}
            rel="noopener"
          >
            cargo.yml
          </a>). The real-network test environment and the browser interop run on Linux only (they
          need network namespaces). CI also builds and tests the workspace on aarch64 Linux and runs
          2,098 unit tests on <code>wasm32-wasip1</code>{" "}
          (<code>wasmtime</code>), plus builds for iOS (<code>aarch64-apple-ios</code>,{" "}
          <code>x86_64-apple-ios</code>), Android (<code>
            aarch64-linux-android
          </code>), FreeBSD, and <code>wasm32-unknown-unknown</code> (<a
            href={blobAt("rtci", "docs/platforms.md")}
            rel="noopener"
          >
            docs/platforms.md
          </a>{" "}
          has the tiers). rtci-ffi is prebuilt for Linux x64 and arm64, macOS arm64 and x64, and
          Windows x64.
        </li>
        <li>
          <strong>C compiler:</strong> needed by the default <code>crypto-ring</code>{" "}
          provider, which, like ring, compiles C and assembly with the <code>cc</code>{" "}
          crate (cc, clang or MSVC; no CMake, no OpenSSL, no other system library).{" "}
          <code>crypto-aws-lc-rs</code>{" "}
          builds AWS-LC with a C compiler and, on some targets, CMake (and NASM on Windows), as do
          rtci-ffi and rtci-host&apos;s default features (rtci-host {HOST.version} also offers{" "}
          <code>crypto-ring</code> with <code>default-features = false</code>).
        </li>
      </ul>

      <h2>rtci, the engine</h2>
      <Code lang="sh">{`cargo add rtci@${RTCI.version}`}</Code>
      {WHATS_NEW && (
        <div class="callout">
          <p>
            <strong>rtci {WHATS_NEW.version}:</strong>{" "}
            <span dangerouslySetInnerHTML={{ __html: renderInline(WHATS_NEW.headline) }} /> See{" "}
            <a href="/docs/changelog#whats-new">What&apos;s new in {WHATS_NEW.version}</a> and the
            {" "}
            <a href={`/docs/changelog/${WHATS_NEW.slug}`}>full changelog</a>.
          </p>
        </div>
      )}
      <p>
        Or in <code>Cargo.toml</code>, with the provider chosen (from the README):
      </p>
      <Code lang="toml" source="README.md, Crypto providers" href={blobAt("rtci", "README.md")}>
        {`# Default: the ring provider. Like ring, it compiles C and assembly with the \`cc\` crate, so the
# build needs a C compiler (cc, clang or MSVC); no CMake and no system library.
rtci = "1.1"

# aws-lc-rs instead: aws-lc-sys builds AWS-LC (C), with a C compiler and, on some targets,
# CMake (and NASM on Windows); see aws-lc-rs's platform requirements.
rtci = { version = "1.1", default-features = false, features = ["crypto-aws-lc-rs"] }

# FIPS 140-3 mode via aws-lc-fips-sys (requires CMake, Go, Perl, and Ninja/Make; see docs/cnsa-2.0.md).
rtci = { version = "1.1", default-features = false, features = ["crypto-aws-lc-fips"] }`}
      </Code>
      <p>
        There is no process-global provider to install: the provider is selected per peer connection
        through{" "}
        <code>SettingEngine::set_crypto_provider</code>, so two peer connections in one process may
        use different ones. See <a href="/docs/crypto">DTLS, SRTP and crypto providers</a>.
      </p>
      <FeatureTable
        features={root.features}
        defaults={root.defaultFeatures}
        describe={RTCI_FEATURES}
      />
      <Callout kind="warn">
        <strong>Cargo unifies features.</strong> One crate of a build that turns{" "}
        <code>chrome-defaults</code> or <code>performance-defaults</code>{" "}
        on changes the defaults of every user of rtci in that build. Prefer{" "}
        <code>SettingEngineBuilder::with_behaviour_profile</code>; see{" "}
        <a href="/docs/profiles">Behaviour profiles</a>.
      </Callout>
      <p>
        docs.rs builds rtci with {(root.docsRs.features ?? []).map((f, i) => (
          <span key={f}>
            {i > 0 && ", "}
            <code>{f}</code>
          </span>
        ))}
        .
      </p>

      <h2>The protocol and companion crates</h2>
      <p>
        Each Tier-1 protocol is a crate of its own, usable alone and re-exported by{" "}
        <code>rtci</code> (<code>rtci::ice</code>,{" "}
        <code>rtci::dtls</code>, ...): an application of the peer connection needs only{" "}
        <code>rtci</code>. Eleven companion crates build on or alongside <code>rtci</code>{" "}
        and are not re-exported: the reference driver <code>rtci-stream-driver</code>, the SFU{" "}
        <code>rtci-sfu</code>, WHIP/WHEP <code>rtci-whip</code>, the media/capture crates{" "}
        <code>rtci-video</code>, <code>rtci-audio</code>,{" "}
        <code>rtci-capture</code>, the network simulator{" "}
        <code>rtci-simnet</code>, the C11/C++17 bindings <code>rtci-c</code>,{" "}
        <code>rtci-record</code>, <code>rtci-ingest</code>, and{" "}
        <code>rtci-turn-ebpf</code>. All 29 published workspace crates are version {RTCI.version}
        {" "}
        (plus <code>rtci-moq</code> on <code>master</code>, 30 workspace crates total), MSRV{" "}
        {RTCI.rustVersion}, MIT OR Apache-2.0 (see{" "}
        <a href="/docs/stability">Stability &amp; path to 1.0</a>).
      </p>
      <div class="crate-installs">
        {others.map((c) => (
          <section key={c.name} class="crate-install">
            <h3 id={c.name}>{c.name}</h3>
            <p>
              {c.description}{" "}
              <span class="crate-links">
                <a href={cratesIo(c.name, c.version)} rel="noopener">crates.io</a> ·{" "}
                <a href={docsRs(c.name, c.version)} rel="noopener">docs.rs</a> ·{" "}
                <a href={`/docs/api/${c.name}`}>API</a>
              </span>
            </p>
            <Code lang="sh">{`cargo add ${c.name}@${c.version}`}</Code>
            {c.features.length > 0 && (
              <FeatureTable features={c.features} defaults={c.defaultFeatures} />
            )}
          </section>
        ))}
      </div>
      <p>
        Not published: {crates.rtciUnpublished.map((n, i) => (
          <span key={n}>
            {i > 0 && ", "}
            <code>{n}</code>
          </span>
        ))} (example and interop crates).
      </p>

      <h2>rtci-host</h2>
      <Code lang="sh">{`cargo add rtci-host@${HOST.version}`}</Code>
      <p>
        {crates.host.description}. It depends on <code>rtci = &quot;{pinRtci.version}&quot;</code>
        {" "}
        with default features off (its manifest; rtci-ffi {FFI.version} currently pins rtci{" "}
        {pinFfiRtci.version}). Use default features (<code>crypto-aws-lc-rs</code>,{" "}
        <code>deno-runtime</code>) for Denext / <code>rtci-ffi</code>, or{" "}
        <code>default-features = false, features = [&quot;crypto-ring&quot;]</code>{" "}
        for pure-Rust browser embedders without <code>aws-lc-sys</code> or{" "}
        <code>deno_unsync</code>. The engine is single-threaded: run it on a current-thread tokio
        runtime or inside a <code>tokio::task::LocalSet</code>. See{" "}
        <a href="/docs/rtci-host">Using rtci-host</a>.
      </p>
      {crates.host.features.length > 0 && (
        <FeatureTable features={crates.host.features} defaults={crates.host.defaultFeatures} />
      )}

      <h2>rtci-ffi: prebuilt libraries</h2>
      <p>
        rtci-ffi is a dynamic library (<code>cdylib</code>) for JavaScript runtimes that load WebRTC
        through FFI. Its <code>{FFI.tag}</code>{" "}
        GitHub release attaches the library for each target with a SHA-256 checksum, the generated
        TypeScript bindings (<code>rtci_ffi.ts</code>, <code>rust_type.ts</code>) and a combined
        {" "}
        <code>SHA256SUMS</code>. The checksums below are copied from that{" "}
        <a href={FFI.assets.sha256sums} rel="noopener">SHA256SUMS</a>.
      </p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Target</th>
              <th>File</th>
              <th>SHA-256</th>
            </tr>
          </thead>
          <tbody>
            {ffiLibs.map((f) => (
              <tr key={f.file}>
                <td>
                  <code>{targetOf(f.file)}</code>
                </td>
                <td>
                  <a
                    href={`${FFI.repo}/releases/download/${FFI.tag}/${f.file}`}
                    rel="noopener"
                  >
                    {f.file}
                  </a>
                </td>
                <td class="hash">
                  <code>{f.sha256}</code>
                </td>
              </tr>
            ))}
            {ffiOther.map((f) => (
              <tr key={f.file}>
                <td>bindings</td>
                <td>
                  <a
                    href={`${FFI.repo}/releases/download/${FFI.tag}/${f.file}`}
                    rel="noopener"
                  >
                    {f.file}
                  </a>
                </td>
                <td class="hash">
                  <code>{f.sha256}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        Put the library beside the bindings it came with. The JavaScript shim loads{" "}
        <code>rtci_ffi.&lt;target&gt;.&lt;ext&gt;</code>{" "}
        from there and refuses it unless its bytes match the checksum and <code>buildId()</code> is
        {" "}
        <code>rtci-ffi/{FFI.version}</code>. To check a download by hand against the release&apos;s
        list:
      </p>
      <Code lang="sh">
        {`sha256sum -c SHA256SUMS --ignore-missing      # Linux
shasum -a 256 -c SHA256SUMS --ignore-missing   # macOS`}
      </Code>
      <p>
        To build the library and the bindings from source instead, with{" "}
        <code>dodo-bindgen-cli</code> 2.0.0 installed, from a checkout of the tag:
      </p>
      <Code
        lang="sh"
        source="rtci-ffi README.md, Building the bindings"
        href={blobAt("rtci-ffi", "README.md")}
      >
        {`dodo-bindgen -o bindings/rtci_ffi.ts        # release; -d for a debug build
deno fmt bindings/rtci_ffi.ts bindings/rust_type.ts`}
      </Code>
      <p>
        The library needs <code>panic = "unwind"</code>{" "}
        (the crate&apos;s profiles set it; it refuses to build under abort). The crate is also on
        crates.io (<a href={cratesIo("rtci-ffi", FFI.version)} rel="noopener">rtci-ffi</a>). See
        {" "}
        <a href="/docs/rtci-ffi">rtci-ffi from JavaScript</a>.
      </p>

      <h2>Licence</h2>
      <p>
        rtci, every rtci-* crate, rtci-host and rtci-ffi are licensed under either of the MIT
        licence or the Apache License, Version 2.0, at your option (
        <a href={blobAt("rtci", "LICENSE-MIT")} rel="noopener">LICENSE-MIT</a>,{" "}
        <a href={blobAt("rtci", "LICENSE-APACHE")} rel="noopener">LICENSE-APACHE</a>
        ). rtci descends from webrtc-rs{" "}
        <code>rtc</code>; upstream&apos;s licence and copyright notices are retained. The optional
        {" "}
        <code>turn-tls-webpki-roots</code>{" "}
        feature adds the Mozilla root certificates, which are CDLA-Permissive-2.0.
      </p>
      <Callout>
        <strong>rtci-ring.</strong> The project also publishes{" "}
        <a href={cratesIo("rtci-ring")} rel="noopener">rtci-ring</a>{" "}
        0.17.14, its fork of ring 0.17.14 in which RSA private values are erased before their memory
        is freed (its crates.io description). rtci{" "}
        {RTCI.version}&apos;s workspace manifest takes its <code>ring</code>{" "}
        dependency from it (<code>
          ring = {"{"} package = "rtci-ring", version = "0.17.14" {"}"}
        </code>; the library is still <code>ring</code>), as 0.5.0&apos;s did; rtci 0.4 depended on
        {" "}
        <code>ring</code> 0.17.14 from crates.io.
      </Callout>
    </DocsShell>
  );
}
