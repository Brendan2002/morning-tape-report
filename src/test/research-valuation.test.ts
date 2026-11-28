import { describe, expect, it } from "vitest";
import { RESEARCH_COMPANIES } from "@/lib/research-data";
import { calculateDcf, sensitivity, sortResearch, valuationDiscount, type Scenario } from "@/lib/research-valuation";

const basic: Scenario = { cashFlows: [1, 1, 1, 1, 1], rate: .10, growth: 0 };
describe("five-year FCFE research model", () => {
  it.each([
    ["CMCSA", 40.09], ["TAP", 52.18], ["GIL", 46.05], ["PYPL", 74.73], ["UHS", 218.08],
  ] as const)("computes %s base/share from the supplied assumptions", (ticker, expected) => {
    const company = RESEARCH_COMPANIES.find((c) => c.ticker === ticker);
    if (!company) throw new Error("Missing company");
    expect(calculateDcf(company.scenarios.base, company.shares).perShare).toBeCloseTo(expected, 2);
  });
  it("discounts annual FCFE and terminal value without a second debt deduction", () => {
    const result = calculateDcf(basic, 2);
    expect(result.perShare).toBeCloseTo(5, 10);
    expect(result.years[0]?.presentValue).toBeCloseTo(1 / 1.1, 10);
    expect(result.terminalValue).toBe(10);
    expect(result.terminalPresentValue).toBeCloseTo(10 / 1.1 ** 5, 10);
    expect(result.equityValue).toBeCloseTo(10, 10);
  });
  it.each([.10, .11])("rejects growth %s when r <= g", (growth) => {
    expect(() => calculateDcf({ ...basic, growth }, 1)).toThrow("r > g");
  });
  it.each([0, -1, NaN, Infinity])("rejects nonpositive/nonfinite shares %s", (shares) => {
    expect(() => calculateDcf(basic, shares)).toThrow("Share count");
  });
  it("rejects nonpositive cash flows, invalid rates and terminal growth", () => {
    expect(() => calculateDcf({ ...basic, cashFlows: [1, 1, 0, 1, 1] }, 1)).toThrow("FCFE");
    expect(() => calculateDcf({ ...basic, rate: 0 }, 1)).toThrow("discount rate");
    expect(() => calculateDcf({ ...basic, rate: NaN }, 1)).toThrow("discount rate");
    expect(() => calculateDcf({ ...basic, growth: -1 }, 1)).toThrow("Terminal growth");
  });
  it("allows negative terminal growth above -1", () => {
    expect(calculateDcf({ ...basic, growth: -.005 }, 1).perShare).toBeGreaterThan(0);
  });
  it("computes the 30% arithmetic threshold, with equality qualifying", () => {
    expect(valuationDiscount(100, 70, .30)).toEqual({ threshold: 70, marginOfSafety: .30, meets: true });
    expect(valuationDiscount(100, 70.01, .30).meets).toBe(false);
  });
  it("keeps the exact DCF threshold boundary stable despite floating-point rounding", () => {
    const base = calculateDcf(basic, 1).perShare;
    expect(valuationDiscount(base, 7, .30).meets).toBe(true);
    expect(valuationDiscount(base, 7.000001, .30).meets).toBe(false);
  });
  it("only CMCSA meets the supplied default 30% discount", () => {
    const qualifying = RESEARCH_COMPANIES.filter((c) => valuationDiscount(calculateDcf(c.scenarios.base, c.shares).perShare, c.price, .30).meets);
    expect(qualifying.map((c) => c.ticker)).toEqual(["CMCSA"]);
  });
  it("rejects invalid margins and prices", () => {
    for (const margin of [-.01, 1, Infinity]) expect(() => valuationDiscount(100, 70, margin)).toThrow();
    for (const price of [0, -1, NaN]) expect(() => valuationDiscount(100, price, .30)).toThrow();
    expect(() => valuationDiscount(0, 70, .30)).toThrow();
  });
  it("computes sensitivity and explicitly marks invalid rate-growth cells", () => {
    const grid = sensitivity({ ...basic, growth: .095 }, 1);
    expect(grid[0]?.cells[1]?.value).toBeNull();
    expect(sensitivity(basic, 2)[1]?.cells[1]?.value).toBeCloseTo(5, 10);
  });
  it("sorts numeric and text fields without mutating the snapshot", () => {
    const rows = RESEARCH_COMPANIES.map((c) => ({ ...c, baseValue: calculateDcf(c.scenarios.base, c.shares).perShare, marginOfSafety: 0 }));
    expect(sortResearch(rows, "price", "asc").map((c) => c.ticker)).toEqual(["CMCSA", "GIL", "TAP", "PYPL", "UHS"]);
    expect(sortResearch(rows, "price", "desc").map((c) => c.ticker)).toEqual(["UHS", "PYPL", "TAP", "GIL", "CMCSA"]);
    expect(sortResearch(rows, "company", "asc").map((c) => c.ticker)).toEqual(["CMCSA", "GIL", "TAP", "PYPL", "UHS"]);
    expect(rows.map((c) => c.ticker)).toEqual(["CMCSA", "TAP", "GIL", "PYPL", "UHS"]);
  });
});