# ADR0004: Assess affected owners without changing legacy results

Status: Accepted; release verified, 2026-12-25. Task10 under siteStory2661 /
Feature2637, inherited family admission flag disabled.

Commerce needs to distinguish whose pack blocks a proposed exchange. Stock and
capacity arithmetic already belongs here. Reconstructing it in a caller,
relaxing capacities to obtain a preview, or partially transferring goods would
duplicate or bypass the shared engine.

Expose additive `assessExchangeStock` through the existing bounded executor.
Its immutable success shape is identical to `exchangeStock`. Failures additionally
identify `party`: source, destination or both. Within the first failing category
assess both owners; preserve same-owner, stale-revision, revision-exhausted,
insufficient-stock, quantity-limit and capacity priority. No input-derived IDs or
partial snapshots enter failures. Existing APIs project diagnostics to their
original exact result shapes and preserve structural errors and behavior.

Keep gross outgoing availability, final-only capacity, grandfathered non-increase
and one revision increment per owner on success. No currency, prices, world
policy, persistence or dependency changes. Caller authorization and durable
atomic compare-and-commit remain separate responsibilities.

Define tests before source, capture actual released0.1.0 exchange results once,
and retain earlier single-transfer/world vectors. Require immutable outcomes,
source/destination/both cases, priority and rollback, malformed-input rejection,
independent installed ESM/CJS/types consumers, changed-source coverage80%+,
full audits and approved source/main CI/main-production CD/registry provenance.
No new registration, local usable publication, token or relaxed gate.

## Verified outcome

Source PR11/head `bec6b9970afaa24a8593fba545a0c6a5fbda0cff` passed CI51829188395,
merged `171a288bdca9a8dbea15185fb8fe4cb8a413d0f4` and passed main CI51829334980.
29 requirement tests failed first; 30 new cases, 169 Vitest, 121 tooling and ten
independent installed consumers pass. Combined LCOV across all eight runtime
files is 91.03% lines / 98.59% functions / 91.59% branches; changed index.ts has
100% lines/functions. Types/lint/build/privacy/pack and full audits0 pass. The
isolated worktree was moved to the required package basename, keeping the
package-layout check unchanged.

Normal prepare51829569495/PR12 generated 0.2.0 at
`ca4f4f3352aab418dc11a6f74e05380270f9366b`; exact-main CI51829628087 and
approved main/production [CD51829814041](https://github.com/Plasius-LTD/game-inventory/actions/runs/51829814041)
succeeded. Final tag/release v0.2.0 points at that source, published
2026-12-25T18:35:36Z. Archive17865188565 has SHA256
`3ab010fbf2eaa6a6468fec7dae10282122a35d81d072f906b2d505778abe0508`;
SBOM17865691936 has no runtime dependencies. Registry bytes match the sealed
artifact; signatures and signed provenance bind owning repo/main/cd.yml/source.

Anonymous archive and direct-registry installations each pass ten runtime
consumer cases, strict ESM/CJS types, full audit0 and original host conformance.
Each module matches 12,962 released0.1.0 exchange results, 4,500 released0.0.1
single-transfer results, and 12,507 measurement/4,805 admission vectors; 9,262
exchange failures exercise the additive owner diagnostics. Registry audit
verifies three signatures and two attestations. Existing trust was retained;
no new stage, local usable publication or token fallback.

This is the shared prerequisite. Commerce consumption and hosted admission
remain separate work; no world pricing or provider configuration changed.
