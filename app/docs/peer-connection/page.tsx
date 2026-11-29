// Authored in Markdown: see ./content.md, rendered through the docs shell at export time.
import { MarkdownDoc } from "../../../components/markdown.tsx";

export const metadata = {
  title: "Peer connection lifecycle",
  description: "Building an RTCPeerConnection, negotiating, restarting ICE and closing it.",
};

export default async function PeerConnection() {
  return await MarkdownDoc({ url: new URL("./content.md", import.meta.url) });
}
