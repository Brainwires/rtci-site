// Authored in Markdown: see ./content.md, rendered through the docs shell at export time.
import { MarkdownDoc } from "../../../components/markdown.tsx";

export const metadata = {
  title: "Voice & multimodal AI agent gateway",
  description:
    "Build low-latency WebRTC voice and multimodal AI gateways with rtci-audio::gateway (VoiceAgentPipeline): RFC 6464 VAD endpointing, atomic barge-in, 48 kHz <-> 16/24 kHz PCM16/Opus bridging, and DataChannel JSON control.",
};

export default async function VoiceAiGateway() {
  return await MarkdownDoc({ url: new URL("./content.md", import.meta.url) });
}
