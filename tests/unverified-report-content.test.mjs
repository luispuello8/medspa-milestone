import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createPlanReport,reportEmailPayload} from '../server/plan-worker.mjs';

const reference=JSON.parse(readFileSync(new URL('../docs/examples/emma-profile.json',import.meta.url),'utf8'));
const options={asOf:'2026-11-29',origin:'https://medspa.example'};
const pdfText=pdf=>[...pdf.matchAll(/\(((?:\\.|[^)\\])*)\) Tj/g)].map(match=>match[1].replace(/\\([\\()])/g,'$1')).join('\n');

function fixture(){
 const raw=structuredClone(reference.snapshot);
 raw.firstName='UnverifiedNameSentinel';
 const expense=(id,overrides={})=>({id,instanceId:id,slot:'slot:rent',label:'CustomLabelSentinel',amount:500,cadence:'monthly',kind:'recurring',basis:'quote',active:true,selected:true,...overrides});
 raw.work.engine={v:1,migrated:true,items:{},confirmations:{},acknowledgements:[],costLines:[
  expense('expense:IdSentinel'),
  expense('expense:QuoteIdSentinel',{comparisonKey:'GroupSentinel',selected:false,amount:600}),
  expense('expense:OtherQuoteSentinel',{comparisonKey:'GroupSentinel',selected:false,amount:700}),
  expense('expense:FallbackIdSentinel',{slot:'slot:UnknownSlotSentinel',label:'FallbackLabelSentinel',amount:50})
 ]};
 return raw;
}

test('unverified report uses maintained cost labels without exposing custom names, IDs or comparison keys',()=>{
 const raw=fixture(),before=structuredClone(raw);
 const r=createPlanReport(raw,{...options,unverified:true});
 assert.deepEqual(raw,before,'report-only redaction must not alter saved source data');
 assert.equal(r.snapshot.firstName,undefined);
 const rent=(globalThis.MMKnowledge.snapshot||globalThis.MMKnowledge).records.find(record=>record.library==='costs'&&record.body.slot==='slot:rent');
 const maintainedLabel=rent.body.label||rent.title;
 assert.equal(r.snapshot.work.engine.costLines[0].label,maintainedLabel);
 assert.equal(r.snapshot.work.engine.costLines[3].label,'Recorded business expense');
 assert.equal(r.snapshot.work.engine.costLines[1].comparisonKey,'GroupSentinel','keep alternative relationships intact internally');
 assert.equal(r.snapshot.work.engine.costLines[0].id,'expense:IdSentinel','keep stable identities intact internally');
 const unresolved=r.plan.costs.lines.find(line=>line.id==='unselected:GroupSentinel');
 assert.ok(unresolved?.included,'an undecided quote remains an unknown planning amount');
 assert.equal(unresolved.label,'Choose a cost option: '+maintainedLabel);
 const visible=JSON.stringify(globalThis.MMReport.sections(r.plan,{firstName:r.snapshot.firstName||'',returnUrl:r.returnUrl}));
 const email=reportEmailPayload({from:'plans@example.com',to:'owner@example.com',link:'https://medspa.example/assessment.html#access=test',report:r});
 const surfaces=[visible,pdfText(r.pdf),email.html,email.text];
 for(const sentinel of ['UnverifiedNameSentinel','CustomLabelSentinel','IdSentinel','QuoteIdSentinel','OtherQuoteSentinel','GroupSentinel','FallbackIdSentinel','FallbackLabelSentinel','UnknownSlotSentinel']){
  for(const surface of surfaces)assert.ok(!surface.includes(sentinel),'unverified content must not display '+sentinel);
 }
 const verified=createPlanReport(raw,options);
 assert.equal(r.plan.costs.recurring.known,verified.plan.costs.recurring.known,'redaction must retain recorded totals');
 assert.equal(r.plan.costs.recurring.unknown,verified.plan.costs.recurring.unknown,'redaction must retain unresolved choices');
 assert.equal(Buffer.from(email.attachments[0].content,'base64').toString('ascii'),r.pdf);
});

test('verified reports retain the owner name and custom expense labels',()=>{
 const raw=fixture(),before=structuredClone(raw),r=createPlanReport(raw,options);
 assert.deepEqual(raw,before);
 assert.equal(r.snapshot.firstName,'UnverifiedNameSentinel');
 assert.equal(r.snapshot.work.engine.costLines[0].label,'CustomLabelSentinel');
 const text=pdfText(r.pdf);
 assert.ok(text.includes('UnverifiedNameSentinel'));
 assert.ok(text.includes('CustomLabelSentinel'));
 const email=reportEmailPayload({from:'plans@example.com',to:'owner@example.com',link:'https://medspa.example/assessment.html#access=test',report:r});
 assert.ok(email.text.includes('UnverifiedNameSentinel, your plan is ready.'));
});
