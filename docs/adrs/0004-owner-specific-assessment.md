# ADR0004: Assess affected owners without changing legacy results

Status: Accepted; release qualification pending. Task10 under siteStory2661 /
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
