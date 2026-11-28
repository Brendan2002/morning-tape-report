import type { ReactNode } from "react";
import { fmt } from "@/components/tape";
import { calculateDcf, sensitivity, type DcfResult, type Scenario } from "@/lib/research-valuation";

export const usd = (value: number) => `$${fmt(value)}`;
export const percent = (value: number) => `${fmt(value * 100)}%`;

export function Metric({ label, children }: { label: string; children: ReactNode }) {
  return <div className="row research-metric"><dt className="text-muted-foreground">{label}</dt><dd className="text-right font-medium">{children}</dd></div>;
}

export function DcfSchedule({ result, scenario, shares }: { result: DcfResult; scenario: Scenario; shares: number }) {
  return (
    <section className="space-y-4" aria-label="Transparent five-year FCFE calculation">
      <h3 className="font-semibold">Five-year FCFE calculation</h3>
      <p className="text-sm text-muted-foreground">Projected cash flows, not historical results. USD billions; fixed company shares in billions. Equity discount rate r = {scenario.rate} ({percent(scenario.rate)}); terminal growth g = {scenario.growth} ({percent(scenario.growth)}).</p>
      <table className="research-calc-table">
        <caption className="sr-only">Hypothetical annual cash flows discounted to present value, in USD billions</caption>
        <thead><tr><th scope="col">Year</th><th scope="col">FCFE ($B)</th><th scope="col">Discount<br />factor</th><th scope="col">PV ($B)</th></tr></thead>
        <tbody>{result.years.map((year) => <tr key={year.year}><th scope="row">{year.year}</th><td>{fmt(year.cashFlow, 3)}</td><td>{fmt(year.discountFactor, 4)}</td><td>{fmt(year.presentValue, 3)}</td></tr>)}</tbody>
      </table>
      <dl className="group">
        <Metric label="PV of years 1–5">${fmt(result.cashFlowPresentValue, 3)}B</Metric>
        <Metric label="Year 6 FCFE: year 5 × (1 + g)">${fmt(result.terminalCashFlow, 3)}B</Metric>
        <Metric label="Terminal value: year 6 FCFE / (r − g)">${fmt(result.terminalValue, 3)}B</Metric>
        <Metric label="Terminal PV: terminal value / (1 + r)⁵">${fmt(result.terminalPresentValue, 3)}B</Metric>
        <Metric label="Equity value: annual PV + terminal PV">${fmt(result.equityValue, 3)}B</Metric>
        <Metric label="Fixed company share count">{fmt(shares, 5)}B</Metric>
        <Metric label="Modeled value: equity value / shares">{usd(result.perShare)} / share</Metric>
      </dl>
      <p className="text-sm text-muted-foreground">Annual PV = FCFEₜ / (1 + r)ᵗ. FCFE is cash flow to equity after interest; debt is not subtracted again. No additional cash balance is added. Share count stays fixed, with no assumed future buybacks or dilution. Terminal value is {percent(result.terminalPresentValue / result.equityValue)} of modeled equity value.</p>
    </section>
  );
}

export function SensitivityTable({ scenario, shares }: { scenario: Scenario; shares: number }) {
  const grid = sensitivity(scenario, shares);
  const middle = grid[1];
  if (!middle) return null;
  return (
    <section className="space-y-3" aria-label="Discount rate and terminal growth sensitivity">
      <h3 className="font-semibold">Rate & growth sensitivity</h3>
      <p className="text-sm text-muted-foreground">Hypothetical USD value per share. Rates vary by ±1 percentage point; terminal growth by ±0.5 percentage points. Other inputs stay fixed.</p>
      <table className="research-calc-table">
        <caption className="sr-only">Per-share sensitivity: equity discount rates in rows, terminal growth in columns</caption>
        <thead><tr><th scope="col">r ↓ / g →</th>{middle.cells.map((cell) => <th scope="col" key={cell.growth}>{percent(cell.growth)}</th>)}</tr></thead>
        <tbody>{grid.map((row) => <tr key={row.rate}><th scope="row">{percent(row.rate)}</th>{row.cells.map((cell) => <td key={cell.growth} className={row.rate === scenario.rate && cell.growth === scenario.growth ? "bg-fill font-semibold text-link" : ""}>{cell.value === null ? <span title="Invalid inputs: discount rate must exceed terminal growth">Invalid</span> : usd(cell.value)}</td>)}</tr>)}</tbody>
      </table>
    </section>
  );
}