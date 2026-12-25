# ADR 0002: Register only the verified pipeline archive

Status: Accepted; enrollment, release and cleanup verified, 2026-12-25.

The owner authorized continuation of the concrete first-registration plan after
reviewing the exact archive and separate registration question. This admits only
owner-session staging of this verified package, followed by its exact trusted
publisher. It does not authorize a local usable release, stored publishing token,
fabricated placeholder, stage approval or another package's registration.

Read-only [pack51679500101](https://github.com/Plasius-LTD/game-inventory/actions/runs/51679500101),
attempt1, source `16ae2cf8a5e020910880162262c57e903e3d58cc`, produced archive
17806034100, SHA256
`07c17c50d1ae78df4c5039eb13be2bdc35b3ae4b5d1443f89fc5e8e3bcedba7f`.
Source/main CI, complete archive/SBOM inventory, exact installed independent
consumers, strict ESM/CJS types, audits and private-host behavior vectors passed.
No world content or host credentials occur in this public archive.

That archive was staged with scripts disabled and public access as
`ae59f3d1-7a9e-4dc0-b357-2d192dda1851`. Download and verify its exact bytes.
Reserve version `0.0.0` in the existing release-preparation contract; never
approve or consume the staged version. npm's provider-created registration
marker is distinct from a usable runtime release.

Owner authentication completed enrollment of GitHub `Plasius-LTD/game-inventory`,
workflow `cd.yml`, environment `production`, trust ID
`87fe62ad-3304-4ba7-9827-efbead9c2c2d`. The CLI requested `--allow-publish`;
the provider reported `createPackage` and `createStagedPackage` permissions for
that exact binding. No additional repository, workflow, environment or automated
staging/approval path was added. No stored publishing token, weaker workflow or
local credential release fallback may be introduced.

Release an unused version only through normal main/production OIDC CD. Verify
actual registry bytes, signed provenance, independent consumers and host behavior
before adoption. Then reject the obsolete stage through owner authentication
and verify its removal; retain the reservation. Do not unpublish usable releases
or assume the provider marker was removed. Task remains In Progress until its
release and actual host-consumption gates pass.

Tracking: [Task1](https://github.com/Plasius-LTD/game-inventory/issues/1).
Provider references: [staging](https://docs.npmjs.com/staged-publishing/) and
[trusted publishers](https://docs.npmjs.com/cli/commands/npm-trust/).

## Verified outcome

Approved prepare run51763833379 created release PR4, version0.0.1/source
`838a78a4c7ac46b17c187b5fba77b2b573a0a0da`. Exact-main CI51763896609 and
normal production [publish CD51764084531](https://github.com/Plasius-LTD/game-inventory/actions/runs/51764084531)
passed; GitHub release v0.0.1 is finalized. The registry archive matches sealed
pipeline artifact17839807778 exactly, SHA256
`fef385c4c072e5477e509be4f665fa344fa7199daf243b16003933666128460d`.
The verified SBOM17840625244 has no runtime dependencies.

Fresh anonymous archive and direct registry installations each pass6 independent
consumer cases, strict ESM/CJS types and full zero-vulnerability audits. Registry
signature/attestation verification passes. The signed provenance subject matches
the exact archive SHA512 and owning repository/main/cd.yml/source above.
Actual host conformance passes12,507 measurement and4,805 admission vectors per
ESM/CJS for both exact archive and registry installations.

Owner authentication rejected obsolete stage
`ae59f3d1-7a9e-4dc0-b357-2d192dda1851`; the subsequent package stage list is empty.
Keep its version reservation and distinguish npm's registration marker from the
usable0.0.1 runtime. No staged version was approved or consumed, no usable release
was unpublished, and no local publication/token fallback was introduced. Host
adoption and its regression/rendered checks are recorded in the owning Task.
