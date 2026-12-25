import {measureInventory,canAdmitUsage,transferStock,exchangeStock,assessExchangeStock,type ItemDefinition,type StockSnapshot,type TransferResult,type ExchangeRequest,type ExchangeAssessment,type StockParty} from '@plasius/game-inventory';
import cjs = require('@plasius/game-inventory');
const catalogue: readonly ItemDefinition[]=[{kind:'part',units:1,stackLimit:10}];
const source: StockSnapshot={owner:'warehouse',revision:0,capacity:2,stock:[{kind:'part',quantity:10}]};
const destination: StockSnapshot={owner:'workshop',revision:0,capacity:2,stock:[]};
const result: TransferResult=transferStock(catalogue,source,destination,{kind:'part',quantity:4,expectedSourceRevision:0,expectedDestinationRevision:0});
const measure=measureInventory(catalogue,source.stock,source.capacity);
const admitted: boolean=canAdmitUsage(measure.used,measure.used,measure.capacity);
const commonMeasure: typeof measure=cjs.measureInventory(catalogue,source.stock,source.capacity);
if(result.ok){const stock: StockSnapshot=result.destination;void stock;}
else{const reason: string=result.reason;void reason;}
void admitted;void commonMeasure;
const exchange:ExchangeRequest={moves:[{kind:'part',quantity:4,from:'source'}],expectedSourceRevision:0,expectedDestinationRevision:0};
const exchanged:TransferResult=exchangeStock(catalogue,source,destination,exchange);
const commonExchange:TransferResult=cjs.exchangeStock(catalogue,source,destination,exchange);
void exchanged;void commonExchange;
const assessment:ExchangeAssessment=assessExchangeStock(catalogue,source,destination,exchange);
const commonAssessment:ExchangeAssessment=cjs.assessExchangeStock(catalogue,source,destination,exchange);
if(!assessment.ok){const party:StockParty=assessment.party;void party;}
void commonAssessment;
