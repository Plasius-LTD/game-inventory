/** Hard bounds keep work proportional to types/rows, never quantity or space. */
export const INVENTORY_LIMITS = Object.freeze({
  maxTypes: 256, maxRows: 256, maxIdLength: 80, maxQuantity: 1_000_000,
  maxUnits: 1024, maxStackLimit: 1_000_000,
});

/** Host-supplied size and stacking policy for one opaque item type. */
export interface ItemDefinition { readonly kind: string; readonly units: number; readonly stackLimit: number }
/** Quantity of one type; repeated rows combine before measurement. */
export interface StockRow { readonly kind: string; readonly quantity: number }
/** Bounded aggregate for one type, not an allocated per-slot layout. */
export interface TypeMeasure extends StockRow { readonly stacks: number; readonly used: number }
/** Immutable space accounting; free space is clamped at zero when overfull. */
export interface InventoryMeasure {
  readonly capacity: number; readonly used: number; readonly free: number;
  readonly overfull: boolean; readonly byType: readonly TypeMeasure[];
}
/** Caller-owned authoritative stock snapshot; an owner ID is not authorization. */
export interface StockSnapshot {
  readonly owner: string; readonly revision: number; readonly capacity: number;
  readonly stock: readonly StockRow[];
}
/** Revision-fenced stock movement; the host must atomically commit both results. */
export interface TransferRequest {
  readonly kind: string; readonly quantity: number;
  readonly expectedSourceRevision: number; readonly expectedDestinationRevision: number;
}
/** One movement relative to the two supplied owners; incoming stock cannot fund outgoing stock. */
export interface StockMove extends StockRow { readonly from: 'source' | 'destination' }
/** One to maxRows moves are assessed together, with one revision increment per owner. */
export interface ExchangeRequest {
  readonly moves: readonly StockMove[];
  readonly expectedSourceRevision: number; readonly expectedDestinationRevision: number;
}
/** Controlled policy failure, without input values or a partially changed snapshot. */
export type TransferFailureReason = 'same-owner' | 'stale-revision' | 'revision-exhausted'
  | 'insufficient-stock' | 'quantity-limit' | 'capacity';
/** Pure transition result; no storage, actor authority or distributed ACID is implied. */
export type TransferResult = Readonly<{ ok: false; reason: TransferFailureReason }>
  | Readonly<{ ok: true; source: StockSnapshot; destination: StockSnapshot }>;
/** Owners violating the first failing exchange constraint; no identifiers are reflected. */
export type StockParty = 'source' | 'destination' | 'both';
/** Additive diagnostics; legacy movement APIs retain their exact result shapes. */
export type ExchangeAssessment = Extract<TransferResult, { ok: true }>
  | Readonly<{ ok: false; reason: TransferFailureReason; party: StockParty }>;

/** Canonical structural-input error deliberately omits the rejected input. */
export class InventoryInputError extends Error {
  readonly code = 'INVALID_INVENTORY_INPUT';
  constructor() { super('Invalid inventory input.'); this.name = 'InventoryInputError'; }
}

const invalid = (): never => { throw new InventoryInputError(); };
const natural = (value: unknown): value is number => typeof value === 'number'
  && Number.isSafeInteger(value) && value >= 0;

function bounded(value: unknown, maximum: number, minimum = 0): number {
  if (!natural(value) || value < minimum || value > maximum) return invalid();
  return value;
}

function token(value: unknown): string {
  if (typeof value !== 'string' || value.length < 1 || value.length > INVENTORY_LIMITS.maxIdLength
    || !/^[A-Za-z0-9]/u.test(value) || /[^A-Za-z0-9:._-]/u.test(value)) return invalid();
  return value;
}

// Inspect descriptors instead of invoking input accessors, inherited fields or iterators.
function dataRecord(value: unknown, keys: readonly string[]): Record<string, unknown> {
  try {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return invalid();
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) return invalid();
    const ownKeys = Reflect.ownKeys(value);
    if (ownKeys.length !== keys.length || ownKeys.some(key => typeof key !== 'string' || !keys.includes(key))) return invalid();
    const result = Object.create(null) as Record<string, unknown>;
    for (const key of keys) {
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor || !Object.hasOwn(descriptor, 'value')) return invalid();
      result[key] = descriptor.value;
    }
    return result;
  } catch { return invalid(); }
}

function dataRows(value: unknown, maximum: number): unknown[] {
  try {
    if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) return invalid();
    const length = bounded(Object.getOwnPropertyDescriptor(value, 'length')?.value, maximum);
    if (Reflect.ownKeys(value).length !== length + 1) return invalid();
    const result: unknown[] = [];
    for (let index = 0; index < length; index++) {
      const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
      if (!descriptor || !Object.hasOwn(descriptor, 'value')) return invalid();
      result.push(descriptor.value);
    }
    return result;
  } catch { return invalid(); }
}

