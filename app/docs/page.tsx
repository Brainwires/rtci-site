// The docs index (`/docs`): every page, grouped as the sidebar groups them (same NAV).
import { DocsShell, NAV } from "../../components/ui.tsx";

export const metadata = {
  title: "Documentation",
  description:
    "Every rtci guide and reference page: install, getting started, the sans-I/O model, behaviour profiles, API and conformance.",
};

export default function DocsIndex() {
  return (
    <DocsShell
      active=""
      title="Documentation"
      lead="New here? Start with Install and Getting started."
    >
      {NAV.map((section) => (
        <section key={section.group}>
          <h2 id={section.group.toLowerCase().replaceAll(" ", "-")}>{section.group}</h2>
          <ul>
            {section.items.map((item) => (
              <li key={item.slug}>
                <a href={`/docs/${item.slug}`}>{item.label}</a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </DocsShell>
  );
}
