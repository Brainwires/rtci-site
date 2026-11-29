// Authored in Markdown: see ./content.md, rendered through the docs shell at export time.
import { MarkdownDoc } from "../../../components/markdown.tsx";

export const metadata = {
  title: "Media",
  description:
    "Tracks, senders and receivers: what the engine does with RTP, and what is left to the application.",
};

export default async function Media() {
  return await MarkdownDoc({ url: new URL("./content.md", import.meta.url) });
}
