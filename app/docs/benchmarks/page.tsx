// Authored in Markdown: see ./content.md, rendered through the docs shell at export time.
import { MarkdownDoc } from "../../../components/markdown.tsx";

export const metadata = {
  title: "Benchmarks (v1.0.0)",
  description:
    "Reproducible v1.0.0 WebRTC benchmarks for rtci: #1 across all 7 WebRTC stacks on loopback, 5,000-pair scale, tc-netem WAN, TURN vs coturn, live 3-way SFU vs mediasoup & LiveKit, Post-Quantum/CNSA 2.0/FIPS 140-3, SFrame, Audio DSP, VideoToolbox HW codecs, Chromium getStats(), DoS resilience, and 10-minute churn soak.",
};

export default async function Benchmarks() {
  return await MarkdownDoc({ url: new URL("./content.md", import.meta.url) });
}
