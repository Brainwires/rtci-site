// Authored in Markdown: see ./content.md, rendered through the docs shell at export time.
import { MarkdownDoc } from "../../../components/markdown.tsx";

export const metadata = {
  title: "Lean 4 formal verification & differential oracle",
  description:
    "37 machine-checked Lean 4 theorems (0 sorry, 0 custom axioms, zero Mathlib) across SRTP, SFrame, DTLS 1.3, ICE, and SCTP, cross-checked against the Rust crates by rtci-oracle in CI.",
};

export default async function FormalVerification() {
  return await MarkdownDoc({ url: new URL("./content.md", import.meta.url) });
}
