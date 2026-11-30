import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { addReview, coverage, reviewQueue } from './knowledge-operations.mjs';
import { renderKnowledgeCenter } from './knowledge-report.mjs';
const args=process.argv.slice(2), arg=f=>args[args.indexOf(f)+1], has=f=>args.includes(f), read=p=>JSON.parse(readFileSync(p,'utf8'));
const root=new URL('../',import.meta.url);
const auditPath=has('--audit')?arg('--audit'):new URL('knowledge/research/audits/2026-11-baseline.json',root);
const audit=read(auditPath);
const decisionsPath=has('--decisions')?resolve(arg('--decisions')):resolve('knowledge/research/reviews/decisions.json');
const history=existsSync(decisionsPath)?read(decisionsPath):[];
if(!Array.isArray(history))throw Error('Review history must be an array');
if(has('--review')){
  const updated=addReview(audit,history,read(arg('--review')));
  mkdirSync(dirname(decisionsPath),{recursive:true});
  const tmp=decisionsPath+'.tmp-'+process.pid;
  writeFileSync(tmp,JSON.stringify(updated,null,2)+'\n',{flag:'wx'});renameSync(tmp,decisionsPath);
  console.log('Review appended. Canonical library and ledger unchanged.');
}else{
  const library=read(new URL('knowledge/research/library.json',root)),ledger=read(new URL('knowledge/research/vendor-ledger.json',root)),guide=read(new URL('knowledge/guide/guide.json',root));
  const asOf=has('--as-of')?arg('--as-of'):audit.finishedAt?.slice(0,10)||audit.startedAt?.slice(0,10);
  const out=resolve(has('--out')?arg('--out'):'research-output/knowledge-center.html');
  if(out.replace(/\\/g,'/').includes('/public/'))throw Error('Internal report must not be written to public/');
  mkdirSync(dirname(out),{recursive:true});
  writeFileSync(out,renderKnowledgeCenter({library,ledger,guide,audit,decisions:history,asOf}));
  writeFileSync(out+'.json',JSON.stringify({asOf,release:library.id,runId:audit.runId,coverage:coverage(library,ledger,guide,asOf),reviewQueue:reviewQueue(audit,history)},null,2)+'\n');
  console.log('Internal report: '+out);
}
