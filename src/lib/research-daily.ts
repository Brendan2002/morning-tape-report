import type { ResearchCompany } from "./research-data";
import { calculateDcf, type Scenario, type ScenarioName } from "./research-valuation";

/** Daily records carry their own price date and financial period. */
export interface DailyResearchCompany extends ResearchCompany { financialPeriod: string; priceAsOf: string }
export const DAILY_QUALIFYING_MARGIN = 0.3;
export const DAILY_MAX_COMPANIES = 20;

export interface DailySnapshotRow {
  check_date: string; checked_at: string; market_as_of: string | null;
  status: string; screened_count: number; coverage_note: string; companies: unknown;
}
export interface DailySnapshot {
  checkDate: string; checkedAt: string; marketAsOf: string | null;
  status: "complete" | "unavailable"; screenedCount: number; coverageNote: string;
  companies: DailyResearchCompany[]; rejected: number;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown, max = 600) => typeof v === "string" && v.trim() !== "" && v.length <= max ? v.trim() : null;
const pos = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null;

export function safeHttpsUrl(v: unknown): string | null {
  const s = text(v, 500);
  if (!s) return null;
  try { const u = new URL(s); return u.protocol === "https:" && !u.username && !u.password ? u.href : null; } catch { return null; }
}

function parseScenario(v: unknown): Scenario | null {
  if (!isObj(v) || !Array.isArray(v["cashFlows"]) || v["cashFlows"].length !== 5) return null;
  const flows = v["cashFlows"].map(pos);
  const rate = v["rate"], growth = v["growth"];
  if (flows.some((f) => f === null) || typeof rate !== "number" || typeof growth !== "number") return null;
  return { cashFlows: flows as unknown as Scenario["cashFlows"], rate, growth };
}

/** Validates one researcher-written record; null when anything is missing, unsafe or not computable. */
export function parseDailyCompany(v: unknown): DailyResearchCompany | null {
  if (!isObj(v)) return null;
  const ticker = text(v["ticker"], 12);
  if (!ticker || !/^[A-Z][A-Z0-9.\-]{0,11}$/.test(ticker)) return null;
  const fields = ["company", "sector", "country", "releaseDate", "financialPeriod", "priceAsOf", "drivers", "risks", "normalization"] as const;
  const t: Record<string, string> = {};
  for (const f of fields) { const s = text(v[f]); if (!s) return null; t[f] = s; }
  const price = pos(v["price"]), shares = pos(v["shares"]), fcf = v["fcf"], leverage = v["leverage"];
  if (!price || !shares || typeof fcf !== "number" || !Number.isFinite(fcf) || typeof leverage !== "number" || !Number.isFinite(leverage)) return null;
  const statisticsUrl = safeHttpsUrl(v["statisticsUrl"]), releaseUrl = safeHttpsUrl(v["releaseUrl"]);
  if (!statisticsUrl || !releaseUrl || !isObj(v["scenarios"])) return null;
  const scenarios = {} as Record<ScenarioName, Scenario>;
  for (const n of ["bear", "base", "bull"] as const) {
    const s = parseScenario(v["scenarios"][n]);
    if (!s) return null;
    try { calculateDcf(s, shares); } catch { return null; }
    scenarios[n] = s;
  }
  return { ticker, company: t["company"]!, sector: t["sector"]!, country: t["country"]!, price, shares, fcf, leverage,
    statisticsUrl, releaseUrl, releaseDate: t["releaseDate"]!, financialPeriod: t["financialPeriod"]!, priceAsOf: t["priceAsOf"]!,
    drivers: t["drivers"]!, risks: t["risks"]!, normalization: t["normalization"]!, scenarios };
}

/** Base modeled discount computed with the tested DCF; never read from stored numbers. */
export function baseDiscount(c: ResearchCompany) {
  const base = calculateDcf(c.scenarios.base, c.shares).perShare;
  return (base - c.price) / base;
}

export function parseDailySnapshot(row: DailySnapshotRow): DailySnapshot | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(row.check_date) || (row.status !== "complete" && row.status !== "unavailable")) return null;
  const raw = Array.isArray(row.companies) ? row.companies.slice(0, DAILY_MAX_COMPANIES) : [];
  const valid = raw.map(parseDailyCompany).filter((c): c is DailyResearchCompany => c !== null);
  const companies = row.status === "complete" ? valid.filter((c) => baseDiscount(c) >= DAILY_QUALIFYING_MARGIN) : [];
  return { checkDate: row.check_date, checkedAt: row.checked_at, marketAsOf: row.market_as_of, status: row.status,
    screenedCount: Math.max(0, Math.trunc(row.screened_count)), coverageNote: row.coverage_note.slice(0, 1000),
    companies, rejected: row.status === "complete" ? raw.length - valid.length : 0 };
}

export const UNSUCCESSFUL_RUN_MESSAGE = "Unsuccessful run: no screen was completed for this date. Results are unavailable.";
export const NO_CHECK_MESSAGE = "No check was recorded for this date; the research run did not complete or was not saved.";

/** Dropdown label for a recorded check. */
export function dailyStatusLabel(s: DailySnapshot) {
  return s.status === "complete" ? `complete · ${s.screenedCount} screened · ${s.companies.length} qualifying` : "unsuccessful run";
}
export function dailyOptionLabel(o: DailyHistoryOption) {
  return `${o.date} · ${o.snapshot ? dailyStatusLabel(o.snapshot) : "no check recorded"}`;
}
export function completedZeroMessage(s: DailySnapshot) {
  return `Screen completed: no companies met the ${(DAILY_QUALIFYING_MARGIN * 100).toFixed(2)}% base modeled discount. ${s.screenedCount} companies were screened.`;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;
/** ET calendar dates (YYYY-MM-DD) from the oldest loaded check through etToday that have no recorded check. */
export function missingCheckDates(checkDates: string[], etToday: string): string[] {
  const have = new Set(checkDates.filter((d) => DATE_RE.test(d)));
  if (have.size === 0 || !DATE_RE.test(etToday)) return [];
  const oldest = [...have].sort()[0]!;
  const end = Date.parse(`${etToday}T00:00:00Z`);
  const out: string[] = [];
  for (let t = Date.parse(`${oldest}T00:00:00Z`); t <= end; t += DAY_MS) {
    const d = new Date(t).toISOString().slice(0, 10);
    if (!have.has(d)) out.push(d);
  }
  return out;
}

export interface DailyHistoryOption { date: string; snapshot: DailySnapshot | null }
/** Recorded checks plus dates with no check, newest first. */
export function dailyHistoryOptions(snapshots: DailySnapshot[], etToday: string): DailyHistoryOption[] {
  const rows: DailyHistoryOption[] = snapshots.map((s) => ({ date: s.checkDate, snapshot: s }));
  const gaps: DailyHistoryOption[] = missingCheckDates(snapshots.map((s) => s.checkDate), etToday).map((date) => ({ date, snapshot: null }));
  return [...rows, ...gaps].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}
