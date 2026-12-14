// Authored in Markdown: see ./content.md, rendered through the docs shell at export time.
import { MarkdownDoc } from "../../../components/markdown.tsx";

export const metadata = {
  title: "Benchmarks (v0.9.0)",
  description:
    "Reproducible v0.9.0 WebRTC benchmarks for rtci: 6-stack comparative matrix, DirectApi, 5,000-pair scale, tc-netem WAN, Post-Quantum/CNSA 2.0/FIPS 140-3, SFrame E2EE, SFU, Audio DSP, VideoToolbox HW codecs, Chromium getStats(), DoS resilience, and 10-minute churn soak.",
};

export default async function Benchmarks() {
  return await MarkdownDoc({ url: new URL("./content.md", import.meta.url) });
}
