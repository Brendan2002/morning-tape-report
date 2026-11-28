import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DcfSchedule, Metric, SensitivityTable, percent, usd } from "./research-calculation";
import { RESEARCH_AS_OF, RESEARCH_COMPANIES, RESEARCH_DISCLAIMER, type ResearchCompany } from "@/lib/research-data";
import { calculateDcf, discountLabel, valuationDiscount, type CashFlows, type ScenarioName } from "@/lib/research-valuation";

interface Inputs {
  shares: string; price: string; flows: [string, string, string, string, string];
  rate: string; growth: string; margin: string;
}
const emptyInputs = (margin: number): Inputs => ({ shares: "", price: "", flows: ["", "", "", "", ""], rate: ".105", growth: ".02", margin: String(margin * 100) });
const presetInputs = (c: ResearchCompany, name: ScenarioName, margin: number): Inputs => ({
  shares: String(c.shares), price: String(c.price), flows: c.scenarios[name].cashFlows.map(String) as Inputs["flows"],
  rate: String(c.scenarios[name].rate), growth: String(c.scenarios[name].growth), margin: String(margin * 100),
});
const numeric = (value: string) => value.trim() === "" ? NaN : Number(value);

function NumericField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="block min-w-0 space-y-1 text-sm"><span>{label}</span><Input className="field shadow-none" type="number" step="any" value={value} onChange={(e) => onChange(e.target.value)} /></label>;
}

