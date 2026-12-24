# ADR0001: Headless sized-stock runtime

Accepted,2026-12-24. Task 1 under site Story #2661/Feature #2637. Host rollout
hearthward.family-playtest.enabled remains disabled and is not library code.

No published sized-stock engine exists. Existing crafting/work-order and Token
ledger packages own other domains. Create a coherent public inventory package
for actual stock-space measurement, admission and atomic pure transitions.
Keep catalogue, balance, prose, instance identity and storage authorization with
hosts. Use Schema commit `5e538ff9c6779797f49d8e7c2d6211707ab93399` as the creation baseline.

Evaluate Schema entity contracts rather than inventing a validation framework.
This engine's guards enforce its quantity/space/revision invariants; it does not
provide another parser, entity registry or serializer. Host persistence can use
established Schema/entity APIs. No I/O, account authority or currency coupling.

Dual ESM/CJS/types, bounded loops and immutable defensive results. Independent
archive/type consumers and requirement-derived tests precede release. Preserve
all template privacy/security/coverage and tokenless main/production CD gates.
The exact-inventory checker and isolated-consumer tooling follow the qualified
public DOM package's Schema-derived tooling; no gate is removed or relaxed.
No candidate production dependency. First registration needs a separate admitted
owner procedure; another package's exception grants no general authority.
