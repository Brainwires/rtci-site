import { SearchResults } from "./results.tsx";

export const metadata = {
  title: "Search",
  description: "Search the rtci guides and API reference.",
  robots: { index: false, follow: true },
};

/** The one interactive route on the site: a Server Component shell around the island. */
export default function SearchPage() {
  return <SearchResults />;
}
