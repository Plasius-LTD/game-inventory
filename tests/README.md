# Test strategy

Write Vitest requirement tests before implementing runtime. Cover empty/limit/
repeated/large/nonstackable types; all malformed bounds; getters/prototypes;
safe arithmetic; immutable results; overfull admission; source/capacity/revision
transfer failures and atomic success. Include direct ESM/CJS/TypeScript and a
separate installed-archive consumer. Audit the whole independent fixture.

Keep generic release/privacy/version/pack tests and combined LCOV for every
runtime source with 80%+ thresholds. Run lint/type/build/pack/full audit. Verify
source/main CI and approved CD before adopting a registry version. Local
passing tests do not establish hosted access, persistence authority or rollout.

Task6 adds first-failing exchange cases for full-pack swaps, line order/repeats,
initial gross availability, both capacities/net quantity limits, rollback,
bounds/revisions and immutable outputs. Preserve all original single-transfer
cases and compare captured actual released0.0.1 results outside the production
manifest before adoption. Installed consumers exercise the atomic full-pack swap.
