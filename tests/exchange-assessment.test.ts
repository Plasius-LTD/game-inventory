import {describe,expect,it} from 'vitest';
import * as inventory from '../src/index.js';
import type {ExchangeRequest,StockSnapshot} from '../src/index.js';

const catalogue=[{kind:'part',units:1,stackLimit:10},{kind:'tool',units:3,stackLimit:10}];
const pack=(owner:string,stock:StockSnapshot['stock'],capacity=20,revision=3):StockSnapshot=>({owner,revision,capacity,stock});
const command=(moves:ExchangeRequest['moves']):ExchangeRequest=>({moves,expectedSourceRevision:3,expectedDestinationRevision:3});
const swap=command([{kind:'part',quantity:1,from:'source'},{kind:'tool',quantity:1,from:'destination'}]);
const assess=(a:StockSnapshot,b:StockSnapshot,q=swap)=>inventory.assessExchangeStock(catalogue,a,b,q);
const failure=(reason:string,party:string)=>({ok:false,reason,party});

describe('owner-specific atomic exchange assessment',()=>{
  it('preserves the shared-owner priority without returning either snapshot',()=>{
    const a=pack('owner',[]),q={...swap,expectedSourceRevision:0};
    const result=assess(a,a,q);expect(result).toEqual(failure('same-owner','both'));expect(Object.isFrozen(result)).toBe(true);
  });
  it.each(['source','destination','both'] as const)('identifies %s stale revisions before any stock failure',party=>{
    const a=pack('source',[]),b=pack('destination',[]);
    const q={...swap,expectedSourceRevision:party==='destination'?3:2,expectedDestinationRevision:party==='source'?3:2};
    expect(assess(a,b,q)).toEqual(failure('stale-revision',party));
  });
  it.each(['source','destination','both'] as const)('identifies %s exhausted revisions',party=>{
    const a=pack('source',[],20,party==='destination'?3:Number.MAX_SAFE_INTEGER);
    const b=pack('destination',[],20,party==='source'?3:Number.MAX_SAFE_INTEGER);
    expect(assess(a,b,{...swap,expectedSourceRevision:a.revision,expectedDestinationRevision:b.revision})).toEqual(failure('revision-exhausted',party));
  });
  it.each(['source','destination','both'] as const)('identifies %s insufficient gross outgoing stock',party=>{
    const a=pack('source',[{kind:'part',quantity:party==='destination'?1:0}]);
    const b=pack('destination',[{kind:'tool',quantity:party==='source'?1:0}]);
    expect(assess(a,b)).toEqual(failure('insufficient-stock',party));
  });
  it('cannot use offsetting incoming stock to fund either gross outgoing amount',()=>{
    const a=pack('source',[]),b=pack('destination',[]);
    const q=command([{kind:'part',quantity:1,from:'source'},{kind:'part',quantity:1,from:'destination'}]);
    expect(assess(a,b,q)).toEqual(failure('insufficient-stock','both'));
  });
  it.each(['source','destination','both'] as const)('identifies %s final quantity limits',party=>{
    const maximum=inventory.INVENTORY_LIMITS.maxQuantity;
    const a=pack('source',[{kind:'part',quantity:party==='destination'?0:maximum},{kind:'tool',quantity:1}],Number.MAX_SAFE_INTEGER);
    const b=pack('destination',[{kind:'tool',quantity:party==='source'?0:maximum},{kind:'part',quantity:1}],Number.MAX_SAFE_INTEGER);
    const q=command([{kind:'tool',quantity:1,from:'source'},{kind:'part',quantity:1,from:'destination'}]);
    expect(assess(a,b,q)).toEqual(failure('quantity-limit',party));
  });
  it.each(['source','destination','both'] as const)('identifies %s final capacity increases without partial effects',party=>{
    const a=pack('source',[{kind:'part',quantity:2}],party==='destination'?4:3);
    const b=pack('destination',[{kind:'tool',quantity:2}],party==='source'?4:3);
    const original=structuredClone({a,b});const result=assess(a,b);
    expect(result).toEqual(failure('capacity',party));expect({a,b}).toEqual(original);expect(Object.isFrozen(result)).toBe(true);
    expect(inventory.exchangeStock(catalogue,a,b,swap)).toEqual({ok:false,reason:'capacity'});
  });
  it('identifies both quantity-limit owners across different move rows independent of order',()=>{
    const maximum=inventory.INVENTORY_LIMITS.maxQuantity;
    const a=pack('source',[{kind:'part',quantity:maximum},{kind:'tool',quantity:1}],Number.MAX_SAFE_INTEGER);
    const b=pack('destination',[{kind:'tool',quantity:maximum},{kind:'part',quantity:1}],Number.MAX_SAFE_INTEGER);
    const moves:ExchangeRequest['moves']=[{kind:'tool',quantity:1,from:'source'},{kind:'part',quantity:1,from:'destination'}];
    expect(assess(a,b,command(moves))).toEqual(failure('quantity-limit','both'));
    expect(assess(a,b,command([...moves].reverse()))).toEqual(failure('quantity-limit','both'));
  });
  it('keeps gross availability ahead of another owner final limit',()=>{
    const a=pack('source',[{kind:'part',quantity:inventory.INVENTORY_LIMITS.maxQuantity}],Number.MAX_SAFE_INTEGER);
    const b=pack('destination',[{kind:'part',quantity:1}],Number.MAX_SAFE_INTEGER);
    const q=command([{kind:'tool',quantity:1,from:'source'},{kind:'part',quantity:1,from:'destination'}]);
    expect(assess(a,b,q)).toEqual(failure('insufficient-stock','source'));
  });
  it('returns the exact existing immutable success shape for a full-pack swap',()=>{
    const c=pack('source',[{kind:'part',quantity:21}],3),d=pack('destination',[{kind:'tool',quantity:10}],3);
    const q=command([{kind:'part',quantity:21,from:'source'},{kind:'tool',quantity:10,from:'destination'}]);
    const original=structuredClone({c,d,q});
    const result=assess(c,d,q);expect(result).toEqual(inventory.exchangeStock(catalogue,c,d,q));expect(result.ok).toBe(true);
    expect({c,d,q}).toEqual(original);expect(Object.isFrozen(result)).toBe(true);
    if(result.ok){expect(result.source.revision).toBe(4);expect(result.destination.revision).toBe(4);expect(Object.isFrozen(result.source.stock)).toBe(true);expect(Object.isFrozen(result.destination.stock[0])).toBe(true);expect(Object.keys(result).sort()).toEqual(['destination','ok','source']);}
  });
  it('allows grandfathered overfull usage that does not increase',()=>{
    const a=pack('source',[{kind:'part',quantity:2}],0),b=pack('destination',[{kind:'part',quantity:2}],0);
    const q=command([{kind:'part',quantity:1,from:'source'},{kind:'part',quantity:1,from:'destination'}]);
    expect(assess(a,b,q).ok).toBe(true);
  });
  it('keeps single-transfer failures free of the new diagnostic field',()=>{
    const a=pack('source',[]),b=pack('destination',[]);
    expect(inventory.transferStock(catalogue,a,b,{kind:'part',quantity:1,expectedSourceRevision:3,expectedDestinationRevision:3})).toEqual({ok:false,reason:'insufficient-stock'});
  });
  it.each([null,{},[],{...swap,moves:[]},{...swap,moves:[{kind:'unknown',quantity:1,from:'source'}]},{...swap,expectedSourceRevision:-1},{...swap,extra:true}])('retains canonical bounded structural rejection %#',q=>{
    const a=pack('source',[]),b=pack('destination',[]);
    expect(()=>assess(a,b,q as never)).toThrow(inventory.InventoryInputError);
  });
  it('does not invoke an input accessor or reflect its value',()=>{
    let reads=0;const q={...swap};Object.defineProperty(q,'moves',{get(){reads++;throw Error('untrusted-value');},enumerable:true});
    expect(()=>assess(pack('source',[]),pack('destination',[]),q)).toThrow('Invalid inventory input.');expect(reads).toBe(0);
  });
});
