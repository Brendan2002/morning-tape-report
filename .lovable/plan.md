# Stock Research

Build a public, educational `/research` page using the supplied November 27, 2026 archival snapshot. No schema, provider, authentication, or live-quote changes.

- Add a typed five-company research dataset with dated price, financial, company-release and trailing-metric sources, business drivers, risks, and bear/base/bull FCFE assumptions.
- Add a pure valuation module for five-year FCFE DCF, terminal value, per-share values, margin of safety, thresholds, sensitivity, and validation (`r > g`, positive shares/cash flows). Keep reported history separate from hypothetical projections.
- Build the responsive research interface: searchable/sortable table, 30% adjustable threshold with the required neutral labels, expandable company details, explicit calculation schedules, sources, and disclaimers.
- Add a custom scenario calculator with editable shares, price, five cash flows, discount rate, terminal growth, threshold, reset, and rate/growth sensitivity. Unsupported arbitrary tickers use manual inputs only.
- Add Research to desktop navigation and mobile Tools, with route-specific metadata and sitemap inclusion.
- Add focused arithmetic, validation, threshold and sorting tests; run tests/typecheck and browser checks for navigation, interaction, dark mode, and 320/375px overflow.

## Technical notes

DCF equity value is the discounted five annual FCFE amounts plus discounted terminal value, divided by fixed shares. FCFE is after interest, so debt is not subtracted again. All supplied monetary amounts are USD billions and shares are billions; derived values are computed, never stored.