export function ResearchCalculator() {
  const first = RESEARCH_COMPANIES[0];
  const [ticker, setTicker] = useState(first?.ticker ?? "manual");
  const [name, setName] = useState<ScenarioName>("base");
  const [inputs, setInputs] = useState<Inputs>(() => first ? presetInputs(first, "base", .30) : emptyInputs(.30));
  const [custom, setCustom] = useState(false);
  const [manualLabel, setManualLabel] = useState("");
  const [reference, setReference] = useState("");
  const [referenceDate, setReferenceDate] = useState("");
  const company = RESEARCH_COMPANIES.find((c) => c.ticker === ticker);
  const load = (nextTicker: string, nextName: ScenarioName) => {
    setTicker(nextTicker); setName(nextName);
    const next = RESEARCH_COMPANIES.find((c) => c.ticker === nextTicker);
    setInputs(next ? presetInputs(next, nextName, .30) : emptyInputs(.30));
    setCustom(false); setManualLabel(""); setReference(""); setReferenceDate("");
  };
  const update = (key: Exclude<keyof Inputs, "flows">, value: string) => {
    setInputs((old) => ({ ...old, [key]: value })); setCustom(true);
  };
  const scenario = { cashFlows: inputs.flows.map(numeric) as unknown as CashFlows, rate: numeric(inputs.rate), growth: numeric(inputs.growth) };
  const shares = numeric(inputs.shares), price = numeric(inputs.price), margin = numeric(inputs.margin) / 100;
  const calculation = (() => {
    try {
      const result = calculateDcf(scenario, shares);
      return { result, discount: valuationDiscount(result.perShare, price, margin), error: null };
    } catch (error) {
      return { result: null, discount: null, error: error instanceof Error ? error.message : "Enter valid inputs." };
    }
  })();
  return (
    <section id="scenario-calculator" className="space-y-6 scroll-mt-32" aria-labelledby="calculator-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="calculator-title" className="group-header">Scenario calculator</h2>
        <Button variant="ghost" className="min-h-11 text-link active:opacity-60" onClick={() => load(ticker, name)}><RotateCcw aria-hidden />Reset</Button>
      </div>
      <p className="text-sm text-muted-foreground">{RESEARCH_DISCLAIMER} Custom inputs are hypothetical and unverified. Company share count means all company shares outstanding, not a personal holding.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1 text-sm">Research example<select aria-label="Research example" className="field" value={ticker} onChange={(e) => load(e.target.value, name)}>{RESEARCH_COMPANIES.map((c) => <option key={c.ticker} value={c.ticker}>{c.ticker} · {c.company}</option>)}<option value="manual">Other ticker · manual inputs</option></select></label>
        <label className="block space-y-1 text-sm">Starting scenario<select aria-label="Starting scenario" className="field" value={name} disabled={!company} onChange={(e) => { const n = e.target.value; if (n === "bear" || n === "base" || n === "bull") load(ticker, n); }}><option value="bear">Bear</option><option value="base">Base</option><option value="bull">Bull</option></select></label>
      </div>
      {!company && <div className="space-y-4">
        <p className="text-sm text-muted-foreground">Fundamental lookup is unavailable from the existing integrations. Other tickers use manual inputs only; no price or financial results are fetched or invented.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1 text-sm">Company / ticker label<Input className="field shadow-none" value={manualLabel} onChange={(e) => setManualLabel(e.target.value)} maxLength={100} /></label>
          <label className="block space-y-1 text-sm">Input reference date<Input className="field shadow-none" type="date" value={referenceDate} onChange={(e) => setReferenceDate(e.target.value)} /></label>
          <label className="block space-y-1 text-sm sm:col-span-2">Source reference (optional, unverified)<Input className="field shadow-none" value={reference} onChange={(e) => setReference(e.target.value)} maxLength={500} /></label>
        </div>
      </div>}
      <p className="text-sm font-semibold text-link">{custom || !company ? `Custom hypothetical inputs${manualLabel ? ` · ${manualLabel}` : ""}` : `${company.ticker} · archival ${name} assumptions`}</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <NumericField label="Fixed company shares (billions)" value={inputs.shares} onChange={(v) => update("shares", v)} />
        <NumericField label={custom || !company ? "Hypothetical price (USD / share)" : "Archival observed price (USD / share)"} value={inputs.price} onChange={(v) => update("price", v)} />
        {inputs.flows.map((value, i) => <NumericField key={i} label={`Year ${i + 1} FCFE (USD billions)`} value={value} onChange={(v) => { setInputs((old) => { const flows = [...old.flows] as Inputs["flows"]; flows[i] = v; return { ...old, flows }; }); setCustom(true); }} />)}
        <NumericField label="Equity discount rate r (decimal)" value={inputs.rate} onChange={(v) => update("rate", v)} />
        <NumericField label="Terminal growth g (decimal)" value={inputs.growth} onChange={(v) => update("growth", v)} />
        <NumericField label="Selected valuation discount (%)" value={inputs.margin} onChange={(v) => update("margin", v)} />
      </div>
      <p className="text-sm text-muted-foreground">Rates are decimals: 0.105 = 10.5%. Cash flows and shares are in billions. Inputs stay in this page and are not saved. {company ? `Archival price source: Stock Analysis; ${RESEARCH_AS_OF}. Model reference: November 28, 2026.` : `Manual reference: ${referenceDate || "not provided"}; ${reference || "no source supplied"}.`}</p>
      {calculation.error ? <p role="alert" className="rounded-lg bg-fill p-4 text-sm">Unavailable — {calculation.error}</p> : calculation.result && calculation.discount && <div className="space-y-6" aria-live="polite" aria-atomic="false">
        <dl className="group">
          <Metric label="Hypothetical modeled value / share">{usd(calculation.result.perShare)}</Metric>
          <Metric label="Valuation discount: (value − price) / value">{percent(calculation.discount.marginOfSafety)}</Metric>
          <Metric label="Arithmetic threshold: value × (1 − margin)">{usd(calculation.discount.threshold)}</Metric>
        </dl>
        <p className="text-sm font-medium">{discountLabel(calculation.discount.meets)}</p>
        <p className="text-sm text-muted-foreground">The threshold is conditional arithmetic, not an entry-price recommendation. {RESEARCH_DISCLAIMER}</p>
        <DcfSchedule result={calculation.result} scenario={scenario} shares={shares} />
        <SensitivityTable scenario={scenario} shares={shares} />
      </div>}
    </section>
  );
}