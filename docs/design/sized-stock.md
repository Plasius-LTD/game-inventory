# Sized-stock implementation design

Implement measureInventory, canAdmitUsage and transferStock as synchronous pure
functions with strict public types. Catalogue entries contain kind, units and
stackLimit; stock rows contain kind and quantity. Measures contain capacity,
used,free,overfull and per-type aggregates. Stable ordering uses ASCII IDs.

Transfer snapshots contain opaque owner,revision,capacity,stock; requests carry
kind,quantity,expectedSourceRevision,expectedDestinationRevision. Typed failure
reasons distinguish stale revision, exhausted revision, same owner, insufficient
stock and capacity. Invalid structural input throws a canonical input error.
Results and nested arrays/records are defensive and immutable.

No user callbacks, getters or custom iterators are needed for measurement;
validate bounded plain JSON-like records/arrays before domain arithmetic.
Zero stock is permitted, but zero unknown types are still invalid. Combine
repeated rows without permitting total quantity to exceed its bound. Do not
materialize per-unit storage or infer authorization from an opaque owner.

Tests cover boundaries around stack limits, separate types, large/unstackable
stock, invalid/capped inputs, no mutation, prototype names and accessors,
overfull non-increasing admission, and all success/failure/replay transfer paths.
A second independent workshop/warehouse consumer exercises the packed and
registry package in ESM,CJS and strict TypeScript. Public fixtures contain no
private host identifiers. Real hosts compare their old/new measurement vectors
before replacing their private algorithms with the verified release.

## Atomic exchange extension (Task6)

Add exchangeStock for1–256 bidirectional movements. Aggregate gross outgoing
stock and require initial availability before computing final net stock. Assess
both final capacities together, with the same overfull grandfathering, and return
both immutable snapshots with one revision increment each or neither. Reuse the
single-transfer executor; keep currency, authorization and durable commit in
their owners. ADR0003 records the decision; released0.0.1 behavior is captured
for single-transfer compatibility before the normal next release.
