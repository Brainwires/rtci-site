// Authored in Markdown: see ./content.md, rendered through the docs shell at export time.
import { MarkdownDoc } from "../../../components/markdown.tsx";

export const metadata = {
  title: "Synchronized A/V recording",
  description:
    "Pure-Rust #![forbid(unsafe_code)] server-side WebM/Matroska and fMP4/CMAF A/V recording (rtci-record): WebmMuxer, Fmp4Muxer, 32-bit RTP timestamp wraparound sync, and keyframe-aligned segment rotation.",
};

export default async function Recording() {
  return await MarkdownDoc({ url: new URL("./content.md", import.meta.url) });
}
