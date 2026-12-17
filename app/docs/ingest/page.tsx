// Authored in Markdown: see ./content.md, rendered through the docs shell at export time.
import { MarkdownDoc } from "../../../components/markdown.tsx";

export const metadata = {
  title: "Zero-transcode RTSP, RTMP & SRT ingest",
  description:
    "Pure-Rust #![forbid(unsafe_code)] sans-I/O RTSP 1.0, RTMP 1.0 / Enhanced-RTMP, and SRT + MPEG-TS ingest bridge (rtci-ingest) outputting WebRTC RFC 6184 RTP packets without transcoding.",
};

export default async function Ingest() {
  return await MarkdownDoc({ url: new URL("./content.md", import.meta.url) });
}
