// Authored in Markdown: see ./content.md, rendered through the docs shell at export time.
import { MarkdownDoc } from "../../../components/markdown.tsx";

export const metadata = {
  title: "Data channels",
  description:
    "Creating, opening and sending on data channels, message size limits and back-pressure.",
};

export default async function DataChannels() {
  return await MarkdownDoc({ url: new URL("./content.md", import.meta.url) });
}
