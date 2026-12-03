import { describe, expect, it } from "vitest";
import { RESEARCH_COMPANIES } from "@/lib/research-data";
import { NO_CHECK_MESSAGE, UNSUCCESSFUL_RUN_MESSAGE, completedZeroMessage, dailyHistoryOptions, dailyOptionLabel, dailyStatusLabel, missingCheckDates, parseDailyCompany, parseDailySnapshot, safeHttpsUrl } from "@/lib/research-daily";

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

describe("daily research history", () => {
  const snap = (check_date: string, companies: unknown[], status = "complete", screened_count = 36) =>
    parseDailySnapshot({ ...row(companies, status), check_date, screened_count })!;
  it("lists every ET date without a check from the oldest check through today", () => {
    expect(missingCheckDates(["2026-11-28", "2026-12-01", "2026-11-30"], "2026-12-03")).toEqual(["2026-11-29", "2026-12-02", "2026-12-03"]);
  });
  it("crosses month and year boundaries and reports no gaps when every date has a check", () => {
    expect(missingCheckDates(["2026-12-30"], "2027-01-02")).toEqual(["2026-12-31", "2027-01-01", "2027-01-02"]);
    expect(missingCheckDates(["2026-12-01", "2026-12-02"], "2026-12-02")).toEqual([]);
  });
  it("returns no gaps without any recorded check or with a check dated after today", () => {
    expect(missingCheckDates([], "2026-12-03")).toEqual([]);
    expect(missingCheckDates(["2026-12-05"], "2026-12-03")).toEqual([]);
  });
  it("labels complete checks with screened and qualifying counts", () => {
    expect(dailyStatusLabel(snap("2026-11-30", [], "complete", 46))).toBe("complete · 46 screened · 0 qualifying");
    expect(dailyStatusLabel(snap("2026-11-30", [rec("CMCSA"), rec("TAP")], "complete", 36))).toBe("complete · 36 screened · 1 qualifying");
  });
  it("labels unavailable checks as unsuccessful runs", () => {
    expect(dailyStatusLabel(snap("2026-11-30", [], "unavailable", 0))).toBe("unsuccessful run");
  });
  it("orders history newest first and labels dates without a check", () => {
    const opts = dailyHistoryOptions([snap("2026-12-01", [], "unavailable", 0), snap("2026-11-29", [], "complete", 48)], "2026-12-02");
    expect(opts.map(dailyOptionLabel)).toEqual([
      "2026-12-02 · no check recorded",
      "2026-12-01 · unsuccessful run",
      "2026-11-30 · no check recorded",
      "2026-11-29 · complete · 48 screened · 0 qualifying",
    ]);
  });
  it("words an unsuccessful run, a completed zero screen and a missing check differently", () => {
    const zero = completedZeroMessage(snap("2026-11-30", [], "complete", 46));
    expect(zero).toBe("Screen completed: no companies met the 30.00% base modeled discount. 46 companies were screened.");
    expect(UNSUCCESSFUL_RUN_MESSAGE).toBe("Unsuccessful run: no screen was completed for this date. Results are unavailable.");
    expect(NO_CHECK_MESSAGE).toBe("No check was recorded for this date; the research run did not complete or was not saved.");
  });
});
