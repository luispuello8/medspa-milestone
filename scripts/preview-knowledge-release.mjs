// Read-only release preview. Run from a checkout of the exact Claude base (library.5).
// No canonical files are written. Pass the absolute candidate JSON path if on another branch.
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.argv[3]||'.');
const require=createRequire(resolve(root,'package.json'));
const read=async p=>JSON.parse(await readFile(resolve(root,p),'utf8'));
const Guide=require(resolve(root,'public/launch-guide.js'));
const compiled=require(resolve(root,'public/launch-guide-knowledge.js'));
const {validateLibrary,joinLibrary}=await import(pathToFileURL(resolve(root,'scripts/library.mjs')).href);
function preview(library,ledger,guide,compiled,patch,Guide,validateLibrary,joinLibrary){
const copy=x=>JSON.parse(JSON.stringify(x)),l=copy(library),v=copy(ledger),g=copy(guide);
const checks=[];const check=(condition,label)=>{if(!condition)throw Error(label);checks.push(label)};
check(l.id===patch.baseLibrary,"Exact base library release");
check(compiled.libraryId===undefined||compiled.libraryId===l.id,"Compiled base identity");
const add=(a,items)=>{for(const x of items){if(a.some(y=>y.id===x.id))throw Error("Duplicate id: "+x.id);a.push(copy(x))}};
add(l.sources,patch.sources);add(v.records,patch.ledgerRecords);add(l.products,patch.products);add(l.menuPrices,patch.menuPrices);
for(const a of patch.brandLedgerAdditions){const b=l.brands.find(x=>x.id===a.brand);if(!b)throw Error("Unknown brand "+a.brand);b.ledger=[...new Set([...b.ledger,...a.ledger])];b.sources=[...new Set([...b.sources,...a.sources])]}
for(const {art,...t} of patch.treatments){add(g.treatments,[t]);l.art.treatments[t.id]=art}
l.id=patch.proposedLibrary;
const ctx={ledgerIds:new Set(v.records.map(r=>r.id)),services:new Set(g.services.map(s=>s.id)),treatments:new Map(g.treatments.map(t=>[t.id,t.service])),needs:new Set(g.needs.map(n=>n.id))};
const lv=validateLibrary(l,ctx);check(lv.valid,"Canonical schema and reference validation: "+lv.errors.join(";"));
const newRecords=patch.ledgerRecords.map(r=>Object.fromEntries([...["id","category","vendor","product","fit","capability","upfront","monthly","regular","basis","otherCosts","verifyFirst","source"].map(key=>[key,r[key]??null]),["checkedOn",r.check.checkedOn],["onPage",true]]));
const k={...g,catalog:{...compiled.catalog,records:[...compiled.catalog.records,...newRecords]},...joinLibrary(l)};
const gv=Guide.validateKnowledge(k);check(gv.valid,"Guide validation: "+gv.errors.join(";"));
check(JSON.stringify(v.records.slice(0,ledger.records.length))===JSON.stringify(ledger.records),"Existing ledger records preserved");
check(JSON.stringify(l.menuPrices.slice(0,library.menuPrices.length))===JSON.stringify(library.menuPrices),"Existing menu evidence preserved");
check(patch.treatments.every(t=>!t.need),"No new automatic equipment needs");
check(JSON.stringify(g.needs)===JSON.stringify(guide.needs),"Existing need rules unchanged");
const asOf=patch.asOf,answers={services:["skin","peels","devices","body"]},build=(knowledge,progress)=>Guide.build({knowledge,asOf,answers,progress});
const before=build(compiled),after=build(k);
check(JSON.stringify(before.money)===JSON.stringify(after.money),"Unselected additions do not change opening money");
for(const t of patch.treatments){const p=Guide.setTreatmentIntent(Guide.emptyProgress(),k,t.id,"considering",asOf),r=build(k,p);check(r.menu.items.some(s=>s.treatments.includes(t.id)),"Treatment selectable: "+t.id)}
check(newRecords.every(r=>r.upfront>0&&r.monthly===null),"Public regular prices remain cash amounts, not monthly finance");
check(patch.menuPrices.every(r=>r.status==="published"&&r.amount>0&&r.readOn===asOf&&!r.promo&&!r.membership&&!r.from&&!r.deposit),"Menu publication shape");
return {checks,counts:{sources:l.sources.length,ledger:v.records.length,publishedProducts:l.products.filter(x=>x.status==="published").length,publishedMenus:l.menuPrices.filter(x=>x.status==="published").length,treatments:g.treatments.length},base:l.id===patch.proposedLibrary?patch.baseLibrary:l.id,candidate:l.id,engineVersion:Guide.VERSION};
}
const patch=JSON.parse(await readFile(resolve(process.argv[2]||'design/research/knowledge-release-candidate.json'),'utf8'));
const result=preview(await read('knowledge/research/library.json'),await read('knowledge/research/vendor-ledger.json'),await read('knowledge/guide/guide.json'),compiled,patch,Guide,validateLibrary,joinLibrary);
console.log(JSON.stringify(result,null,2));
