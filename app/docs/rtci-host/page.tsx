// Authored in Markdown: see ./content.md, rendered through the docs shell at export time.
import { MarkdownDoc } from "../../../components/markdown.tsx";

export const metadata = {
  title: "Using rtci-host",
  description:
    "The host I/O around the engine: sockets, timers, STUN/TURN clients, ICE-TCP, mDNS and media, behind a permission gate and a socket factory.",
};

export default async function RtciHost() {
  return await MarkdownDoc({ url: new URL("./content.md", import.meta.url) });
}
