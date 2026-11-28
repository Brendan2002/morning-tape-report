import type { Scenario, ScenarioName } from "./research-valuation";

export const RESEARCH_AS_OF = "November 27, 2026 · 1:00pm ET holiday close";
export const RESEARCH_CHECKED = "November 28, 2026";
export const FINANCIAL_PERIOD = "Trailing 12 months through September 2026";
export const RESEARCH_DISCLAIMER = "Hypothetical analyst scenarios, not forecasts. Estimates depend on inputs and may be wrong. Information only; no individualized investment advice.";

export interface ResearchCompany {
  ticker: string;
  company: string;
  sector: string;
  country: string;
  price: number;
  shares: number;
  fcf: number;
  leverage: number;
  statisticsUrl: string;
  releaseUrl: string;
  releaseDate: string;
  drivers: string;
  risks: string;
  normalization: string;
  scenarios: Record<ScenarioName, Scenario>;
}

/** Verified, dated worked example. Not a live feed or an exhaustive company screen. */
export const RESEARCH_COMPANIES: readonly ResearchCompany[] = [
  {
    ticker: "CMCSA", company: "Comcast", sector: "Communication services", country: "United States",
    price: 26.08, shares: 3.551, fcf: 19.66, leverage: 2.51,
    statisticsUrl: "https://stockanalysis.com/stocks/cmcsa/statistics/",
    releaseUrl: "https://www.cmcsa.com/node/46256", releaseDate: "October 22, 2026",
    drivers: "Broadband and wireless relationships, business connectivity, media and theme parks.",
    risks: "Broadband competition, capital expenditure and separation risk.",
    normalization: "Company-reported FCF includes a capitalized software adjustment. Model FCFE is normalized below trailing FCF; it is not a reproduction of reported FCF. Fixed model shares: 3.551B (source display rounds to 3.55B).",
    scenarios: {
      bear: { cashFlows: [12, 11.5, 11, 10.5, 10.5], rate: .12, growth: -.005 },
      base: { cashFlows: [14.5, 14.3, 14.3, 14.4, 14.5], rate: .105, growth: .005 },
      bull: { cashFlows: [16, 16.5, 17, 17.5, 18], rate: .095, growth: .015 },
    },
  },
  {
    ticker: "TAP", company: "Molson Coors", sector: "Consumer staples", country: "United States",
    price: 40.40, shares: .18535, fcf: 1.17, leverage: 2.73,
    statisticsUrl: "https://stockanalysis.com/stocks/tap/statistics/",
    releaseUrl: "https://ir.molsoncoors.com/news/news-details/2026/Molson-Coors-Beverage-Company-Reports-2026-Third-Quarter-Results/default.aspx", releaseDate: "November 5, 2026",
    drivers: "Beer brand demand, pricing, product mix and operating costs.",
    risks: "Beer demand and cost pressures; company reduced 2026 FCF guidance to $1B ±10%.",
    normalization: "Illustrative normalized FCFE reflects weaker demand and cash generation; company guidance is distinct from the third-party trailing FCF metric.",
    scenarios: {
      bear: { cashFlows: [.8, .76, .72, .70, .69], rate: .12, growth: -.01 },
      base: { cashFlows: [.96, .96, .97, .98, .99], rate: .105, growth: .005 },
      bull: { cashFlows: [1.07, 1.11, 1.14, 1.17, 1.2], rate: .095, growth: .015 },
    },
  },
  {
    ticker: "GIL", company: "Gildan", sector: "Apparel / consumer cyclical", country: "Canada · US-listed shares in USD",
    price: 36.28, shares: .1852, fcf: .93426, leverage: 3.80,
    statisticsUrl: "https://stockanalysis.com/stocks/gil/statistics/",
    releaseUrl: "https://gildancorp.com/en/media/news/q3-2026-earnings-results/", releaseDate: "November 5, 2026",
    drivers: "Apparel volumes, manufacturing efficiency and HanesBrands integration synergies.",
    risks: "HanesBrands integration, debt and subdued demand; 2026 company FCF guidance is $700–750M.",
    normalization: "Normalized FCFE assumes an integration path; bear/base/bull cash flows are illustrative and separate from company guidance and trailing FCF.",
    scenarios: {
      bear: { cashFlows: [.52, .49, .49, .50, .51], rate: .13, growth: .005 },
      base: { cashFlows: [.68, .72, .78, .82, .85], rate: .11, growth: .02 },
      bull: { cashFlows: [.78, .86, .95, 1, 1.05], rate: .10, growth: .025 },
    },
  },
  {
    ticker: "PYPL", company: "PayPal", sector: "Payments", country: "United States",
    price: 59.14, shares: .831, fcf: 6.30, leverage: 2.13,
    statisticsUrl: "https://stockanalysis.com/stocks/pypl/statistics/",
    releaseUrl: "https://www.sec.gov/Archives/edgar/data/1633917/000163391726000086/pypl3q-26earningsrelease.htm", releaseDate: "October 27, 2026",
    drivers: "Payment volume, branded checkout, transaction margins and cost discipline.",
    risks: "Competition, reduced growth and the economic cost of stock compensation.",
    normalization: "Illustrative FCFE is below trailing FCF to account for stock compensation and normalization. Shares remain fixed at the rounded model assumption of 0.831B; the source reports 830.66M, not 831M exactly.",
    scenarios: {
      bear: { cashFlows: [4.4, 4.3, 4.2, 4.1, 4.1], rate: .12, growth: 0 },
      base: { cashFlows: [5.15, 5.26, 5.42, 5.58, 5.75], rate: .105, growth: .02 },
      bull: { cashFlows: [5.6, 5.94, 6.3, 6.68, 7.08], rate: .095, growth: .025 },
    },
  },
  {
    ticker: "UHS", company: "Universal Health Services", sector: "Healthcare", country: "United States",
    price: 192.96, shares: .05765, fcf: 1.12, leverage: 2.20,
    statisticsUrl: "https://stockanalysis.com/stocks/uhs/statistics/",
    releaseUrl: "https://www.sec.gov/Archives/edgar/data/352915/000119312526434414/uhs-ex99_1.htm", releaseDate: "October 27, 2026",
    drivers: "Acute and behavioral healthcare demand, reimbursement and facility operations.",
    risks: "Medicaid reimbursement, litigation and acquisition cash needs.",
    normalization: "Illustrative FCFE reflects operating cash generation and cash needs; reported trailing FCF is historical, not a forecast of these modeled amounts.",
    scenarios: {
      bear: { cashFlows: [.75, .72, .72, .74, .76], rate: .12, growth: .01 },
      base: { cashFlows: [1.01, 1.05, 1.09, 1.13, 1.17], rate: .105, growth: .02 },
      bull: { cashFlows: [1.15, 1.22, 1.30, 1.38, 1.46], rate: .095, growth: .025 },
    },
  },
];