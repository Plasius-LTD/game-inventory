import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import * as esm from '../dist/index.js';

const root=fileURLToPath(new URL('..',import.meta.url));
const cjs=createRequire(import.meta.url)('../dist/index.cjs');
test('both public builds expose real bounded stock behavior',()=>{
  for(const api of [esm,cjs]){
    assert.equal(api.measureInventory([{kind:'part',units:2,stackLimit:4}],[{kind:'part',quantity:5}],4).used,4);
    assert.equal(api.canAdmitUsage(5,6,4),false);
    assert.throws(()=>api.measureInventory([],[],Infinity),api.InventoryInputError);
  }
});
test('production inventory is acyclic and contains no development consumer graph',()=>{
  const npmCli=process.env.npm_execpath;
  assert.ok(npmCli);
  const report=JSON.parse(execFileSync(process.execPath,[npmCli,'sbom','--omit=dev','--sbom-format=cyclonedx'],{cwd:root,encoding:'utf8',timeout:30000,maxBuffer:1024*1024,stdio:['ignore','pipe','pipe']}));
  const metadata=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
  assert.equal(metadata.name,'@plasius/game-inventory');
  assert.equal(report.metadata.component.name,'game-inventory');
  assert.equal(report.metadata.component.version,metadata.version);
  assert.equal(report.metadata.component.purl,`pkg:npm/%40plasius/game-inventory@${metadata.version}`);
  assert.equal(report.metadata.component['bom-ref'],`${metadata.name}@${metadata.version}`);
  assert.deepEqual(report.components??[],[]);
  assert.deepEqual(report.dependencies,[{ref:`${metadata.name}@${metadata.version}`,dependsOn:[]}]);
  assert.deepEqual(metadata.dependencies,{});
});
