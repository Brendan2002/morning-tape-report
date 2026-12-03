import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fmt } from "@/components/tape";
import { RESEARCH_DISCLAIMER } from "@/lib/research-data";
import { DAILY_QUALIFYING_MARGIN, NO_CHECK_MESSAGE, UNSUCCESSFUL_RUN_MESSAGE, completedZeroMessage, dailyHistoryOptions, dailyOptionLabel, type DailySnapshot } from "@/lib/research-daily";
import { calculateDcf, discountLabel, valuationDiscount } from "@/lib/research-valuation";
import { percent, usd } from "./research-calculation";
import { ResearchDetail } from "./research-detail";

const et = (iso: string | null) => {
  if (!iso) return "Unavailable";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "Unavailable" : `${d.toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "medium", timeStyle: "short" })} ET`;
};

function SnapshotView({ snap, margin, label }: { snap: DailySnapshot; margin: number | null; label: string }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="space-y-3">
      <dl className="group">
        <div className="row"><dt className="text-muted-foreground">{label}</dt><dd className="text-right font-medium">{snap.checkDate}</dd></div>
        <div className="row"><dt className="text-muted-foreground">Checked at</dt><dd className="text-right">{et(snap.checkedAt)}</dd></div>
        <div className="row"><dt className="text-muted-foreground">Observed market prices as of</dt><dd className="text-right">{et(snap.marketAsOf)}</dd></div>
        <div className="row"><dt className="text-muted-foreground">Companies screened</dt><dd className="text-right">{snap.status === "complete" ? snap.screenedCount : "Unavailable"}</dd></div>
      </dl>
      <p className="text-sm text-muted-foreground">Coverage: {snap.coverageNote}</p>
      {snap.status === "unavailable" ? (
        <p className="text-sm font-bold" role="status">{UNSUCCESSFUL_RUN_MESSAGE}</p>
      ) : snap.companies.length === 0 ? (
        <p className="text-sm font-medium" role="status">{completedZeroMessage(snap)}</p>
      ) : (
        <ul className="group" aria-label={`Companies meeting the ${percent(DAILY_QUALIFYING_MARGIN)} base modeled discount on ${snap.checkDate}`}>
          {snap.companies.map((c) => {
            const base = calculateDcf(c.scenarios.base, c.shares).perShare;
            const d = margin === null ? null : valuationDiscount(base, c.price, margin);
            const isOpen = open === c.ticker;
            return (
              <li key={c.ticker} className="border-b border-separator last:border-b-0">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
                  <div className="min-w-0 space-y-1">
                    <p className="font-semibold">{c.company} <span className="text-link">{c.ticker}</span></p>
                    <p className="text-xs text-muted-foreground">{c.sector} · {c.country}</p>
                    <p className="text-sm">Observed {usd(c.price)} <span className="text-xs text-muted-foreground">({c.priceAsOf})</span> · Base modeled {usd(base)} · Discount {percent((base - c.price) / base)}</p>
                    <p className="text-xs text-muted-foreground">{d ? `${discountLabel(d.meets)} · threshold ${usd(d.threshold)}` : "Enter a valid selected margin"} · TTM FCF ${fmt(c.fcf, 2)}B · Debt/EBITDA {fmt(c.leverage)}× ({c.financialPeriod})</p>
                  </div>
                  <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0 text-link active:opacity-60" aria-expanded={isOpen} aria-label={`${isOpen ? "Collapse" : "Expand"} ${c.company} daily research details`} onClick={() => setOpen(isOpen ? null : c.ticker)}><ChevronDown className={isOpen ? "rotate-180" : ""} aria-hidden /></Button>
                </div>
                {isOpen && <ResearchDetail company={c} margin={margin} checkDate={snap.checkDate} />}
              </li>
            );
          })}
        </ul>
      )}
      {snap.rejected > 0 && <p className="text-xs text-muted-foreground">{snap.rejected} record(s) omitted because they failed data validation.</p>}
    </div>
  );
}

export function DailyResearch({ etToday, error, snapshots }: { etToday: string; error: string | null; snapshots: DailySnapshot[] }) {
  const [marginInput, setMarginInput] = useState("30");
  const [historyDate, setHistoryDate] = useState("");
  const parsed = marginInput.trim() === "" ? NaN : Number(marginInput) / 100;
  const margin = Number.isFinite(parsed) && parsed >= 0 && parsed < 1 ? parsed : null;
  const latest = snapshots[0];
  const lastComplete = snapshots.find((s) => s.status === "complete");
  const history = dailyHistoryOptions(snapshots, etToday).filter((o) => o.snapshot !== latest);
  const picked = history.find((o) => o.date === historyDate);
  return (
    <section className="space-y-4" aria-labelledby="daily-title">
      <h2 id="daily-title" className="group-header">Daily screen</h2>
      <p className="text-sm text-muted-foreground">Automated daily check of public companies. Only companies whose observed price is at least {Math.round(DAILY_QUALIFYING_MARGIN * 100)}% below the base modeled value are listed (margin of safety = (base modeled value − observed price) / base modeled value); all values are recomputed here from each record's stated assumptions. {RESEARCH_DISCLAIMER}</p>
      {error ? <p role="alert" className="text-sm font-medium">Daily screen unavailable — the data could not be loaded.</p>
        : !latest ? <p className="text-sm font-medium" role="status">Unavailable — no daily check has been recorded yet.</p>
        : <>
          {latest.checkDate !== etToday && <p className="text-sm font-medium" role="status">No check recorded for today ({etToday}, ET). The most recent dated check is shown and is not current.</p>}
          <label className="block max-w-xs space-y-1 text-sm">Selected valuation discount for thresholds (%)<Input className="field shadow-none" type="number" min="0" max="99" step="1" value={marginInput} onChange={(e) => setMarginInput(e.target.value)} aria-invalid={margin === null} /></label>
          <SnapshotView snap={latest} margin={margin} label={latest.checkDate === etToday ? "Today's check date (ET)" : "Most recent check date (ET)"} />
          {latest.status === "unavailable" && lastComplete && (
            <div className="space-y-2 border-t border-separator pt-4"><h3 className="font-semibold">Last successful check — {lastComplete.checkDate} (not current)</h3><SnapshotView snap={lastComplete} margin={margin} label="Check date (ET)" /></div>
          )}
          {history.length > 0 && (
            <div className="space-y-3 border-t border-separator pt-4">
              <label className="block max-w-xs space-y-1 text-sm">Earlier daily checks<select aria-label="Earlier daily checks" className="field" value={historyDate} onChange={(e) => setHistoryDate(e.target.value)}><option value="">Select a date</option>{history.map((o) => <option key={o.date} value={o.date}>{dailyOptionLabel(o)}</option>)}</select></label>
              {picked && (picked.snapshot ? <SnapshotView key={picked.date} snap={picked.snapshot} margin={margin} label="Historical check date (ET)" /> : <p className="text-sm font-medium" role="status">{picked.date}: {NO_CHECK_MESSAGE}</p>)}
            </div>
          )}
        </>}
    </section>
  );
}
