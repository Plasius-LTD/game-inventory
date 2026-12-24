# ADR 0002: Register only the verified pipeline archive

Status: Accepted; enrollment and release pending, 2026-12-24.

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

Intended trusted publisher: GitHub `Plasius-LTD/game-inventory`, workflow
`cd.yml`, environment `production`, normal publication. Owner authentication
must complete before claiming enrollment. No stored publishing token, weaker
workflow or local credential release fallback may be introduced.

Release an unused version only through normal main/production OIDC CD. Verify
actual registry bytes, signed provenance, independent consumers and host behavior
before adoption. Then reject the obsolete stage through owner authentication
and verify its removal; retain the reservation. Do not unpublish usable releases
or assume the provider marker was removed. Task remains In Progress until its
release and actual host-consumption gates pass.

Tracking: [Task1](https://github.com/Plasius-LTD/game-inventory/issues/1).
Provider references: [staging](https://docs.npmjs.com/staged-publishing/) and
[trusted publishers](https://docs.npmjs.com/cli/commands/npm-trust/).
