import type { Metadata } from "next";

import { ApplicationPageHeader } from "@/components/application-page-header";
import { SearchPageContent } from "@/components/search/search-page-content";
import { renderProtectedApplicationPage } from "@/lib/auth/protected-page";

export const metadata: Metadata = {
  title: "Explore",
  description: "Find graduate programs and universities.",
};

export default function ExplorePage() {
  return renderProtectedApplicationPage("/explore", () => (
    <main className="flex-1">
      <ApplicationPageHeader
        title="Explore"
        description="Find graduate programs and universities."
      />

      <SearchPageContent />
    </main>
  ));
}
