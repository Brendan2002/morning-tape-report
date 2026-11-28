DROP POLICY "public read daily stock research" ON public.stock_research_daily;
CREATE POLICY "public read published daily stock research" ON public.stock_research_daily FOR SELECT TO anon, authenticated
USING (check_date <= (now() AT TIME ZONE 'America/New_York')::date AND checked_at <= now() AND (market_as_of IS NULL OR market_as_of <= now()));