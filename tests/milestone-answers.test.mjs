import test from 'node:test';
import assert from 'node:assert/strict';
import {G,K,D,guide,begin,lockedMenu} from './fixtures/connected-lib.mjs';

const id='step:bank', date=G.addDays(D,1);
const put=(p,task,q,state,answer='',date='',target='')=>G.saveMilestoneAnswer(p,K,task,q.id,target,{label:q.text,state,answer,date},D);

test('the complete catalog uses 58 question editors, one rent editor, 11 decisions and three confirmations',()=>{
  const catalog=[...K.steps,...K.decisions,...K.compliance];
  const editable=catalog.filter(t=>G.hasMilestoneQuestions(t.id));
  assert.equal(catalog.length,73);
  assert.equal(editable.length,58);
  const g=guide(lockedMenu());
  for(const task of editable){
    const model=G.milestoneTaskGuide(g,task.id);
    assert.ok(model && model.questions.length>0,task.id);
    assert.equal(new Set(model.questionIds).size,model.questions.length,task.id);
    for(const [i,key] of model.questionIds.entries()){
      const q={id:key,text:model.questions[i]};
      const p=put(begin(),task.id,q,'answered','Recorded separately');
      assert.equal(p.ext.roadmap.questionAnswers[task.id+'#'+key].answer,'Recorded separately',task.id);
    }
  }
});

test('two answers round-trip with independent dates, untouched notes, bounded history and private exports',()=>{
  let p=G.noteStep(begin(),K,id,'Legacy note');
  const [one,two]=G.milestoneAnswers(guide(p),id).questions;
  p=put(p,id,one,'answered','First answer');
  p=put(p,id,two,'confirm','',date);
  p=G.normalize(JSON.parse(JSON.stringify(p)));
  const g=guide(p,{asOf:date});
  assert.equal(p.v,11);
  assert.deepEqual(G.milestoneAnswers(g,id).questions.map(q=>q.state),['answered','waiting']);
  assert.ok(g.today.queue.some(c=>c.key===two.key && c.title===two.text));
  assert.ok(G.todayAgenda(g,date,date).days[0].items.some(c=>c.key===two.key));
  p=put(p,id,two,'answered','Second answer');
  const now=guide(p);
  assert.deepEqual(G.milestoneAnswers(now,id).questions.map(q=>q.answer),['First answer','Second answer']);
  assert.equal(now.roadmap.callbacks.length,0);
  assert.equal(now.roadmap.items.find(i=>i.id===id).done,false);
  assert.equal(now.areas.flatMap(a=>a.steps).find(x=>x.id===id).note,'Legacy note');
  assert.ok(G.decisionLogPages(now).some(page=>page.blocks.some(b=>b.text.includes('Second answer'))));
  const repeat=put(p,id,two,'answered','Second answer');
  assert.deepEqual(repeat,p);
  assert.doesNotMatch(JSON.stringify(G.shareable(p)),/First answer|Second answer|Legacy note|questionAnswers/);
  p.ext.roadmap.replyLog=[];
  assert.ok(G.milestoneAnswers(guide(G.normalize(p)),id).allAnswered);
});

test('a suite reply leaves another suite and a general reminder alone',()=>{
  const task='step:space-landlord';
  let p=G.recordSuiteTerms(begin(),K,'s1',{name:'First suite',picked:true},D,'');
  p=G.recordSuiteTerms(p,K,'s2',{name:'Second suite'},D,'');
  const q=G.milestoneAnswers(guide(p),task).questions[0];
  for(const who of ['','s1','s2'])p=put(p,task,q,'confirm','',date,who);
  p=put(p,task,q,'answered','Written reply','','s2');
  assert.deepEqual(guide(p).roadmap.callbacks.map(c=>c.key).sort(),[q.key,q.key+'@s1'].sort());
  assert.equal(G.milestoneAnswers(guide(p),task,'s2').questions[0].answer,'Written reply');
  p=put(p,task,q,'confirm','Still checking','','s1');
  assert.equal(G.milestoneAnswers(guide(p),task,'s1').questions[0].state,'confirm');
});

test('an applicable license outside chapter progress can be saved, scheduled and opened from Today',()=>{
  const id='comp:license', base=guide(begin());
  assert.ok(!base.roadmap.items.some(i=>i.id===id));
  assert.ok(G.todayCard(base,'task:'+id));
  const [q]=G.milestoneAnswers(base,id).questions;
  const g=guide(put(begin(),id,q,'confirm','',D));
  assert.ok(g.calendar.events.some(e=>e.key===q.key));
  assert.ok(g.today.queue.some(c=>c.key===q.key));
  assert.equal(G.milestoneAnswers(g,id).questions[0].state,'waiting');
  assert.deepEqual(g.roadmap.counts,base.roadmap.counts);
});
