import test from 'node:test';
import assert from 'node:assert/strict';
import * as f from './fixtures/connected-lib.mjs';
test('receipts outrank quotes, monthly payments represent one current bill, annual bills normalize, ownership carries no price',()=>{
 let p=f.G.setCost(f.lockedMenu(),f.K,'cost:rent',{amount:1200,kind:'quote'},f.D);
 const rent=()=>f.guide(p).money.verified.monthly.groups.flatMap(g=>g.lines).find(l=>l.id==='cost:rent');
 assert.equal(rent().evidence,'quote');
 for(const [id,n,d] of [['rent-dec',990,f.D],['rent-jan',1010,'2027-01-02']])p=f.G.payCost(p,f.K,'cost:rent',{id,amount:n,on:d,settles:true});
 assert.equal(rent().evidence,'paid');assert.equal(rent().amount,1010);assert.equal(f.guide(p).money.verified.receipts.length,2);
 p=f.G.setCost(p,f.K,'cost:suite-deposit',{amount:250,kind:'allowance'},f.D);
 const v=f.guide(p).money.verified;assert(v.setup.groups.flatMap(g=>g.lines).every(l=>l.evidence!=='allowance'));
 const owned=f.guide(p,{answers:f.A({owned:['chair']})}).money.verified.setup.groups.flatMap(g=>g.lines).filter(l=>l.evidence==='owned');
 assert(owned.length);assert(owned.every(l=>l.amount===null));
 p=f.G.setVisitMix(f.G.setSupplyCost(p,f.K,f.SINGLE,20),f.K,{[f.SINGLE]:4},'week');
 const mix=f.guide(p).money.verified.visit.mix;assert.equal(mix.period,'week');assert.equal(mix.visits,4);assert.equal(mix.leaves,60);
});
