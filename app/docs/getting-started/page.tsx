// Authored in Markdown: see ./content.md, rendered through the docs shell at export time.
import { MarkdownDoc } from "../../../components/markdown.tsx";

export const metadata = {
  title: "Getting started",
  description:
    "Minimal working rtci programs, copied from the release's README doctests and examples.",
};

export default async function GettingStarted() {
  return await MarkdownDoc({ url: new URL("./content.md", import.meta.url) });
}
