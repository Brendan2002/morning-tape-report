import { describe, expect, it } from "vitest";
import { RESEARCH_COMPANIES } from "@/lib/research-data";
import { parseDailyCompany, parseDailySnapshot, safeHttpsUrl } from "@/lib/research-daily";

const rec = (ticker: string, over: Record<string, unknown> = {}) => {
  const c = RESEARCH_COMPANIES.find((x) => x.ticker === ticker)!;
  return { ...c, financialPeriod: "TTM", priceAsOf: "2026-11-27 close", ...over };
};
const row = (companies: unknown[], status = "complete") => ({ check_date: "2026-11-30", checked_at: "2026-11-30T12:00:00Z", market_as_of: null, status, screened_count: 5, coverage_note: "test", companies });

describe("daily research records", () => {
  it("accepts only https URLs", () => {
    expect(safeHttpsUrl("javascript:alert(1)")).toBeNull();
    expect(safeHttpsUrl("http://example.com")).toBeNull();
    expect(safeHttpsUrl("https://example.com/a")).toBe("https://example.com/a");
  });
  it("rejects invalid price, shares, r <= g and bad URLs", () => {
    expect(parseDailyCompany(rec("CMCSA"))).not.toBeNull();
    expect(parseDailyCompany(rec("CMCSA", { price: 0 }))).toBeNull();
    expect(parseDailyCompany(rec("CMCSA", { shares: -1 }))).toBeNull();
    expect(parseDailyCompany(rec("CMCSA", { releaseUrl: "javascript:x" }))).toBeNull();
    const bad = rec("CMCSA"); expect(parseDailyCompany({ ...bad, scenarios: { ...bad.scenarios, base: { ...bad.scenarios.base, growth: .2 } } })).toBeNull();
  });
  it("lists only companies with a computed base discount of at least 30%", () => {
    const snap = parseDailySnapshot(row(RESEARCH_COMPANIES.map((c) => rec(c.ticker))))!;
    expect(snap.companies.map((c) => c.ticker)).toEqual(["CMCSA"]);
  });
  it("ignores stored valuation numbers and keeps complete-zero distinct from unavailable", () => {
    const snap = parseDailySnapshot(row([rec("TAP", { baseValue: 999, marginOfSafety: .9 })]))!;
    expect(snap.status).toBe("complete");
    expect(snap.companies).toHaveLength(0);
    const un = parseDailySnapshot(row([rec("CMCSA")], "unavailable"))!;
    expect(un.status).toBe("unavailable");
    expect(un.companies).toHaveLength(0);
  });
});
