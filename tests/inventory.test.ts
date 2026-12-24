import { describe, expect, it } from 'vitest';
import * as inventory from '../src/index.js';

const catalogue = [
  { kind: 'part', units: 1, stackLimit: 4 },
  { kind: 'tool', units: 3, stackLimit: 1 },
];
const pack = (owner = 'source', revision = 3, capacity = 20, stock = [{ kind: 'part', quantity: 10 }]) => ({ owner, revision, capacity, stock });
const request = (quantity = 2) => ({ kind: 'part', quantity, expectedSourceRevision: 3, expectedDestinationRevision: 9 });
const inputError = (action: () => unknown) => {
  try { action(); throw new Error('Expected input rejection'); }
  catch (error) {
    expect(error).toBeInstanceOf(inventory.InventoryInputError);
    expect((error as inventory.InventoryInputError).code).toBe('INVALID_INVENTORY_INPUT');
    expect((error as Error).message).toBe('Invalid inventory input.');
  }
};

describe('sized typed-stock measurement', () => {
  it('publishes immutable explicit first-release limits', () => {
    expect(inventory.INVENTORY_LIMITS).toEqual({ maxTypes: 256, maxRows: 256, maxIdLength: 80, maxQuantity: 1_000_000, maxUnits: 1024, maxStackLimit: 1_000_000 });
    expect(Object.isFrozen(inventory.INVENTORY_LIMITS)).toBe(true);
  });
  it('measures empty stock without inventing slots', () => {
    expect(inventory.measureInventory([], [], 0)).toEqual({ capacity: 0, used: 0, free: 0, overfull: false, byType: [] });
  });
  it.each([[0, 0], [1, 1], [4, 1], [5, 2], [8, 2], [9, 3]])('uses the documented stack boundary at quantity %i', (quantity, used) => {
    const value = inventory.measureInventory(catalogue, [{ kind: 'part', quantity }], 2);
    expect(value.used).toBe(used); expect(value.free).toBe(Math.max(0, 2 - used)); expect(value.overfull).toBe(used > 2);
  });
  it('combines repeated types while keeping different types and large items separate', () => {
    const value = inventory.measureInventory(catalogue, [{ kind: 'tool', quantity: 2 }, { kind: 'part', quantity: 2 }, { kind: 'part', quantity: 2 }], 6);
    expect(value).toEqual({ capacity: 6, used: 7, free: 0, overfull: true, byType: [{ kind: 'part', quantity: 4, stacks: 1, used: 1 }, { kind: 'tool', quantity: 2, stacks: 2, used: 6 }] });
  });
  it('does not share a stack between two types even when both have spare room', () => {
    const types = [{ kind: 'a', units: 1, stackLimit: 4 }, { kind: 'b', units: 1, stackLimit: 4 }];
    expect(inventory.measureInventory(types, [{ kind: 'a', quantity: 1 }, { kind: 'b', quantity: 1 }], 2).used).toBe(2);
  });
  it('supports maximum quantities/sizes without materializing each item or unit', () => {
    const value = inventory.measureInventory([{ kind: 'large', units: 1024, stackLimit: 1 }], [{ kind: 'large', quantity: 1_000_000 }], Number.MAX_SAFE_INTEGER);
    expect(value.used).toBe(1_024_000_000); expect(value.byType).toHaveLength(1);
    expect(Number.isSafeInteger(value.free)).toBe(true);
  });
  it('accepts the maximum bounded collection and identifier length', () => {
    const types = Array.from({ length: 256 }, (_, n) => ({ kind: `type-${n}`, units: 1, stackLimit: 1 }));
    expect(inventory.measureInventory(types, types.map(type => ({ kind: type.kind, quantity: 1 })), 256).used).toBe(256);
    const kind = 'a'.repeat(80);
    expect(inventory.measureInventory([{ kind, units: 1, stackLimit: 1_000_000 }], [{ kind, quantity: 1_000_000 }], 1).used).toBe(1);
  });
  it('uses safe dictionary ownership for otherwise ordinary prototype names', () => {
    const types = ['constructor', 'toString', 'prototype'].map(kind => ({ kind, units: 1, stackLimit: 1 }));
    expect(inventory.measureInventory(types, types.map(type => ({ kind: type.kind, quantity: 1 })), 3).used).toBe(3);
  });
  it('returns defensive immutable results without mutating caller data', () => {
    const types = structuredClone(catalogue), stock = [{ kind: 'part', quantity: 5 }];
    const original = structuredClone({ types, stock });
    const value = inventory.measureInventory(types, stock, 3);
    expect({ types, stock }).toEqual(original);
    types[0]!.units = 99; stock[0]!.quantity = 1;
    expect(value.used).toBe(2); expect(value.byType[0]!.quantity).toBe(5);
    for (const item of [value, value.byType, ...value.byType]) expect(Object.isFrozen(item)).toBe(true);
  });
  it.each([null, {}, 'types', new Array(257).fill({ kind: 'part', units: 1, stackLimit: 4 })])('rejects an invalid catalogue container', value => {
    inputError(() => inventory.measureInventory(value as never, [], 1));
  });
  it.each([
    { kind: '', units: 1, stackLimit: 1 }, { kind: 'a'.repeat(81), units: 1, stackLimit: 1 },
    { kind: 'not allowed', units: 1, stackLimit: 1 }, { kind: 'x\n', units: 1, stackLimit: 1 },
    { kind: 'x', units: 0, stackLimit: 1 }, { kind: 'x', units: -1, stackLimit: 1 },
    { kind: 'x', units: 1.5, stackLimit: 1 }, { kind: 'x', units: 1025, stackLimit: 1 },
    { kind: 'x', units: NaN, stackLimit: 1 }, { kind: 'x', units: Infinity, stackLimit: 1 },
    { kind: 'x', units: 1, stackLimit: 0 }, { kind: 'x', units: 1, stackLimit: 1_000_001 },
    { kind: 'x', units: 1, stackLimit: '2' }, { kind: 'x', units: 1 }, { kind: 'x', units: 1, other: 1 },
    { kind: 'x', units: 1, stackLimit: 1, unexpected: true }, null, [],
  ])('rejects malformed or unbounded item definitions', value => {
    inputError(() => inventory.measureInventory([value] as never, [], 1));
  });
  it('rejects duplicate definitions rather than choosing one policy', () => inputError(() => inventory.measureInventory([catalogue[0]!, catalogue[0]!], [], 1)));
  it.each([null, {}, 'stock', new Array(257).fill({ kind: 'part', quantity: 1 }), new Array(1)])('rejects invalid stock containers', value => inputError(() => inventory.measureInventory(catalogue, value as never, 1)));
  it.each([{ kind: 'missing', quantity: 0 }, { kind: 'part', quantity: -1 }, { kind: 'part', quantity: 0.5 }, { kind: 'part', quantity: 1_000_001 }, { kind: 'part', quantity: NaN }, { kind: 'part', quantity: Infinity }, { kind: 'part', quantity: '1' }, { kind: 'part' }, { kind: 'part', quantity: 1, extra: true }, null])('rejects invalid stock including unknown zero stock', value => inputError(() => inventory.measureInventory(catalogue, [value] as never, 1)));
  it('bounds totals across repeated rows', () => inputError(() => inventory.measureInventory(catalogue, [{ kind: 'part', quantity: 1_000_000 }, { kind: 'part', quantity: 1 }], 1)));
  it('rejects oversized arrays before enumerating their rows', () => {
    let enumerations = 0;
    const oversized = new Proxy(new Array(257), { ownKeys() { enumerations++; throw new Error('must not enumerate'); } });
    inputError(() => inventory.measureInventory(oversized, [], 1));
    inputError(() => inventory.measureInventory(catalogue, oversized, 1));
    expect(enumerations).toBe(0);
  });
  it('rejects unexpected record keys before inspecting field descriptors', () => {
    let inspections = 0;
    const unexpected = new Proxy({ kind: 'part', units: 1, stackLimit: 1, extra: true }, {
      getOwnPropertyDescriptor(target, key) { inspections++; return Reflect.getOwnPropertyDescriptor(target, key); },
    });
    inputError(() => inventory.measureInventory([unexpected], [], 1));
    expect(inspections).toBe(0);
  });
  it.each([-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, '1', null])('rejects invalid capacity', value => inputError(() => inventory.measureInventory(catalogue, [], value as never)));
  it('does not invoke accessors or custom iterators', () => {
    let calls = 0;
    const type = { kind: 'part', stackLimit: 1, get units() { calls++; return 1; } };
    inputError(() => inventory.measureInventory([type], [], 1));
    const rows: inventory.StockRow[] = []; Object.defineProperty(rows, 0, { get() { calls++; return { kind: 'part', quantity: 1 }; }, enumerable: true });
    inputError(() => inventory.measureInventory(catalogue, rows, 1));
    const custom = [{ kind: 'part', quantity: 1 }]; Object.defineProperty(custom, Symbol.iterator, { value() { calls++; throw new Error('private'); } });
    inputError(() => inventory.measureInventory(catalogue, custom, 1));
    expect(calls).toBe(0);
  });
  it('rejects exotic/symbol records and masks inspection failures', () => {
    const exotic = Object.create({ kind: 'part' }) as inventory.ItemDefinition;
    inputError(() => inventory.measureInventory([exotic], [], 1));
    inputError(() => inventory.measureInventory([{ ...catalogue[0]!, [Symbol('private')]: true }], [], 1));
    inputError(() => inventory.measureInventory([{ kind: 'part', units: 1, [Symbol('private')]: true }] as never, [], 1));
    const absent = new Proxy({}, { ownKeys() { return ['kind', 'units', 'stackLimit']; }, getOwnPropertyDescriptor() { return undefined; } });
    inputError(() => inventory.measureInventory([absent] as never, [], 1));
    const hostile = new Proxy({}, { ownKeys() { throw new Error('private'); } });
    inputError(() => inventory.measureInventory([hostile] as never, [], 1));
    const revoked = Proxy.revocable([], {}); revoked.revoke();
    inputError(() => inventory.measureInventory(revoked.proxy, [], 1));
  });
});

