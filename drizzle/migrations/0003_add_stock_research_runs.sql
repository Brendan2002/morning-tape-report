CREATE TABLE public.stock_research_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  check_date date NOT NULL,
  attempt integer NOT NULL DEFAULT 1 CHECK (attempt >= 1),
  runner text NOT NULL DEFAULT 'unknown',
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  outcome text NOT NULL CHECK (outcome IN ('started','complete','complete_zero_qualifying','failed')),
  screened_count integer CHECK (screened_count IS NULL OR screened_count >= 0),
  qualifying_count integer CHECK (qualifying_count IS NULL OR qualifying_count >= 0),
  row_written boolean NOT NULL DEFAULT false,
  error text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX stock_research_runs_date_idx ON public.stock_research_runs (check_date, started_at DESC);
REVOKE ALL ON public.stock_research_runs FROM anon, authenticated;
GRANT ALL ON public.stock_research_runs TO service_role;
ALTER TABLE public.stock_research_runs ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.stock_research_runs IS 'Private run/failure log for the daily stock research automation. Written and read only by the service role; no policies on purpose, so anon and authenticated have no access.';
ALTER TABLE public.stock_research_daily ADD CONSTRAINT stock_research_daily_complete_min_universe CHECK (status <> 'complete' OR screened_count >= 20);