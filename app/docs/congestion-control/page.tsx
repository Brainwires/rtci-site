// Authored in Markdown: see ./content.md, rendered through the docs shell at export time.
import { MarkdownDoc } from "../../../components/markdown.tsx";

export const metadata = {
  title: "Congestion control and pacing",
  description:
    "The default interceptors: GCC bandwidth estimation, the pacer, feedback and the circuit breaker.",
};

export default async function CongestionControl() {
  return await MarkdownDoc({ url: new URL("./content.md", import.meta.url) });
}
