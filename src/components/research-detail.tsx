import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DcfSchedule, Metric, SensitivityTable, percent, usd } from "./research-calculation";
import { fmt } from "@/components/tape";
import { FINANCIAL_PERIOD, RESEARCH_AS_OF, RESEARCH_CHECKED, RESEARCH_DISCLAIMER, type ResearchCompany } from "@/lib/research-data";
import { calculateDcf, discountLabel, valuationDiscount, type ScenarioName } from "@/lib/research-valuation";

type DetailCompany = ResearchCompany & { financialPeriod?: string; priceAsOf?: string };
/** checkDate set = record from a daily screen; otherwise the archival November worked example. */
export function ResearchSources({ company, checkDate }: { company: DetailCompany; checkDate?: string | undefined }) {
  const asOf = company.priceAsOf ?? RESEARCH_AS_OF, period = company.financialPeriod ?? FINANCIAL_PERIOD, checked = checkDate ?? RESEARCH_CHECKED;
  return (
    <section className="space-y-2 text-sm" aria-label={`${company.ticker} sources and reference dates`}>
      <h3 className="font-semibold">Sources & reference dates</h3>
      <ul className="space-y-2">
        <li><a className="research-source-link" href={company.statisticsUrl} target="_blank" rel="noopener noreferrer" aria-label={`${company.company} closing price, trailing financial metrics and share statistics — Stock Analysis`}>Stock Analysis · {company.ticker} price & trailing metrics</a><p className="text-muted-foreground">Price as of {asOf}. {period}. Third-party trailing metrics, not a single-quarter company release. Source checked {checked}.</p></li>
        <li><a className="research-source-link" href={company.releaseUrl} target="_blank" rel="noopener noreferrer" aria-label={`${company.company} ${checkDate ? "latest company release" : "third-quarter 2026 company earnings release"}, ${company.releaseDate}`}>{company.company} · {checkDate ? "Latest company release" : "Q3 2026 earnings release"}</a><p className="text-muted-foreground">Published {company.releaseDate}{checkDate ? "" : "; quarter through September 2026"}. Company commentary and guidance are distinct from the trailing metrics above. Source checked {checked}.</p></li>
      </ul>
      <p className="text-muted-foreground">Sources may subsequently change; {checkDate ? `this record is from the daily check dated ${checkDate} and is not updated after that date.` : "this snapshot is archival and does not automatically refresh."} {RESEARCH_DISCLAIMER}</p>
    </section>
  );
}

export function ResearchDetail({ company, margin, checkDate }: { company: DetailCompany; margin: number | null; checkDate?: string | undefined }) {
  const [name, setName] = useState<ScenarioName>("base");
  const scenario = company.scenarios[name];
  const result = calculateDcf(scenario, company.shares);
  const base = calculateDcf(company.scenarios.base, company.shares);
  const discount = margin === null ? null : valuationDiscount(base.perShare, company.price, margin);
  return (
    <div className="space-y-6 px-4 py-6 md:px-6" id={`research-detail-${company.ticker}`}>
      <h2 className="group-header">{company.company} · {company.ticker}</h2>
      <p className="text-sm text-muted-foreground">{company.sector} · {company.country}. {checkDate ? `Daily screen record checked ${checkDate}` : "Archival research snapshot"}, not a recommendation.</p>
      <section className="space-y-2 text-sm">
        <h3 className="font-semibold">Reported history & normalization</h3>
        <p>Reported trailing FCF: ${fmt(company.fcf, company.fcf < 1 ? 5 : 2)}B; debt / EBITDA: {fmt(company.leverage)}×. {company.financialPeriod ?? FINANCIAL_PERIOD}; source: {checkDate ? "linked statistics page" : "Stock Analysis"}. These historical metrics are not projected FCFE.</p>
        <p>{company.normalization}</p>
        <p><span className="font-semibold">Business drivers:</span> {company.drivers}</p>
        <p><span className="font-semibold">Risks:</span> {company.risks}</p>
      </section>
      <section className="space-y-3">
        <h3 className="font-semibold">Hypothetical analyst scenarios</h3>
        <p className="text-sm text-muted-foreground">Bear, base and bull describe different assumptions, not probability-weighted forecasts. Discount rates are illustrative estimates, not observed market rates.</p>
        <div className="segmented" role="group" aria-label={`${company.ticker} scenario`}>
          {(["bear", "base", "bull"] as const).map((s) => <Button key={s} variant="ghost" data-active={name === s} aria-pressed={name === s} className="capitalize !min-h-11 active:opacity-60" onClick={() => setName(s)}>{s}</Button>)}
        </div>
        <p className="text-2xl font-semibold text-link">{usd(result.perShare)} <span className="text-sm font-normal text-muted-foreground">modeled {name} value / share</span></p>
        <p className="text-sm text-muted-foreground">{RESEARCH_DISCLAIMER}</p>
      </section>
      <DcfSchedule result={result} scenario={scenario} shares={company.shares} />
      <dl className="group">
        <Metric label="Base-value discount: (base − price) / base">{discount ? percent(discount.marginOfSafety) : "Unavailable"}</Metric>
        <Metric label="Arithmetic threshold: base × (1 − selected margin)">{discount ? usd(discount.threshold) : "Unavailable"}</Metric>
      </dl>
      <p className="text-sm text-muted-foreground">{discount ? discountLabel(discount.meets) : "Enter a valid selected margin."} The threshold is conditional arithmetic using the base scenario and the {checkDate ? "observed" : "archival"} price, not an entry-price recommendation.</p>
      <SensitivityTable scenario={scenario} shares={company.shares} />
      <ResearchSources company={company} checkDate={checkDate} />
    </div>
  );
}