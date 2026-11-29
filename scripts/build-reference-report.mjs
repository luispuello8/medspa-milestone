#!/usr/bin/env node
/* Rebuild the explicitly fictional reference. No email or external service calls. */
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {dirname,resolve} from 'node:path';
import {createPlanReport} from '../server/plan-worker.mjs';

const fixturePath=fileURLToPath(new URL('../docs/examples/emma-profile.json',import.meta.url));
const defaultOutput=fileURLToPath(new URL('../docs/examples/emma-launch-plan.pdf',import.meta.url));
const fixture=JSON.parse(await readFile(fixturePath,'utf8'));
if(fixture.fictional!==true)throw Error('The reference report must use a labeled fictional fixture.');
let asOf=fixture.referenceDate,output=defaultOutput;
for(let i=2;i<process.argv.length;i++){
 const arg=process.argv[i];
 if(arg==='--as-of'){asOf=process.argv[++i];}
 else if(arg.startsWith('--as-of=')){asOf=arg.slice(8);}
 else if(arg==='--output'){output=resolve(process.argv[++i]||'');}
 else if(arg==='--help'){
  console.log('node scripts/build-reference-report.mjs [--as-of YYYY-MM-DD] [--output path.pdf]');
  console.log('Defaults: fictional Emma fixture date 2026-11-29 and docs/examples/emma-launch-plan.pdf.');
  process.exit(0);
 }else throw Error('Unknown argument: '+arg);
}
if(typeof asOf!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(asOf)||!Number.isFinite(Date.parse(asOf))||new Date(asOf).toISOString().slice(0,10)!==asOf)throw Error('Use a real calendar date in YYYY-MM-DD format.');
if(!output.endsWith('.pdf'))throw Error('The output path must end in .pdf.');
const report=createPlanReport(fixture.snapshot,{asOf,origin:new URL(fixture.returnUrl).origin});
const pdf=globalThis.MMPdf.buildPlan(report.plan,{firstName:report.snapshot.firstName,sample:true,returnUrl:fixture.returnUrl});
await mkdir(dirname(output),{recursive:true});
await writeFile(output,pdf,'ascii');
console.log('Wrote '+output);
console.log(JSON.stringify({fictional:true,asOf,snapshotId:report.plan.snapshotId,planHash:report.plan.hash,pages:(pdf.match(/\/Type \/Page\b/g)||[]).length,bytes:pdf.length},null,2));
