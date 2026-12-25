# ADR0003: Assess atomic exchanges at their final state

Status: Accepted; release verified,2026-12-25. Task6 under siteStory2661 /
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

## Verified outcome

Source PR7/97a5996be4c370d619c50c3c8a315308cf9a7914 passed CI51769314316,
merged6d9b974fd6ae4df8d73cb31559892a75745eac8c and passed mainCI51769775132.
24 new cases failed first; final139 Vitest/121 tooling/8 independent installed
consumer cases pass. Combined LCOV90.93% lines/98.51% functions/91.23% branches
covers all8 runtime files. Types/lint/privacy/pack and full audits0 pass.

Prepare51770078539 created PR8/sourcefad8556d678e7975ac128f56303812e50f77b935 /
0.1.0. Exact-main CI51770130848 and normal production CD51770345390 succeeded;
tagv0.1.0 points at that exact commit and its GitHub release is finalized.
Registry bytes equal sealed archive17842351815, SHA256
`fd84680bc370c570a5ce1ee99237aee0d566c72cc28906bd031ff10574533820`.
SBOM17841489023 has no runtime dependencies. Fresh anonymous archive and direct
registry installations each pass8 real ESM/CJS consumer cases, strict types,
full audits0 and registry signature/provenance verification bound to owning
repo/main/cd.yml/source. Existing trusted publisher retained; no new registration,
stage, stored token or local usable publication.

Each installed archive/registry module matches4,500 captured released0.0.1
single-transfer results and12,507 measurement/4,805 admission host vectors.
No host balance or dialogue/timing rule changes are implied. Public commerce
settlement and hosted gameplay remain separate work under the existing Story.
