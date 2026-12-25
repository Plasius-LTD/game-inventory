# ADR0003: Assess atomic exchanges at their final state

Status: Accepted for implementation,2026-12-25. Task6 under siteStory2661 /
Feature2637; inherited host family flag remains disabled.

Sequential single transfers cannot implement a valid swap between full packs:
either intermediate recipient can overflow even though both final packs fit.
Extend this owning engine with additive `exchangeStock`, preserving single
`transferStock` through a shared executor. Commerce must consume the released
primitive rather than duplicate space/stock movement or temporarily bypass caps.

Accept1–256 moves with kind, positive bounded quantity and from (source or
destination), plus existing expected revisions. Aggregate gross outgoing amounts
by type and require them from initial stock; incoming stock cannot fund an
otherwise impossible delivery. Then assess final net quantity and both owners'
capacity, preserving grandfathered non-increase. Return both detached immutable
snapshots with exactly one revision increment each, or neither. Existing typed
failures/input errors/limits remain stable. No wallet/pricing/host policy or new
runtime dependency is introduced.

Tests-first cover valid full-pack swaps, order independence/repeated lines,
gross availability, net bounds, both final capacities/overfull packs, complete
rollback, malformed/bounded requests, immutable results and single-transfer
compatibility with captured released0.0.1 behavior. Retain all SDK/consumer/world
gates,80%+ changed-source LCOV, approved source/main CI and main/production OIDC
CD, exact registry/provenance and installed consumers before adoption. The host
still owns authorization and durable atomic compare-and-commit.
