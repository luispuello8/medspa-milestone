import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createPlanReport,mailCopy,reportEmailPayload} from '../server/plan-worker.mjs';

const fixture=JSON.parse(await readFile(new URL('../docs/examples/emma-profile.json',import.meta.url),'utf8'));
const report=()=>createPlanReport(fixture.snapshot,{asOf:fixture.referenceDate,origin:'https://medspa.example'});

test('the branded email names the same next step as her opening guide, without changing the plan or PDF',()=>{
 const r=report(),before=JSON.stringify(r),link='https://medspa.example/assessment.html#access='+'d'.repeat(64);
 const message=reportEmailPayload({from:'plans@example.com',to:'example@example.com',link,report:r});
 const priority=r.plan.items.find(item=>item.key===r.plan.firstPriority.itemKey);
 assert.equal(JSON.stringify(r),before);
 assert.ok(message.html.includes('Emma, your plan is ready.'));
 // The attached guide and the email agree on what comes next.
 assert.ok(r.guide.next.title);
 assert.ok(message.text.includes(r.guide.next.title));
 assert.ok(message.text.includes('medspa-milestone-opening-guide.pdf'));
 // Without a guide, the email falls back to the canonical priority, action and reason.
 const fallback=reportEmailPayload({from:'plans@example.com',to:'example@example.com',link,report:{...r,guide:null,guidePdf:''}});
 assert.equal(fallback.attachments.length,1);
 assert.ok(fallback.text.includes(priority.title));
 assert.ok(fallback.text.includes(priority.action));
 assert.ok(fallback.text.includes(r.plan.firstPriority.why));
 assert.ok(message.text.includes('November 29, 2026'));
 assert.ok(message.text.includes('report is attached'));
 assert.equal((message.html.match(/\bhref=/g)||[]).length,1,'one primary return link');
 assert.equal(Buffer.from(message.attachments[0].content,'base64').toString('ascii'),r.pdf);
 assert.ok(!/<(?:script|img|iframe)\b/i.test(message.html),'email has no scripts or external image dependency');
 assert.ok(!/fonts\.google|tracking|pixel/i.test(message.html));
});

test('personal text and the private link are escaped while unsafe link schemes are rejected',()=>{
 const r=report(),altered=structuredClone(r.plan),priority=altered.items.find(item=>item.key===altered.firstPriority.itemKey);
 priority.title='<img src=x onerror=bad()> & "First"';
 priority.action='<script>bad()</script>';
 altered.firstPriority.why='Review <this> & that';
 const message=mailCopy('https://medspa.example/assessment.html?a=1&b=2#access=test',r.snapshot.answers,altered,{firstName:'Emma <svg/onload=bad()>\n'});
 assert.ok(!message.html.includes('<img src=x'));
 assert.ok(!message.html.includes('<script>'));
 assert.ok(!message.html.includes('<svg/'));
 assert.ok(message.html.includes('&lt;script&gt;bad()&lt;/script&gt;'));
 assert.ok(message.html.includes('&amp;b=2#access=test'));
 assert.ok(message.text.includes('Review <this> & that'),'plain text is not HTML entity encoded');
 for(const link of ['javascript:alert(1)','http://medspa.example','https://user:password@medspa.example'])assert.throws(()=>mailCopy(link,{},altered));
});

test('fallback emails do not claim an attachment and fictional previews cannot sign in',()=>{
 const legacy=mailCopy('https://medspa.example/assessment.html#access=test',{services:['skin'],location:'secured'});
 assert.ok(legacy.text.includes('space'));
 assert.ok(!legacy.text.includes('report is attached'));
 assert.ok(!legacy.html.includes('PDF attachment'));
 assert.ok(!legacy.text.includes('undefined'));
 const r=report(),preview=mailCopy('https://preview.invalid/disabled',r.snapshot.answers,r.plan,{firstName:r.snapshot.firstName,preview:true});
 assert.ok(preview.html.includes('Fictional email preview'));
 assert.ok(preview.text.includes('no message was sent'));
 assert.ok(preview.html.includes('aria-disabled="true"'));
 assert.ok(!/\bhref\s*=|#access=|https:\/\/preview\.invalid/.test(preview.html+preview.text));
});
