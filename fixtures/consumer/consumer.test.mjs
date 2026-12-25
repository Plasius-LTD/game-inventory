import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as esm from '@plasius/game-inventory';
const cjs=createRequire(import.meta.url)('@plasius/game-inventory');
const catalogue=[{kind:'fastener',units:1,stackLimit:100},{kind:'device',units:5,stackLimit:1}];

for(const [moduleName,api] of [['ESM',esm],['CJS',cjs]]){
  test(`${moduleName}: workshop admission identifies affected owners without a partial delivery`,()=>{
    const warehouse={owner:'warehouse',revision:0,capacity:0,stock:[{kind:'device',quantity:2}]};
    const workshop={owner:'workshop',revision:0,capacity:4,stock:[]};
    const command={moves:[{kind:'device',quantity:1,from:'source'}],expectedSourceRevision:0,expectedDestinationRevision:0};
    const before=structuredClone({warehouse,workshop});
    assert.deepEqual(api.assessExchangeStock(catalogue,warehouse,workshop,command),{ok:false,reason:'capacity',party:'destination'});
    assert.deepEqual(api.exchangeStock(catalogue,warehouse,workshop,command),{ok:false,reason:'capacity'});
    assert.deepEqual({warehouse,workshop},before);
    const assembly=[{kind:'wire',units:1,stackLimit:100},{kind:'component',units:1,stackLimit:100}];
    const a={owner:'assembly-a',revision:0,capacity:1,stock:[{kind:'wire',quantity:2}]};
    const b={owner:'assembly-b',revision:0,capacity:1,stock:[{kind:'component',quantity:2}]};
    const swap={...command,moves:[{kind:'wire',quantity:1,from:'source'},{kind:'component',quantity:1,from:'destination'}]};
    const result=api.assessExchangeStock(assembly,a,b,swap);
    assert.deepEqual(result,{ok:false,reason:'capacity',party:'both'});assert.ok(Object.isFrozen(result));
  });
  test(`${moduleName}: a warehouse replenishes a workshop through the installed API`,()=>{
    const warehouse={owner:'warehouse',revision:3,capacity:10,stock:[{kind:'fastener',quantity:190},{kind:'device',quantity:1}]};
    const workshop={owner:'workshop',revision:11,capacity:3,stock:[{kind:'fastener',quantity:90}]};
    const command={kind:'fastener',quantity:12,expectedSourceRevision:3,expectedDestinationRevision:11};
    const original=structuredClone({warehouse,workshop});
    const result=api.transferStock(catalogue,warehouse,workshop,command);
    assert.equal(result.ok,true);if(!result.ok)return;
    assert.equal(result.source.revision,4);assert.equal(result.destination.revision,12);
    assert.equal(result.source.stock.find(row=>row.kind==='fastener').quantity,178);
    assert.equal(api.measureInventory(catalogue,result.destination.stock,result.destination.capacity).used,2);
    assert.deepEqual({warehouse,workshop},original);
    assert.deepEqual(api.transferStock(catalogue,result.source,result.destination,command),{ok:false,reason:'stale-revision'});
  });
  test(`${moduleName}: failed large-item delivery leaves both owners intact`,()=>{
    const from={owner:'warehouse',revision:0,capacity:0,stock:[{kind:'device',quantity:2}]};
    const to={owner:'workshop',revision:0,capacity:4,stock:[]};
    const original=JSON.stringify([from,to]);
    assert.deepEqual(api.transferStock(catalogue,from,to,{kind:'device',quantity:1,expectedSourceRevision:0,expectedDestinationRevision:0}),{ok:false,reason:'capacity'});
    assert.equal(JSON.stringify([from,to]),original);
  });
  test(`${moduleName}: maximum stock uses bounded aggregates and immutable output`,()=>{
    const result=api.measureInventory(catalogue,[{kind:'fastener',quantity:1_000_000}],1);
    assert.equal(result.used,10000);assert.equal(result.byType.length,1);
    assert.equal(result.overfull,true);assert.ok(Object.isFrozen(result.byType[0]));
    assert.equal(api.canAdmitUsage(result.used,result.used,1),true);
    assert.throws(()=>api.measureInventory(catalogue,[{kind:'unknown',quantity:0}],1),api.InventoryInputError);
  });
  test(`${moduleName}: two full work areas exchange goods without a transient overflow`,()=>{
    const warehouse={owner:'warehouse',revision:2,capacity:5,stock:[{kind:'device',quantity:1}]};
    const workshop={owner:'workshop',revision:8,capacity:5,stock:[{kind:'fastener',quantity:400}]};
    const before=structuredClone({warehouse,workshop});
    const result=api.exchangeStock(catalogue,warehouse,workshop,{moves:[{kind:'device',quantity:1,from:'source'},{kind:'fastener',quantity:400,from:'destination'}],expectedSourceRevision:2,expectedDestinationRevision:8});
    assert.equal(result.ok,true);if(!result.ok)return;
    assert.equal(result.source.revision,3);assert.equal(result.destination.revision,9);
    assert.equal(api.measureInventory(catalogue,result.source.stock,5).used,4);
    assert.equal(api.measureInventory(catalogue,result.destination.stock,5).used,5);
    assert.deepEqual({warehouse,workshop},before);
  });
}
