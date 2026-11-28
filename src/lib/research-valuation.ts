export type CashFlows = readonly [number, number, number, number, number];
export type ScenarioName = "bear" | "base" | "bull";
export interface Scenario {
  cashFlows: CashFlows;
  rate: number;
  growth: number;
}

/** FCFE and share amounts use billions. No extra debt deduction: FCFE is after interest. */
export function calculateDcf(scenario: Scenario, shares: number) {
  const { cashFlows, rate, growth } = scenario;
  if (!Number.isFinite(shares) || shares <= 0) throw new Error("Share count must be positive and finite.");
  if (cashFlows.length !== 5 || cashFlows.some((cf) => !Number.isFinite(cf) || cf <= 0)) {
    throw new Error("Enter five positive, finite annual FCFE amounts.");
  }
  if (!Number.isFinite(rate) || rate <= 0) throw new Error("Equity discount rate must be positive and finite.");
  if (!Number.isFinite(growth) || growth <= -1) throw new Error("Terminal growth must be finite and greater than −1.");
  if (rate <= growth) throw new Error("Equity discount rate must exceed terminal growth (r > g).");
  const years = cashFlows.map((cashFlow, i) => {
    const year = i + 1;
    const discountFactor = 1 / (1 + rate) ** year;
    return { year, cashFlow, discountFactor, presentValue: cashFlow * discountFactor };
  });
  const cashFlowPresentValue = years.reduce((sum, year) => sum + year.presentValue, 0);
  const terminalCashFlow = cashFlows[4] * (1 + growth);
  const terminalValue = terminalCashFlow / (rate - growth);
  const terminalPresentValue = terminalValue / (1 + rate) ** 5;
  const equityValue = cashFlowPresentValue + terminalPresentValue;
  const perShare = equityValue / shares;
  if (![terminalValue, equityValue, perShare].every((v) => Number.isFinite(v) && v > 0)) {
    throw new Error("These inputs exceed the calculation range; choose finite, positive results.");
  }
  return { years, cashFlowPresentValue, terminalCashFlow, terminalValue, terminalPresentValue, equityValue, perShare };
}
export type DcfResult = ReturnType<typeof calculateDcf>;

export function valuationDiscount(baseValue: number, price: number, margin: number) {
  if (![baseValue, price, margin].every(Number.isFinite) || baseValue <= 0 || price <= 0) {
    throw new Error("Modeled value and observed price must be positive and finite.");
  }
  if (margin < 0 || margin >= 1) throw new Error("Selected margin must be at least 0% and below 100%.");
  const threshold = baseValue * (1 - margin);
  const marginOfSafety = (baseValue - price) / baseValue;
  // Ignore only machine-precision drift at exact equality, never a price-sized tolerance.
  const equalityTolerance = Number.EPSILON * Math.max(price, threshold) * 8;
  return { threshold, marginOfSafety, meets: price <= threshold + equalityTolerance };
}

export const discountLabel = (meets: boolean) => meets
  ? "Meets selected valuation discount"
  : "Below selected valuation discount";

export function sensitivity(scenario: Scenario, shares: number) {
  return [-0.01, 0, 0.01].map((rateOffset) => ({
    rate: scenario.rate + rateOffset,
    cells: [-0.005, 0, 0.005].map((growthOffset) => {
      const growth = scenario.growth + growthOffset;
      try {
        return { growth, value: calculateDcf({ ...scenario, rate: scenario.rate + rateOffset, growth }, shares).perShare };
      } catch {
        return { growth, value: null };
      }
    }),
  }));
}

export type SortKey = "company" | "ticker" | "sector" | "price" | "baseValue" | "marginOfSafety" | "fcf" | "leverage";
export interface SortableResearch {
  company: string; ticker: string; sector: string; price: number;
  baseValue: number; marginOfSafety: number; fcf: number; leverage: number;
}
/** Sorting is an arithmetic/text ordering, never a suitability ranking. */
export function sortResearch<T extends SortableResearch>(rows: readonly T[], key: SortKey, direction: "asc" | "desc") {
  return [...rows].sort((a, b) => {
    const av = a[key], bv = b[key];
    const difference = typeof av === "number" && typeof bv === "number"
      ? av - bv : String(av).localeCompare(String(bv), "en");
    const stable = difference || a.ticker.localeCompare(b.ticker, "en");
    return direction === "asc" ? stable : -stable;
  });
}