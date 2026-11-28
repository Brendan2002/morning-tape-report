import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/tape";
import { ResearchTable } from "@/components/research-table";
import { ResearchCalculator } from "@/components/research-calculator";
import { RESEARCH_CHECKED } from "@/lib/research-data";
import { DailyResearch } from "@/components/research-daily";
import { getDailyResearch } from "@/lib/reports.functions";

const TITLE = "Stock Research — Close & Open";
const DESCRIPTION = "Explore a dated five-company research example with transparent five-year FCFE valuations, scenario assumptions, sources and an editable educational calculator.";

export const Route = createFileRoute("/research")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://closeandopen.com/research" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://closeandopen.com/research" }],
  }),
  loader: () => getDailyResearch(),
  errorComponent: () => <p role="alert">Stock Research is unavailable. Please try again later.</p>,
  notFoundComponent: () => <p>Not found.</p>,
  component: StockResearch,
});

function StockResearch() {
  const daily = Route.useLoaderData();
  return (
    <div className="research-page space-y-10">
      <PageHeader title="Stock Research" subtitle={`Educational company research · snapshot checked ${RESEARCH_CHECKED}`} />
      <p className="max-w-3xl text-base">Educational company research in two parts: a daily screen, updated automatically and labelled with its own check date, and the original archival worked examples from November 27, 2026, which do not refresh. Neither is an exhaustive screen or an investment recommendation; reported history and hypothetical analyst scenarios are kept separate.</p>
      <DailyResearch {...daily} />
      <div className="border-t border-separator pt-8"><ResearchTable /></div>
      <div className="border-t border-separator pt-8"><ResearchCalculator /></div>
    </div>
  );
}