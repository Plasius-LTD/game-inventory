# @plasius/game-inventory

Node24+ typed-stock measurement, capacity admission and atomic transfer rules.
Implementation is tracked in [Task1](https://github.com/Plasius-LTD/game-inventory/issues/1).
No usable registry version is released yet; do not consume a candidate or marker.

The caller supplies item types, stack limits, size units, capacity and opaque
owners. The library owns generic bounded arithmetic and stock transitions;
applications own authorization, balance, persistence transactions and prose.
No renderer, React, speech, currency, network or identity provider dependency.

See [design](docs/design/sized-stock.md), [ADR](docs/adrs/0001-sized-stock-runtime.md),
[TDR](docs/tdrs/0001-limits-and-transfers.md) and [test strategy](tests/README.md).
The source package will include dual ESM/CJS/types and independent archive
qualification. Only verified registry releases may be adopted by applications.

Development uses npm and Node24: npm ci; npm run build; npm run typecheck;
npm run lint; npm run test:coverage; npm run pack:check; npm audit.
Publication remains owning-repository main cd.yml/production/Trusted Publishing.
First registration requires its own admitted procedure, never an automatic
local-publish or stored-token fallback. Apache-2.0; see LICENSE and legal/.
