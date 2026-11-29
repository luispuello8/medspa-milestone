#!/usr/bin/env node
/* Rebuild the fictional email preview. Does not issue a link or contact a provider. */
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createPlanReport,mailCopy} from '../server/plan-worker.mjs';

const fixture=JSON.parse(await readFile(new URL('../docs/examples/emma-profile.json',import.meta.url),'utf8'));
if(fixture.fictional!==true)throw Error('The email preview must use a labeled fictional fixture.');
let asOf=fixture.referenceDate;
for(let i=2;i<process.argv.length;i++){
 const arg=process.argv[i];
 if(arg==='--as-of')asOf=process.argv[++i];
 else if(arg.startsWith('--as-of='))asOf=arg.slice(8);
 else if(arg==='--help'){
  console.log('node scripts/build-email-preview.mjs [--as-of YYYY-MM-DD]');
  console.log('Writes fictional docs/examples/emma-report-email.html and .txt. No email is sent.');
  process.exit(0);
 }else throw Error('Unknown argument: '+arg);
}
const report=createPlanReport(fixture.snapshot,{asOf,origin:new URL(fixture.returnUrl).origin});
const email=mailCopy('https://preview.invalid/disabled',report.snapshot.answers,report.plan,{firstName:report.snapshot.firstName,preview:true});
if(/href\s*=/i.test(email.html)||/#access=/.test(email.html+email.text))throw Error('The preview must not contain an active link or private access token.');
const files={
 html:new URL('../docs/examples/emma-report-email.html',import.meta.url),
 text:new URL('../docs/examples/emma-report-email.txt',import.meta.url)
};
await writeFile(files.html,email.html+'\n','utf8');
await writeFile(files.text,'Subject: '+email.subject+'\n\n'+email.text+'\n','utf8');
console.log(JSON.stringify({fictional:true,asOf,planHash:report.plan.hash,files:Object.values(files).map(fileURLToPath),emailSent:false,activeLinks:0},null,2));
