// Authored in Markdown: see ./content.md, rendered through the docs shell at export time.
import { MarkdownDoc } from "../../../components/markdown.tsx";

export const metadata = {
  title: "rtci-ffi from JavaScript",
  description:
    "rtci-host as a dynamic library for JavaScript runtimes that load WebRTC through plain FFI.",
};

export default async function RtciFfi() {
  return await MarkdownDoc({ url: new URL("./content.md", import.meta.url) });
}
