// Read-only validation; this does not perform browser/source or clinical review.
import { readFile } from 'node:fs/promises';
const read=async p=>JSON.parse(await readFile(p,'utf8'));
function validate(ix,passes,m){
const errors=[],assert=(ok,msg)=>{if(!ok)errors.push(msg)},unique=(xs)=>new Set(xs).size===xs.length;
const sources=passes.flatMap(p=>p.sources||[]),candidates=passes.flatMap(p=>p.candidates||[]),menus=passes.flatMap(p=>p.marketObservations||[]),ids=new Set(ix.rows.map(r=>r.id)),sourceIds=new Set(sources.map(s=>s.id)),candidateIds=new Set(candidates.map(s=>s.id)),menuIds=new Set(menus.map(s=>s.id));
const safety=passes.flatMap(p=>p.safetyReview||[]),safetyIds=new Set(safety.map(x=>x.id)),exclusions=passes.flatMap(p=>p.nonEligibleEvidence||[]),excludedIds=new Set(exclusions.map(x=>x.id));
for(const [name,arr] of Object.entries({sources,candidates,menus,subjects:ix.rows,safety,exclusions,monitors:[...m.watches,...m.discovery,...m.structured]}))assert(unique(arr.map(x=>x.id)),`Duplicate ${name} ID`);
for(const s of sources)assert(s.url.startsWith("https://")&&s.shows?.length>0&&s.shows.every(v=>typeof v==="string"&&v.trim()),`Missing source evidence ${s.id}`);
for(const c of candidates){assert(sourceIds.has(c.source)&& (c.sources||[]).every(s=>sourceIds.has(s)),`Candidate source ${c.id}`);assert(c.status==="held",`Unexpected promotion ${c.id}`);assert(ids.has(ix.candidateSubjectIndex[c.id]),`Candidate mapping ${c.id}`);assert(ix.rows.find(r=>r.id===ix.candidateSubjectIndex[c.id])?.heldCandidateIds.includes(c.id),`Candidate row ${c.id}`);}
for(const p of menus){assert(sourceIds.has(p.source),`Menu source ${p.id}`);assert(Number.isFinite(p.amount)&&p.amount>0&&["draft","held"].includes(p.status),`Menu status/value ${p.id}`);assert(ids.has(ix.menuSubjectIndex[p.id]),`Menu mapping ${p.id}`);}
for(const r of ix.rows){assert(!r.parent||ids.has(r.parent),`Unknown parent ${r.id}`);assert(r.heldCandidateIds.every(id=>candidateIds.has(id))&&[...r.draftMenuIds,...r.heldMenuIds].every(id=>menuIds.has(id)),`Dangling row reference ${r.id}`);assert(r.safetyReviewIds.every(id=>safetyIds.has(id)),`Unknown hold ${r.id}`);assert(r.gaps.length>0,`Missing gap disclosure ${r.id}`);assert((r.contextEvidence?.exclusions||[]).every(id=>excludedIds.has(id)),`Unknown exclusion ${r.id}`);assert((r.contextEvidence?.sources||[]).every(id=>sourceIds.has(id)),`Unknown context ${r.id}`);}
for(const x of safety)assert(sourceIds.has(x.source),`Safety source ${x.id}`);
for(const x of exclusions)assert(sourceIds.has(x.source),`Excluded evidence source ${x.id}`);
assert(ix.counts.sourceEntries===sources.length&&ix.counts.heldCandidates===candidates.length&&ix.counts.draftMenus===menus.filter(x=>x.status==="draft").length&&ix.counts.heldMenus===menus.filter(x=>x.status==="held").length,"Count mismatch");
assert(ix.rows.filter(x=>x.coverage==="explicit_safety_hold").length>=2,"Missing explicit regenerative holds");
return {passed:errors.length===0,errors,subjects:ids.size,sources:sourceIds.size,candidates:candidateIds.size,menus:menuIds.size,safetyFlags:safetyIds.size,excludedEvidence:excludedIds.size,monitors:m.watches.length,discovery:m.discovery.length,structured:m.structured.length};
}
const ix=await read('design/research/knowledge-coverage-index.json');
const passes=await Promise.all(ix.researchFiles.map(read));
const result=validate(ix,passes,await read('knowledge/research/monitoring.json'));
console.log(JSON.stringify(result,null,2));
if(!result.passed)process.exitCode=1;
