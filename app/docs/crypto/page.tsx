// Authored in Markdown: see ./content.md, rendered through the docs shell at export time.
import { MarkdownDoc } from "../../../components/markdown.tsx";

export const metadata = {
  title: "DTLS, SRTP and crypto providers",
  description: "DTLS 1.2 and 1.3, DTLS-SRTP, SRTP and the pluggable crypto provider.",
};

export default async function Crypto() {
  return await MarkdownDoc({ url: new URL("./content.md", import.meta.url) });
}