function definitions(input: unknown): Map<string, ItemDefinition> {
  const result = new Map<string, ItemDefinition>();
  for (const value of dataRows(input, INVENTORY_LIMITS.maxTypes)) {
    const row = dataRecord(value, ['kind', 'units', 'stackLimit']);
    const kind = token(row.kind);
    if (result.has(kind)) return invalid();
    result.set(kind, {
      kind, units: bounded(row.units, INVENTORY_LIMITS.maxUnits, 1),
      stackLimit: bounded(row.stackLimit, INVENTORY_LIMITS.maxStackLimit, 1),
    });
  }
  return result;
}

function quantities(input: unknown, types: ReadonlyMap<string, ItemDefinition>): Map<string, number> {
  const result = new Map<string, number>();
  for (const value of dataRows(input, INVENTORY_LIMITS.maxRows)) {
    const row = dataRecord(value, ['kind', 'quantity']), kind = token(row.kind);
    if (!types.has(kind)) return invalid();
    const total = (result.get(kind) ?? 0) + bounded(row.quantity, INVENTORY_LIMITS.maxQuantity);
    if (total > INVENTORY_LIMITS.maxQuantity) return invalid();
    result.set(kind, total);
  }
  return result;
}

const compare = (a: { kind: string }, b: { kind: string }) => a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0;

function measure(types: ReadonlyMap<string, ItemDefinition>, stock: ReadonlyMap<string, number>, capacity: number): InventoryMeasure {
  const byType: TypeMeasure[] = [];
  let used = 0;
  for (const [kind, quantity] of stock) {
    if (quantity === 0) continue;
    const definition = types.get(kind)!;
    const stacks = Math.ceil(quantity / definition.stackLimit), units = stacks * definition.units;
    used += units;
    byType.push(Object.freeze({ kind, quantity, stacks, used: units }));
  }
  // The validated bounds prove used <=256*1,000,000*1024, below MAX_SAFE_INTEGER.
  return Object.freeze({ capacity, used, free: Math.max(0, capacity - used), overfull: used > capacity, byType: Object.freeze(byType.sort(compare)) });
}

/** Measure typed stacks with caller-supplied policy; never mix types or allocate per item. */
export function measureInventory(catalogue: readonly ItemDefinition[], stock: readonly StockRow[], capacity: number): InventoryMeasure {
  const admittedCapacity = bounded(capacity, Number.MAX_SAFE_INTEGER), types = definitions(catalogue);
  return measure(types, quantities(stock, types), admittedCapacity);
}

/** Allow fitting or non-increasing usage, including grandfathered overfull inventories. */
export function canAdmitUsage(previousUsed: number, nextUsed: number, capacity: number): boolean {
  return natural(previousUsed) && natural(nextUsed) && natural(capacity)
    && (nextUsed <= capacity || nextUsed <= previousUsed);
}

interface ParsedSnapshot { owner: string; revision: number; capacity: number; stock: Map<string, number> }

function snapshot(input: unknown, types: ReadonlyMap<string, ItemDefinition>): ParsedSnapshot {
  const row = dataRecord(input, ['owner', 'revision', 'capacity', 'stock']);
  return { owner: token(row.owner), revision: bounded(row.revision, Number.MAX_SAFE_INTEGER),
    capacity: bounded(row.capacity, Number.MAX_SAFE_INTEGER), stock: quantities(row.stock, types) };
}

function immutableSnapshot(value: ParsedSnapshot): StockSnapshot {
  const stock: StockRow[] = [];
  for (const [kind, quantity] of value.stock) if (quantity > 0) stock.push(Object.freeze({ kind, quantity }));
  return Object.freeze({ owner: value.owner, revision: value.revision + 1, capacity: value.capacity, stock: Object.freeze(stock.sort(compare)) });
}

const failure = (reason: TransferFailureReason): TransferResult => Object.freeze({ ok: false as const, reason });
const assessedFailure = (reason: TransferFailureReason, source: boolean, destination: boolean): ExchangeAssessment =>
  Object.freeze({ ok: false as const, reason, party: source ? destination ? 'both' : 'source' : 'destination' });
const legacyResult = (result: ExchangeAssessment): TransferResult => result.ok ? result : failure(result.reason);

function lacksStock(stock: ReadonlyMap<string, number>, outgoing: ReadonlyMap<string, number>): boolean {
  for (const [kind, quantity] of outgoing) if ((stock.get(kind) ?? 0) < quantity) return true;
  return false;
}

