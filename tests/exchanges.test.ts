import {describe,it,expect} from 'vitest';
import * as api from '../src/index.js';

const catalogue=[{kind:'left',units:1,stackLimit:1},{kind:'right',units:1,stackLimit:1}];
const source=()=>({owner:'one',revision:3,capacity:1,stock:[{kind:'left',quantity:1}]});
const destination=()=>({owner:'two',revision:7,capacity:1,stock:[{kind:'right',quantity:1}]});
const request=()=>({moves:[{kind:'left',quantity:1,from:'source'},{kind:'right',quantity:1,from:'destination'}],expectedSourceRevision:3,expectedDestinationRevision:7} as const);
const invalid=(run:()=>unknown)=>{expect(run).toThrowError(api.InventoryInputError);expect(run).toThrowError('Invalid inventory input.');};

describe('atomic two-owner exchanges',()=>{
  it('admits a swap between full packs that cannot be decomposed into single transfers',()=>{
    const from=source(),to=destination(),before=structuredClone({from,to}),command=request();
    expect(api.transferStock(catalogue,from,to,{kind:'left',quantity:1,expectedSourceRevision:3,expectedDestinationRevision:7})).toEqual({ok:false,reason:'capacity'});
    const result=api.exchangeStock(catalogue,from,to,command);expect(result.ok).toBe(true);if(!result.ok)return;
    expect(result.source).toEqual({...from,revision:4,stock:[{kind:'right',quantity:1}]});
    expect(result.destination).toEqual({...to,revision:8,stock:[{kind:'left',quantity:1}]});
    expect({from,to}).toEqual(before);expect(command).toEqual(request());
    expect(api.exchangeStock(catalogue,from,to,{...command,moves:[...command.moves].reverse()})).toEqual(result);
    expect(Object.isFrozen(result)).toBe(true);expect(Object.isFrozen(result.source.stock)).toBe(true);expect(Object.isFrozen(result.destination.stock[0])).toBe(true);
    expect(api.exchangeStock(catalogue,result.source,result.destination,command)).toEqual({ok:false,reason:'stale-revision'});
  });
  it('combines repeated movements and increments each revision once',()=>{
    const from={...source(),capacity:5,stock:[{kind:'left',quantity:5}]},to={...destination(),capacity:5,stock:[{kind:'right',quantity:2}]};
    const result=api.exchangeStock(catalogue,from,to,{...request(),moves:[{kind:'left',quantity:1,from:'source'},{kind:'left',quantity:2,from:'source'},{kind:'right',quantity:2,from:'destination'}]});
    expect(result).toEqual({ok:true,source:{...from,revision:4,stock:[{kind:'left',quantity:2},{kind:'right',quantity:2}]},destination:{...to,revision:8,stock:[{kind:'left',quantity:3}]}});
  });
  it.each(['source','destination'] as const)('incoming cannot fund missing initial outgoing stock for %s',side=>{
    const from={...source(),stock:[{kind:'left',quantity:side==='source'?0:2}]},to={...destination(),stock:[{kind:'left',quantity:side==='destination'?0:2}]};
    const before=structuredClone({from,to});
    expect(api.exchangeStock(catalogue,from,to,{...request(),moves:[{kind:'left',quantity:1,from:'source'},{kind:'left',quantity:1,from:'destination'}]})).toEqual({ok:false,reason:'insufficient-stock'});
    expect({from,to}).toEqual(before);
  });
  it.each(['source','destination'] as const)('checks final %s capacity and rolls back the whole exchange',side=>{
    const from={...source(),capacity:side==='source'?1:2,stock:[{kind:'left',quantity:side==='source'?1:2}]};
    const to={...destination(),capacity:side==='destination'?1:2,stock:[{kind:'right',quantity:side==='destination'?1:2}]};
    const before=structuredClone({from,to});
    const moves=[{kind:'left',quantity:side==='source'?1:2,from:'source'},{kind:'right',quantity:side==='destination'?1:2,from:'destination'}] as const;
    expect(api.exchangeStock(catalogue,from,to,{...request(),moves})).toEqual({ok:false,reason:'capacity'});expect({from,to}).toEqual(before);
  });
  it('permits non-increasing overfull exchanges and evaluates quantity limits only after netting',()=>{
    const from={...source(),stock:[{kind:'left',quantity:3}]},to={...destination(),stock:[{kind:'right',quantity:3}]};
    const result=api.exchangeStock(catalogue,from,to,{...request(),moves:[{kind:'left',quantity:3,from:'source'},{kind:'right',quantity:3,from:'destination'}]});
    expect(result.ok).toBe(true);if(!result.ok)return;expect(api.measureInventory(catalogue,result.source.stock,1).overfull).toBe(true);
    const full={kind:'left',quantity:api.INVENTORY_LIMITS.maxQuantity},a={...source(),stock:[full]},b={...destination(),stock:[{...full}]};
    expect(api.exchangeStock(catalogue,a,b,{...request(),moves:[{kind:'left',quantity:1,from:'source'},{kind:'left',quantity:1,from:'destination'}]}).ok).toBe(true);
  });
  it.each(['source','destination'] as const)('rejects final %s quantity overflow without partial changes',side=>{
    const from={...source(),stock:[{kind:'left',quantity:side==='source'?api.INVENTORY_LIMITS.maxQuantity:1}]};
    const to={...destination(),stock:[{kind:'left',quantity:side==='destination'?api.INVENTORY_LIMITS.maxQuantity:1}]};
    const before=structuredClone({from,to});
    expect(api.exchangeStock(catalogue,from,to,{...request(),moves:[{kind:'left',quantity:1,from:side==='source'?'destination':'source'}]})).toEqual({ok:false,reason:'quantity-limit'});expect({from,to}).toEqual(before);
  });
  it('rejects same owner, stale and exhausted revisions before any effect',()=>{
    expect(api.exchangeStock(catalogue,source(),{...destination(),owner:'one'},request())).toEqual({ok:false,reason:'same-owner'});
    expect(api.exchangeStock(catalogue,source(),destination(),{...request(),expectedSourceRevision:2})).toEqual({ok:false,reason:'stale-revision'});
    for(const side of ['source','destination']){
      const from={...source(),revision:side==='source'?Number.MAX_SAFE_INTEGER:3},to={...destination(),revision:side==='destination'?Number.MAX_SAFE_INTEGER:7};
      expect(api.exchangeStock(catalogue,from,to,{...request(),expectedSourceRevision:from.revision,expectedDestinationRevision:to.revision})).toEqual({ok:false,reason:'revision-exhausted'});
    }
  });
  it('accepts the bounded maximum movement count without per-item allocation',()=>{
    const moves=Array.from({length:api.INVENTORY_LIMITS.maxRows},()=>({kind:'left',quantity:1,from:'source' as const}));
    const result=api.exchangeStock(catalogue,{...source(),capacity:256,stock:[{kind:'left',quantity:256}]},{...destination(),capacity:256,stock:[]},{...request(),moves});
    expect(result.ok).toBe(true);if(!result.ok)return;expect(result.destination.stock).toEqual([{kind:'left',quantity:256}]);
  });
  it.each([[],null,{},Array(257).fill({kind:'left',quantity:1,from:'source'}),
    [{kind:'unknown',quantity:1,from:'source'}],[{kind:'left',quantity:1,from:'opponent'}],
    [{kind:'left',quantity:0,from:'source'}],[{kind:'left',quantity:-1,from:'source'}],
    [{kind:'left',quantity:1.5,from:'source'}],[{kind:'left',quantity:Infinity,from:'source'}],
    [{kind:'left',quantity:1_000_001,from:'source'}],[{kind:'left',quantity:1,from:'source',extra:1}],
  ].map(value=>[value]))('rejects malformed moves %# canonically',moves=>invalid(()=>api.exchangeStock(catalogue,source(),destination(),{...request(),moves} as never)));
  it('rejects malformed revisions/extra/accessor fields and leaves inputs intact',()=>{
    const from=source(),to=destination(),before=structuredClone({from,to});
    invalid(()=>api.exchangeStock(catalogue,from,to,{...request(),expectedSourceRevision:-1}));
    invalid(()=>api.exchangeStock(catalogue,from,to,{...request(),extra:'private'} as never));
    let calls=0;const move={kind:'left',from:'source',get quantity(){calls++;return 1;}};
    invalid(()=>api.exchangeStock(catalogue,from,to,{...request(),moves:[move]} as never));expect(calls).toBe(0);expect({from,to}).toEqual(before);
  });
});
