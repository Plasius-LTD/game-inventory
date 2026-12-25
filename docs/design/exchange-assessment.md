# Owner-specific atomic assessment

Task10 / Story Plasius-LTD/plasius-ltd-site#2661 / Feature#2637. Inherit the
disabled `hearthward.family-playtest.enabled`; library imports grant no access.

`StockParty` is source, destination or both. `ExchangeAssessment` is either the
existing immutable successful stock pair or a controlled failure with reason
and party. `assessExchangeStock` validates exactly like `exchangeStock` and uses
one executor shared with single and multi-line legacy operations.

Assess both owners within the first failing category: shared owner, stale
revisions, exhausted revisions, gross outgoing stock, final quantities, then
final capacity. Gross stock is assessed before incoming stock. All changed
bounded types are inspected for quantity-limit owners, independent of move order.
Capacity uses the existing fitting-or-non-increasing admission rule. No partial
snapshots are exposed and no inputs are mutated. Legacy functions remove the
additional diagnostic field, preserving exact result contracts.

Tests first cover every applicable source/destination/both combination, cross-row
quantity limits, precedence, immutable outcomes, valid full-pack swaps, overfull
non-increase, rollback, malformed records and accessors. Compare installed
ESM/CJS legacy operations against12,962 captured released0.1.0 exchange vectors,
plus existing released0.0.1 single-transfer and original host measurements.
Neutral warehouse/workshop and assembly consumers exercise the actual package
archive/runtime and strict ESM/CJS declarations.

Require all changed runtime source in combined LCOV80%+, full existing SDK and
tooling tests, types/lint/build/privacy/packed checks/audits. Only approved owning
main/cd.yml/production OIDC publication is usable. Verify exact registry bytes,
signatures and source/workflow provenance and actual installed consumers. Existing
trust is retained; no staging or token exception. Commerce integration remains
separate; no world, provider, native or hosted rollout changes are included.
