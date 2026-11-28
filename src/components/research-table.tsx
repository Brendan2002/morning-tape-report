import { Fragment, useState } from "react";
import { ArrowDownWideNarrow, ArrowUpWideNarrow, ChevronDown, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fmt } from "@/components/tape";
import { RESEARCH_AS_OF, RESEARCH_COMPANIES, RESEARCH_DISCLAIMER } from "@/lib/research-data";
import { calculateDcf, discountLabel, sortResearch, valuationDiscount, type SortKey } from "@/lib/research-valuation";
import { percent, usd } from "./research-calculation";
import { ResearchDetail } from "./research-detail";

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: "company", label: "Company" }, { key: "ticker", label: "Ticker" }, { key: "sector", label: "Sector" },
  { key: "price", label: "Observed price" }, { key: "baseValue", label: "Base modeled value" },
  { key: "marginOfSafety", label: "Calculated valuation discount" }, { key: "fcf", label: "Reported trailing FCF" }, { key: "leverage", label: "Debt / EBITDA" },
];
const sectors = [...new Set(RESEARCH_COMPANIES.map((c) => c.sector))].sort();

export function ResearchTable() {
  const [query, setQuery] = useState("");
  const [sector, setSector] = useState("");
  const [status, setStatus] = useState("all");
  const [marginInput, setMarginInput] = useState("30");
  const [sort, setSort] = useState<SortKey>("company");
  const [direction, setDirection] = useState<"asc" | "desc">("asc");
  const [expanded, setExpanded] = useState<string | null>(null);
  const parsedMargin = marginInput.trim() === "" ? NaN : Number(marginInput) / 100;
  const margin = Number.isFinite(parsedMargin) && parsedMargin >= 0 && parsedMargin < 1 ? parsedMargin : null;
  const rows = RESEARCH_COMPANIES.map((company) => {
    const bear = calculateDcf(company.scenarios.bear, company.shares).perShare;
    const baseValue = calculateDcf(company.scenarios.base, company.shares).perShare;
    const bull = calculateDcf(company.scenarios.bull, company.shares).perShare;
    const discount = margin === null ? null : valuationDiscount(baseValue, company.price, margin);
    return { ...company, bear, baseValue, bull, discount, marginOfSafety: (baseValue - company.price) / baseValue };
  });
  const filtered = sortResearch(rows.filter((c) =>
    `${c.company} ${c.ticker} ${c.sector}`.toLowerCase().includes(query.trim().toLowerCase()) &&
    (!sector || c.sector === sector) &&
    (status === "all" || (c.discount !== null && (status === "meets" ? c.discount.meets : !c.discount.meets))),
  ), sort, direction);
  return (
    <section className="space-y-4" aria-labelledby="snapshot-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 id="snapshot-title" className="group-header">Archival research snapshot</h2><span className="text-sm text-muted-foreground">USD · {RESEARCH_COMPANIES.length} worked examples</span></div>
      <p className="text-sm text-muted-foreground">Observed prices as of {RESEARCH_AS_OF}; source: Stock Analysis. Trailing financials through September 2026. No live feed or automatic refresh.</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <label className="block space-y-1 text-sm"><span className="inline-flex items-center gap-2"><Search className="h-4 w-4" aria-hidden />Company or ticker</span><Input className="field shadow-none" type="search" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
        <label className="block space-y-1 text-sm">Sector<select aria-label="Sector" className="field" value={sector} onChange={(e) => setSector(e.target.value)}><option value="">All sectors</option>{sectors.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label className="block space-y-1 text-sm">Selected valuation discount (%)<Input className="field shadow-none" type="number" step="1" min="0" max="99" value={marginInput} onChange={(e) => setMarginInput(e.target.value)} aria-invalid={margin === null} aria-describedby="margin-note" /></label>
        <label className="block space-y-1 text-sm">Discount condition<select aria-label="Discount condition" className="field" value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">All examples</option><option value="meets">Meets selected valuation discount</option><option value="below">Below selected valuation discount</option></select></label>
        <label className="block space-y-1 text-sm">Sort by<select aria-label="Sort by" className="field" value={sort} onChange={(e) => { const next = SORT_OPTIONS.find((s) => s.key === e.target.value); if (next) setSort(next.key); }}>{SORT_OPTIONS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}</select></label>
        <div className="flex items-end"><Button variant="ghost" className="min-h-11 text-link active:opacity-60" aria-label={`Sort ${direction === "asc" ? "ascending" : "descending"}; switch direction`} onClick={() => setDirection((d) => d === "asc" ? "desc" : "asc")}>{direction === "asc" ? <ArrowUpWideNarrow aria-hidden /> : <ArrowDownWideNarrow aria-hidden />}{direction === "asc" ? "Ascending" : "Descending"}</Button></div>
      </div>
      <p id="margin-note" className="text-sm text-muted-foreground">Margin of safety = (base modeled value − observed price) / base modeled value. Conditional threshold = base value × (1 − selected margin). Sorting and filters do not imply suitability; the threshold is not an entry-price recommendation.</p>
      {margin === null && <p role="alert" className="text-sm">Unavailable — selected margin must be at least 0% and below 100%.</p>}
      <p className="text-sm text-muted-foreground">{RESEARCH_DISCLAIMER}</p>
      <p className="text-sm text-muted-foreground" aria-live="polite">{filtered.length} of {rows.length} examples</p>
      <div className="group">
        <table className="research-table" role="table">
          <caption className="sr-only">Archival stock research: observed prices, hypothetical analyst values, valuation discounts, trailing FCF and leverage. Values are USD per share unless otherwise noted.</caption>
          <thead><tr role="row"><th scope="col">Company</th><th scope="col">Observed price</th><th scope="col">Modeled values</th><th scope="col">Valuation discount</th><th scope="col">Conditional threshold</th><th scope="col">TTM FCF</th><th scope="col">Debt / EBITDA</th><th scope="col"><span className="sr-only">Company details</span></th></tr></thead>
          <tbody>{filtered.map((c) => {
            const open = expanded === c.ticker;
            return <Fragment key={c.ticker}>
              <tr role="row" className="research-company-row">
                <th scope="row" className="research-company"><span className="block font-semibold">{c.company}</span><span className="block text-sm font-semibold text-link">{c.ticker}</span><span className="block text-xs font-normal text-muted-foreground">{c.sector}</span></th>
                <td role="cell"><span className="research-mobile-label" aria-hidden>Observed price</span><div><span className="block font-semibold">{usd(c.price)}</span><a className="research-source-link block text-xs" href={c.statisticsUrl} target="_blank" rel="noopener noreferrer" aria-label={`${c.company} November 27, 2026 closing price — Stock Analysis`}>Stock Analysis</a><span className="block text-xs text-muted-foreground">Nov 27, 2026<br />1:00pm ET · archival</span></div></td>
                <td role="cell"><span className="research-mobile-label" aria-hidden>Hypothetical values</span><dl className="space-y-1 text-sm"><div className="flex justify-between gap-2"><dt className="text-muted-foreground">Bear</dt><dd>{usd(c.bear)}</dd></div><div className="flex justify-between gap-2 font-semibold"><dt>Base</dt><dd>{usd(c.baseValue)}</dd></div><div className="flex justify-between gap-2"><dt className="text-muted-foreground">Bull</dt><dd>{usd(c.bull)}</dd></div></dl></td>
                <td role="cell"><span className="research-mobile-label" aria-hidden>Valuation discount</span><div><span className="font-semibold">{percent(c.marginOfSafety)}</span><span className="mt-1 block text-xs text-muted-foreground">{c.discount ? discountLabel(c.discount.meets) : "Unavailable"}</span></div></td>
                <td role="cell"><span className="research-mobile-label" aria-hidden>Conditional threshold</span><div>{c.discount ? usd(c.discount.threshold) : "Unavailable"}<span className="block text-xs text-muted-foreground">{margin === null ? "Invalid margin" : `At ${percent(margin)} margin`}</span></div></td>
                <td role="cell"><span className="research-mobile-label" aria-hidden>Reported TTM FCF</span><div>${fmt(c.fcf, c.fcf < 1 ? 5 : 2)}B<span className="block text-xs text-muted-foreground">Through Sep 2026</span></div></td>
                <td role="cell"><span className="research-mobile-label" aria-hidden>Debt / EBITDA</span><div>{fmt(c.leverage)}×<span className="block text-xs text-muted-foreground">Through Sep 2026</span></div></td>
                <td role="cell" className="research-detail-control"><Button variant="ghost" size="icon" className="h-11 w-11 shrink-0 text-link active:opacity-60" title={`${open ? "Collapse" : "Expand"} ${c.company} research details`} aria-label={`${open ? "Collapse" : "Expand"} ${c.company} research details`} aria-expanded={open} aria-controls={`research-detail-${c.ticker}`} onClick={() => setExpanded(open ? null : c.ticker)}><ChevronDown className={open ? "rotate-180" : ""} aria-hidden /></Button></td>
              </tr>
              <tr role="row" className="research-notes-row"><td role="cell" colSpan={8}><p><span className="font-semibold">Drivers:</span> {c.drivers} <span className="font-semibold">Risks:</span> {c.risks}</p><p className="mt-1 text-muted-foreground">Trailing FCF and leverage: Stock Analysis. Company commentary: Q3 release dated {c.releaseDate}. <a className="research-source-link" href={c.releaseUrl} target="_blank" rel="noopener noreferrer" aria-label={`${c.company} third-quarter 2026 results and business risks`}>Company release</a></p></td></tr>
              {open && <tr role="row" className="research-expanded-row"><td role="cell" colSpan={8}><ResearchDetail company={c} margin={margin} /></td></tr>}
            </Fragment>;
          })}</tbody>
        </table>
        {filtered.length === 0 && <p className="p-6 text-sm">No examples match these filters.</p>}
      </div>
    </section>
  );
}