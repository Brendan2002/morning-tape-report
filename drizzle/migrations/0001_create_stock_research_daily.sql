CREATE TABLE public.stock_research_daily (
  check_date date PRIMARY KEY,
  checked_at timestamptz NOT NULL,
  market_as_of timestamptz,
  status text NOT NULL CHECK (status IN ('complete','unavailable')),
  screened_count integer NOT NULL CHECK (screened_count >= 0),
  coverage_note text NOT NULL,
  companies jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(companies) = 'array' AND jsonb_array_length(companies) <= 20)
);
GRANT SELECT ON public.stock_research_daily TO anon, authenticated;
GRANT ALL ON public.stock_research_daily TO service_role;
ALTER TABLE public.stock_research_daily ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read daily stock research" ON public.stock_research_daily FOR SELECT TO anon, authenticated USING (true);
COMMENT ON TABLE public.stock_research_daily IS 'Daily public educational stock screen; written only by the authorized service-role research automation. companies: array (max 20) of ResearchCompany records, USD billions, shares billions, rates decimals.';