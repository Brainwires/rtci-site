// Authored in Markdown: see ./content.md, rendered through the docs shell at export time.
import { MarkdownDoc } from "../../../components/markdown.tsx";

export const metadata = {
  title: "Statistics",
  description: "getStats per the W3C WebRTC Statistics API, without a clock.",
};

export default async function Statistics() {
  return await MarkdownDoc({ url: new URL("./content.md", import.meta.url) });
}