function executeExchange(types: ReadonlyMap<string, ItemDefinition>, from: ParsedSnapshot, to: ParsedSnapshot,
  moves: readonly StockMove[], expectedFrom: number, expectedTo: number): ExchangeAssessment {
  if (from.owner === to.owner) return assessedFailure('same-owner', true, true);
  const staleFrom = from.revision !== expectedFrom, staleTo = to.revision !== expectedTo;
  if (staleFrom || staleTo) return assessedFailure('stale-revision', staleFrom, staleTo);
  const exhaustedFrom = from.revision === Number.MAX_SAFE_INTEGER, exhaustedTo = to.revision === Number.MAX_SAFE_INTEGER;
  if (exhaustedFrom || exhaustedTo) return assessedFailure('revision-exhausted', exhaustedFrom, exhaustedTo);
  const outgoingFrom = new Map<string, number>(), outgoingTo = new Map<string, number>();
  for (const move of moves) {
    const outgoing = move.from === 'source' ? outgoingFrom : outgoingTo;
    outgoing.set(move.kind, (outgoing.get(move.kind) ?? 0) + move.quantity);
  }
  // At most256 bounded moves sum to256,000,000, safely below MAX_SAFE_INTEGER.
  const missingFrom = lacksStock(from.stock, outgoingFrom), missingTo = lacksStock(to.stock, outgoingTo);
  if (missingFrom || missingTo) return assessedFailure('insufficient-stock', missingFrom, missingTo);
  const previousFrom = measure(types, from.stock, from.capacity).used, previousTo = measure(types, to.stock, to.capacity).used;
  let limitedFrom = false, limitedTo = false;
  for (const kind of new Set([...outgoingFrom.keys(), ...outgoingTo.keys()])) {
    const nextFrom = (from.stock.get(kind) ?? 0) - (outgoingFrom.get(kind) ?? 0) + (outgoingTo.get(kind) ?? 0);
    const nextTo = (to.stock.get(kind) ?? 0) - (outgoingTo.get(kind) ?? 0) + (outgoingFrom.get(kind) ?? 0);
    limitedFrom ||= nextFrom > INVENTORY_LIMITS.maxQuantity;
    limitedTo ||= nextTo > INVENTORY_LIMITS.maxQuantity;
    from.stock.set(kind, nextFrom); to.stock.set(kind, nextTo);
  }
  if (limitedFrom || limitedTo) return assessedFailure('quantity-limit', limitedFrom, limitedTo);
  const overFrom = !canAdmitUsage(previousFrom, measure(types, from.stock, from.capacity).used, from.capacity);
  const overTo = !canAdmitUsage(previousTo, measure(types, to.stock, to.capacity).used, to.capacity);
  if (overFrom || overTo) return assessedFailure('capacity', overFrom, overTo);
  return Object.freeze({ ok: true as const, source: immutableSnapshot(from), destination: immutableSnapshot(to) });
}

/** Compute both fenced snapshots atomically in memory; the host owns authorization and durable commit. */
export function transferStock(catalogue: readonly ItemDefinition[], source: StockSnapshot, destination: StockSnapshot, command: TransferRequest): TransferResult {
  const types = definitions(catalogue), from = snapshot(source, types), to = snapshot(destination, types);
  const request = dataRecord(command, ['kind', 'quantity', 'expectedSourceRevision', 'expectedDestinationRevision']);
  const kind = token(request.kind), quantity = bounded(request.quantity, INVENTORY_LIMITS.maxQuantity, 1);
  if (!types.has(kind)) return invalid();
  const expectedFrom = bounded(request.expectedSourceRevision, Number.MAX_SAFE_INTEGER);
  const expectedTo = bounded(request.expectedDestinationRevision, Number.MAX_SAFE_INTEGER);
  return legacyResult(executeExchange(types, from, to, [{ kind, quantity, from: 'source' }], expectedFrom, expectedTo));
}

/** Assess net final stock/capacity for a bounded bidirectional exchange; never commit a partial result. */
export function exchangeStock(catalogue: readonly ItemDefinition[], source: StockSnapshot, destination: StockSnapshot, command: ExchangeRequest): TransferResult {
  return legacyResult(assessExchangeStock(catalogue, source, destination, command));
}

/** Assess both owners in the first failing category; never expose a partial snapshot or commit. */
export function assessExchangeStock(catalogue: readonly ItemDefinition[], source: StockSnapshot, destination: StockSnapshot, command: ExchangeRequest): ExchangeAssessment {
  const types = definitions(catalogue), from = snapshot(source, types), to = snapshot(destination, types);
  const request = dataRecord(command, ['moves', 'expectedSourceRevision', 'expectedDestinationRevision']);
  const expectedFrom = bounded(request.expectedSourceRevision, Number.MAX_SAFE_INTEGER);
  const expectedTo = bounded(request.expectedDestinationRevision, Number.MAX_SAFE_INTEGER);
  const moves: StockMove[] = dataRows(request.moves, INVENTORY_LIMITS.maxRows).map(value => {
    const row = dataRecord(value, ['kind', 'quantity', 'from']), kind = token(row.kind);
    const quantity = bounded(row.quantity, INVENTORY_LIMITS.maxQuantity, 1);
    if (!types.has(kind) || row.from !== 'source' && row.from !== 'destination') return invalid();
    return { kind, quantity, from: row.from };
  });
  if (moves.length === 0) return invalid();
  return executeExchange(types, from, to, moves, expectedFrom, expectedTo);
}
