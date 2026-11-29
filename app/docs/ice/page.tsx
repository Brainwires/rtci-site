// Authored in Markdown: see ./content.md, rendered through the docs shell at export time.
import { MarkdownDoc } from "../../../components/markdown.tsx";

export const metadata = {
  title: "ICE, STUN, TURN and mDNS",
  description:
    "Candidates, server-reflexive and relayed gathering, ICE over TCP, TURN over TCP, TLS and DTLS, and mDNS.",
};

export default async function Ice() {
  return await MarkdownDoc({ url: new URL("./content.md", import.meta.url) });
}