describe('capacity admission', () => {
  it.each([[4, 5, 5, true], [4, 6, 5, false], [8, 8, 5, true], [8, 7, 5, true], [8, 9, 5, false], [0, 0, 0, true], [Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER, 0, true]])('admits only fitting or non-increasing usage', (before, after, capacity, expected) => expect(inventory.canAdmitUsage(before as number, after as number, capacity as number)).toBe(expected));
  it.each([-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, '1', null])('invalid counters never authorize change', bad => {
    expect(inventory.canAdmitUsage(bad as never, 0, 1)).toBe(false);
    expect(inventory.canAdmitUsage(1, bad as never, 1)).toBe(false);
    expect(inventory.canAdmitUsage(1, 0, bad as never)).toBe(false);
  });
});

describe('atomic revision-fenced stock transfer', () => {
  const source = () => pack('source', 3, 20, [{ kind: 'part', quantity: 10 }, { kind: 'tool', quantity: 2 }]);
  const destination = () => pack('destination', 9, 4, [{ kind: 'part', quantity: 3 }]);
  it('returns both complete snapshots and increments each revision exactly once', () => {
    const a = source(), b = destination(), original = structuredClone({ a, b });
    const result = inventory.transferStock(catalogue, a, b, request());
    expect(result.ok).toBe(true); if (!result.ok) return;
    expect(result.source).toEqual({ ...a, revision: 4, stock: [{ kind: 'part', quantity: 8 }, { kind: 'tool', quantity: 2 }] });
    expect(result.destination).toEqual({ ...b, revision: 10, stock: [{ kind: 'part', quantity: 5 }] });
    expect({ a, b }).toEqual(original);
    for (const value of [result, result.source, result.destination, result.source.stock, result.destination.stock, ...result.source.stock, ...result.destination.stock]) expect(Object.isFrozen(value)).toBe(true);
    expect(inventory.transferStock(catalogue, result.source, result.destination, request())).toEqual({ ok: false, reason: 'stale-revision' });
  });
  it('removes exhausted source rows and creates a previously absent destination type', () => {
    const result = inventory.transferStock(catalogue, pack(), pack('destination', 9, 5, []), request(10));
    expect(result.ok).toBe(true); if (!result.ok) return;
    expect(result.source.stock).toEqual([]); expect(result.destination.stock).toEqual([{ kind: 'part', quantity: 10 }]);
  });
  it.each(['source', 'destination'] as const)('rejects a stale %s revision without partial mutation', side => {
    const a = source(), b = destination(), original = structuredClone({ a, b });
    const stale = { ...request(), [side === 'source' ? 'expectedSourceRevision' : 'expectedDestinationRevision']: 0 };
    expect(inventory.transferStock(catalogue, a, b, stale)).toEqual({ ok: false, reason: 'stale-revision' }); expect({ a, b }).toEqual(original);
  });
  it.each(['source', 'destination'] as const)('rejects an exhausted %s revision', side => {
    const a = source(), b = destination(), command = request();
    if (side === 'source') { a.revision = Number.MAX_SAFE_INTEGER; command.expectedSourceRevision = Number.MAX_SAFE_INTEGER; }
    else { b.revision = Number.MAX_SAFE_INTEGER; command.expectedDestinationRevision = Number.MAX_SAFE_INTEGER; }
    expect(inventory.transferStock(catalogue, a, b, command)).toEqual({ ok: false, reason: 'revision-exhausted' });
  });
  it('rejects same-owner transfer and source insufficiency', () => {
    expect(inventory.transferStock(catalogue, source(), { ...destination(), owner: 'source' }, request())).toEqual({ ok: false, reason: 'same-owner' });
    expect(inventory.transferStock(catalogue, source(), destination(), request(11))).toEqual({ ok: false, reason: 'insufficient-stock' });
    expect(inventory.transferStock(catalogue, pack('source', 3, 1, []), destination(), request(1))).toEqual({ ok: false, reason: 'insufficient-stock' });
  });
  it('rejects a capacity increase atomically but permits filling an overfull existing stack', () => {
    const a = source(), b = { ...destination(), capacity: 0 }, original = structuredClone({ a, b });
    expect(inventory.transferStock(catalogue, a, b, request(2))).toEqual({ ok: false, reason: 'capacity' }); expect({ a, b }).toEqual(original);
    const fit = inventory.transferStock(catalogue, { ...a, capacity: 0 }, b, request(1)); expect(fit.ok).toBe(true);
  });
  it('bounds destination quantity even if no additional space would be needed', () => {
    const types = [{ kind: 'part', units: 1, stackLimit: 1_000_000 }];
    expect(inventory.transferStock(types, pack(), pack('destination', 9, 1, [{ kind: 'part', quantity: 1_000_000 }]), request(1))).toEqual({ ok: false, reason: 'quantity-limit' });
  });
  it.each([null, {}, { ...request(), quantity: 0 }, { ...request(), quantity: -1 }, { ...request(), quantity: Infinity }, { ...request(), kind: 'unknown' }, { ...request(), expectedSourceRevision: -1 }, { ...request(), expectedDestinationRevision: 0.5 }, { ...request(), extra: true }])('rejects malformed transfer requests', value => inputError(() => inventory.transferStock(catalogue, source(), destination(), value as never)));
  it.each([null, {}, { ...pack(), owner: '' }, { ...pack(), revision: -1 }, { ...pack(), capacity: -1 }, { ...pack(), stock: null }, { ...pack(), extra: true }])('rejects invalid snapshots on either side', value => {
    inputError(() => inventory.transferStock(catalogue, value as never, destination(), request()));
    inputError(() => inventory.transferStock(catalogue, source(), value as never, request()));
  });
  it('conserves every type through bounded multi-owner stock movement', () => {
    for (let quantity = 1; quantity <= 10; quantity++) {
      const a = source(), b = destination(), result = inventory.transferStock(catalogue, a, b, request(quantity));
      expect(result.ok).toBe(true); if (!result.ok) continue;
      for (const kind of ['part', 'tool']) {
        const sum = (rows: readonly inventory.StockRow[]) => rows.filter(row => row.kind === kind).reduce((total, row) => total + row.quantity, 0);
        expect(sum(result.source.stock) + sum(result.destination.stock)).toBe(sum(a.stock) + sum(b.stock));
      }
    }
  });
});
