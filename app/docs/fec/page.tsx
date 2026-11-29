// Authored in Markdown: see ./content.md, rendered through the docs shell at export time.
import { MarkdownDoc } from "../../../components/markdown.tsx";

export const metadata = {
  title: "FEC, RTX and RED",
  description:
    "Retransmission, FlexFEC, ULPFEC and redundant audio: which are on by default and how to turn the others on.",
};

export default async function Fec() {
  return await MarkdownDoc({ url: new URL("./content.md", import.meta.url) });
}
