# TDR0001: Bounded units and fenced pure transfers

Fix first-release limits before implementation:256 catalogue/stock rows,
80-character ASCII opaque IDs,1,000,000 total items per type,1024 units per stack,
and non-negative safe-integer capacity/revisions. Stack limits are positive
integers up to 1,000,000. Nonstackable items use limit 1. Aggregate repeated stock
rows by type, rejecting duplicate catalogue definitions and unknown types.
Never allocate one entry per item/unit. Canonical errors do not echo input.
Maximum usage is 256 * 1,000,000 * 1024 = 262,144,000,000, below MAX_SAFE_INTEGER;
validated bounds prevent intermediate/final arithmetic overflow. Capacity and
revision overflow are rejected before mutation.

Space per type is ceil(quantity/stackLimit)*unitsPerStack. Admission allows a
result fitting capacity or not increasing previous usage, including overfull
stock that shrinks or fills an existing stack. Invalid counters fail closed.

Transfer requires distinct opaque owners, matching expected revisions, positive
quantity, source availability and destination admission. Compute both complete
new snapshots and increment each revision exactly once. Typed failure changes
neither input; detect revision overflow/replay. Hosts authorize and atomically
compare-and-commit both snapshots; pure transition is not distributed ACID.
Instance identities, currency, storage and model-generated commands are outside
this engine. All callers must still validate/admit their own business actions.

## Bidirectional exchange

Moves use the existing maxRows256 bound and per-line positive maxQuantity.
Gross outgoing totals are at most256,000,000 and must fit the initial owner's
bounded stock before netting; there is no borrowed incoming stock. Each final
type remains at most1,000,000. Check both final capacities and increment both
revisions once. This is an additive API with no runtime dependency or new host
balance default; single-transfer results retain their existing contract.

## Owner-specific assessment

Assess both owners within the first failing category before returning a failure.
The additive `assessExchangeStock` result identifies source, destination or both;
legacy APIs project the same failure back to their original exact shape.
Quantity-limit assessment visits all bounded changed types to identify both
owners even when they exceed limits on different rows. Detached internal maps
may be assessed, but no snapshot is exposed until every check succeeds.
