/* Build a paginated, selectable document from the same blueprint shown on screen. */
(function(root){
  function build(guide,asOf,privatePages){
    const b=guide.blueprint, studio=guide.practiceName||'My practice';
    const owned=guide.foundation.owned.map(x=>x.title);
    const money=guide.money.verified;
    const pending=[...money.setup.groups,...money.monthly.groups].flatMap(g=>g.lines).filter(l=>l.evidence==='needed').map(l=>l.label+' · Pending quote');
    const safety=[...guide.safety.general.items,...guide.safety.services.flatMap(s=>s.items)];
    const unresolved=[...new Map(safety.filter(s=>!s.done&&!s.skipped).map(s=>[s.id,s])).values()];
    const pages=b.sections.map((s,i)=>{
      const blocks=s.lines.map(l=>({type:'box',label:l.label,text:String(l.value)}));
      if(s.open.length)s.open.forEach(note=>blocks.push({text:note}));
      if(s.id==='money')pending.forEach(text=>blocks.push({text}));
      if(!i)owned.forEach(name=>blocks.push({text:name+' · Owned · No cost needed'}));
      return {id:'section'+i,kicker:studio,title:s.title,intro:i===0?[guide.roleWord,guide.foundation.answers.region,guide.openingDate?'Target '+guide.openingDate:'Opening date to confirm',b.asOfLabel].filter(Boolean).join(' · '):undefined,blocks};
    });
    if(Array.isArray(privatePages))pages.push(...privatePages);
    if(unresolved.length)pages.push({id:'safety',kicker:studio,title:'Service Safety',blocks:unresolved.map(s=>({type:'box',label:s.title,text:s.scope?'To confirm with state board':'To confirm'}))});
    pages.at(-1).blocks.push({type:'box',label:'About these figures',text:'Estimates reflect your selections as of '+(b.asOfLabel||asOf)+'. '+b.disclaimer});
    return root.MMPdf.buildGuide({title:studio+' · Launch Blueprint',owner:studio,documentLabel:'Launch Blueprint',footerNote:'Estimates reflect your selections as of '+b.asOfLabel+'.',pages});
  }
  root.MMBlueprintPdf={build};
  if(typeof module==='object'&&module.exports)module.exports=root.MMBlueprintPdf;
})(typeof window==='object'?window:globalThis);
