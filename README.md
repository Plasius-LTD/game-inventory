# @plasius/game-inventory

Node 24+ typed-stock measurement, capacity admission and atomic transfer rules.
Implementation is tracked in [Task1](https://github.com/Plasius-LTD/game-inventory/issues/1)
and [Task6](https://github.com/Plasius-LTD/game-inventory/issues/6), with assessment
in [Task10](https://github.com/Plasius-LTD/game-inventory/issues/10).
Verified public release: **0.2.0**, published through the owning repository's
[main/production CD](https://github.com/Plasius-LTD/game-inventory/actions/runs/51829814041).
Registry bytes, signatures/provenance, installed ESM/CJS/types and independent
consumers are verified. Install `@plasius/game-inventory@0.2.0`; do not consume
registration markers or candidate archives. See [the release record](docs/adrs/0002-pipeline-archive-registration.md).

The caller supplies item types, stack limits, size units, capacity and opaque
owners. The library owns generic bounded arithmetic and stock transitions;
applications own authorization, balance, persistence transactions and prose.
No renderer, React, speech, currency, network or identity provider dependency.

## Atomic exchange

Release0.1.0 adds verified `exchangeStock` and `ExchangeRequest`/`StockMove`.
It accepts1–256 moves `{kind,quantity,from:'source'|'destination'}`
and expected source/destination revisions. Gross outgoing stock must exist at
the start; incoming goods cannot fund an impossible delivery. Final net stock
and both final capacities are checked together, enabling a valid swap between
full packs. Failure changes neither owner; success increments each revision
exactly once. Authorization, pricing and durable commit remain host-owned.
See [ADR0003](docs/adrs/0003-atomic-stock-exchanges.md).

### Owner-specific assessment

`assessExchangeStock` uses the same bounded executor and inputs as
`exchangeStock`. Success returns the same immutable pair of snapshots. A
controlled failure adds `party: 'source' | 'destination' | 'both'` to identify
the owners violating the first failing constraint. Category order is same owner,
stale revision, exhausted revision, gross stock availability, final quantity
limit, then final capacity. Both owners are assessed within that category.

No partial snapshot or supplied owner ID appears in a failure. Existing
`exchangeStock` and `transferStock` retain their exact output shapes; callers
opt into diagnostics explicitly. This does not authorize a trade or persist it.
Release 0.2.0 passed exact registry/provenance checks, ten installed archive and
direct-registry consumer cases each, strict ESM/CJS types and full audits with
zero vulnerabilities. Existing single-transfer and exchange results match their
captured released baselines. No new staging or publishing-token path was used.
See [Task10](https://github.com/Plasius-LTD/game-inventory/issues/10) and
[the decision](docs/adrs/0004-owner-specific-assessment.md).

## Runtime API

After a verified release, import the synchronous public functions:

```ts
import {measureInventory,canAdmitUsage,transferStock} from '@plasius/game-inventory';
const catalogue = [{kind:'part',units:2,stackLimit:4}];
const measure = measureInventory(catalogue,[{kind:'part',quantity:5}],10);
// used=4, free=6: two stacks of one type, each occupying two space units.
canAdmitUsage(measure.used,6,10); // true
const result = transferStock(catalogue,
  {owner:'warehouse',revision:0,capacity:10,stock:[{kind:'part',quantity:5}]},
  {owner:'workshop',revision:0,capacity:10,stock:[]},
  {kind:'part',quantity:1,expectedSourceRevision:0,expectedDestinationRevision:0});
// Check result.ok; authorize and atomically compare-and-commit both new snapshots.
```

Different types never share a stack. Repeated rows combine by type; nonstackable
items use `stackLimit: 1` and large items use more units. Admission allows a fitting
result or one that does not increase prior usage, including an overfull pack.
Invalid counters return false. Measurement/transfer structural errors throw
`InventoryInputError` with the fixed code `INVALID_INVENTORY_INPUT` and no input
values. Transfer policy failures return `ok:false` with a typed reason.

Inputs are bounded plain local records/arrays with own data fields; accessors,
custom iterators, unexpected fields and exotic prototypes are rejected. IDs are
1–80 ASCII characters: first alphanumeric, then alphanumeric or `:._-`.
Limits are 256 catalogue/stock rows,1,000,000 items per type, stack limits up to
1,000,000 and 1–1024 units per stack. Capacity/revisions are non-negative safe
integers; exhausted revisions cannot advance. Results are defensive and frozen.
The engine allocates by types/rows, never by item quantity or occupied space.
Hosts bound serialized input before parsing. These functions validate materialized
data, and do not sandbox arbitrary JavaScript Proxy traps supplied by a caller.

An owner ID is not proof of authority. Replay rejection assumes the host supplies
current authoritative revisions and atomically commits both results. The library
does not authenticate actors, persist changes, grant rewards or transact money.

See [design](docs/design/sized-stock.md), [ADR](docs/adrs/0001-sized-stock-runtime.md),
[TDR](docs/tdrs/0001-limits-and-transfers.md) and [test strategy](tests/README.md).
The source package includes dual ESM/CJS/types and independent archive
qualification. Only verified registry releases may be adopted by applications.

Development uses npm and Node 24: npm ci; npm run build; npm run typecheck;
npm run lint; npm run test:coverage; npm run pack:check; npm audit.
Publication remains owning-repository main cd.yml/production/Trusted Publishing.
First registration requires its own admitted procedure, never an automatic
local-publish or stored-token fallback. Apache-2.0; see LICENSE and legal/.
