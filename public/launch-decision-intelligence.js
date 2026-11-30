/* Medspa Milestone Engine V2 decision services. Pure, opt-in extension to MMEngine/MMEngineAdapter. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.MMDecision=api;})(typeof globalThis==='object'?globalThis:this,function decisionFactory() {
  'use strict';
  const VERSION = '2.0.0-preview.1';
  const list = x => Array.isArray(x) ? x : [];
  const copy = x => JSON.parse(JSON.stringify(x));
  const uniq = x => [...new Set(x)].sort();
  const idOk = x => typeof x === 'string' && /^[A-Za-z0-9][A-Za-z0-9:._/@-]{0,199}$/.test(x) && !['constructor','prototype','__proto__'].includes(x);
  const fail = message => { throw new Error(message); };
  function dateOk(x) {
    if (typeof x !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(x)) return false;
    const d = new Date(x+'T00:00:00Z');
    return !Number.isNaN(d.valueOf()) && d.toISOString().slice(0,10) === x;
  }
  function day(x) { if(!dateOk(x)) fail('Use a valid asOf date.'); return x; }
  function boundedText(x,max=120) {
    if(typeof x !== 'string' || !x.trim() || x.trim().length > max || /[\u0000-\u001f\u007f]/.test(x)) fail('Enter valid text.');
    return x.trim();
  }
  function money(x) {
    if(x === null || x === undefined || x === '') return null;
    if(typeof x !== 'number' || !Number.isFinite(x) || x < 0 || x > 9999999 || Math.abs(x*100-Math.round(x*100)) > 0.000001) fail('Enter a nonnegative USD amount with up to two decimals.');
    return x;
  }
  function publicLink(value) {
    if(value === null || value === undefined || value === '') return null;
    const s=boundedText(value,2048);
    // Link normalization only. This function never dereferences a URL and is
    // NOT an SSRF control for a future fetch service.
    const m=s.match(/^https:\/\/([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)(\/[^\s?#\\]*)?(?:\?[^\s#\\]*)?(?:#[^\s\\]*)?$/i);
    if(!m || !/\.[a-z]{2,63}$/i.test(m[1]) || /(?:^|\.)(localhost|local|internal|test|invalid|example)$/i.test(m[1]) || m[1].split('.').some(p=>p.length>63 || /^-|-$/.test(p))) fail('Use a public HTTPS product link without credentials or a port.');
    return 'https://'+m[1].toLowerCase()+(m[2]||'/');
  }
  function normalizeCustomProduct(raw) {
    if(!raw || !idOk(raw.id) || !idOk(raw.decisionId)) fail('A custom option needs a stable ID and decision.');
    if(raw.currency && raw.currency!=='USD') fail('Only USD is supported.');
    return {id:raw.id,decisionId:raw.decisionId,title:boundedText(raw.title),url:publicLink(raw.url),
      origin:'customer',currency:'USD',amount:money(raw.amount),basis:money(raw.amount)===null?'unknown':'her_estimate',
      evidenceStatus:'customer_reported',capabilities:[],researchStatus:'private'};
  }
  function researchSubmission(product, consent) {
    if(!consent || consent.sharePublicLink!==true || consent.confirmPublicPage!==true) return null;
    const p=normalizeCustomProduct(product);
    if(!p.url) fail('A public product link is needed.');
    if(/%|\/(?:account|login|checkout|cart|orders?|share|private|invoice|quote|token)(?:\/|$)/i.test(p.url)) fail('Do not submit account, order or private links.');
    // No user ID, title, quote, price, notes or query string leaves this boundary.
    // Pilot categories are controlled IDs, not customer-provided descriptions.
    if(!['treatment-bed','website-booking'].includes(p.decisionId)) fail('Choose a supported research category.');
    return {url:p.url,category:p.decisionId,status:'pending_review'};
  }
  function fresh(e,asOf) {
    return !!e && dateOk(e.checkedOn) && dateOk(e.reviewBy) && e.checkedOn<=asOf && e.reviewBy>=asOf &&
      typeof e.source==='string' && /^https:\/\/[^@\s/]+(?:\/[^\s]*)?$/.test(e.source);
  }
  function validateKeys(values,label) {
    if(!Array.isArray(values) || values.length>100 || values.some(x=>!idOk(x)) || new Set(values).size!==values.length) fail('Invalid '+label);
    return values.slice();
  }
  function costScenario(engine, scopes, refs, asOf, months, privateOverrides) {
    const lines=[], references=[], missing=[];
    for(const scope of scopes) {
      const rows=list(refs).filter(x=>x.key===scope.key);
      // A regular or renewal price is an explicit reference, not a quote.
      // Promotions remain visible but never silently become the baseline.
      const base=rows.filter(x=>['regular','renewal'].includes(x.basis) && x.currency==='USD' && x.kind===scope.kind && x.cadence===scope.cadence && fresh(x,asOf) && money(x.amount)!==null);
      if(base.length>1) fail('Ambiguous reference for '+scope.key+'; choose an exact plan/term.');
      for(const x of rows) {
        if(!['regular','renewal','promotion','quote_only'].includes(x.basis)) fail('Invalid market price basis.');
        if(x.currency!=='USD') fail('Unsupported reference currency.');
        money(x.amount);
        references.push({...copy(x),usableAsBaseline:base.length===1 && base[0]===x,fresh:fresh(x,asOf)});
      }
      const row=base[0];
      const override=privateOverrides.get(scope.key);
      let amount=row?row.amount:null, basis=row?'vendor_list_price':'unknown', detail=row?{source:row.source,checkedOn:row.checkedOn}:{};
      if(override) {
        const expired=override.expires && override.expires<asOf;
        amount=expired?null:override.amount;
        basis=amount===null?'unknown':override.basis;
        detail={privateEntry:true,...(override.date?{date:override.date}:{}),...(override.expires?{expires:override.expires}:{}),...(expired?{expiredPrivateQuote:true}:{})};
      }
      if(amount===null) missing.push(scope.key);
      lines.push({id:scope.key,label:scope.label,kind:scope.kind,cadence:scope.cadence,
        amount,basis,included:true,...detail,...(scope.volume===undefined?{}:{volume:scope.volume})});
    }
    const summary=engine.summarizeCosts(lines,asOf);
    const hasOpening=lines.some(x=>x.kind==='opening'), hasRecurring=lines.some(x=>x.kind==='recurring');
    const complete=lines.length>0 && (!hasOpening || summary.opening.complete) && (!hasRecurring || summary.recurring.complete);
    // Monthly equivalents are a comparison scenario, not a billing schedule.
    const known=Math.round((summary.opening.known+summary.recurring.monthly*months)*100)/100;
    return {months,known,complete,total:complete?known:null,missing:uniq(missing.concat(summary.opening.unknownIds,summary.recurring.unknownIds)),summary,references,
      note:'Known modeled costs only. Not a delivered quote, contract or payment schedule.'};
  }
  function compareOptions(engine, request) {
    if(!engine || typeof engine.summarizeCosts!=='function') fail('Load MMEngine first.');
    const asOf=day(request.asOf), months=request.months??12;
    if(!Number.isInteger(months)||months<1||months>60) fail('Choose a comparison period from 1 to 60 months.');
    const required=validateKeys(request.requiredCapabilities||[],'required capabilities');
    const preferred=validateKeys(request.preferredCapabilities||[],'preferred capabilities');
    const existing=validateKeys(request.confirmedExistingCapabilities||[],'existing capabilities');
    const options=list(request.options), scopes=list(request.costScopes);
    if(options.length<2||options.length>12||options.some(o=>!o||!idOk(o.id))||new Set(options.map(o=>o.id)).size!==options.length) fail('Compare 2 to 12 distinct options.');
    if(scopes.length>30||scopes.some(s=>!s||!idOk(s.key)||typeof s.label!=='string'||!['opening','recurring'].includes(s.kind)||!['one_time','monthly','quarterly','annual','per_use','per_renewal'].includes(s.cadence))||new Set(scopes.map(s=>s.key)).size!==scopes.length) fail('Invalid comparison cost scopes.');
    const privateCosts=new Map();
    for(const x of list(request.privateCostOverrides)) {
      if(!x||!options.some(o=>o.id===x.optionId)||!scopes.some(scope=>scope.key===x.key)||!['quote','her_estimate','unknown'].includes(x.basis)) fail('Invalid private comparison amount.');
      const amount=money(x.amount);
      if((amount===null)!==(x.basis==='unknown')) fail('Choose the correct amount type.');
      if(x.basis==='quote'&&(!dateOk(x.date)||x.date>asOf)) fail('A quote needs a valid received date.');
      if(x.date!==undefined&&(!dateOk(x.date)||x.date>asOf)) fail('Invalid comparison amount date.');
      if(x.expires!==undefined&&(!dateOk(x.expires)||(x.date&&x.expires<x.date))) fail('Invalid quote expiry.');
      const rows=privateCosts.get(x.optionId)||new Map();
      if(rows.has(x.key)) fail('Choose one private amount per cost component.');
      rows.set(x.key,{amount,basis:x.basis,date:x.date,expires:x.expires});
      privateCosts.set(x.optionId,rows);
    }
    const results=options.map(o=>{
      const title=boundedText(o.title);
      const caps=new Map();
      for(const c of list(o.capabilities)) {
        if(!c||!idOk(c.id)||!['included','not_included','unknown'].includes(c.status)||caps.has(c.id)) fail('Invalid or duplicate capability.');
        // A private submission cannot create verified claims about a vendor.
        caps.set(c.id,o.origin!=='customer'&&fresh(c,asOf)?c.status:'unknown');
      }
      const openRequired=required.filter(id=>!existing.includes(id));
      const missing=openRequired.filter(id=>caps.get(id)==='not_included');
      const unknown=openRequired.filter(id=>!caps.has(id)||caps.get(id)==='unknown');
      const covered=openRequired.filter(id=>caps.get(id)==='included');
      const preferredMatches=preferred.filter(id=>!existing.includes(id)&&caps.get(id)==='included');
      const preferredUnknown=preferred.filter(id=>!existing.includes(id)&&(!caps.has(id)||caps.get(id)==='unknown'));
      const overlap=existing.filter(id=>caps.get(id)==='included');
      const editorial=list(o.tradeoffs).filter(t=>t&&['advantage','consideration'].includes(t.type)&&fresh(t,asOf)&&typeof t.text==='string').map(t=>({type:t.type,text:t.text,source:t.source,checkedOn:t.checkedOn,interpretation:true}));
      const fit=missing.length?'missing_required':unknown.length?'needs_confirmation':'meets_modeled_needs';
      return {id:o.id,title,origin:o.origin==='customer'?'customer':'research',fit,covered,missingRequired:missing,unknownRequired:unknown,preferredMatches,preferredUnknown,overlap,
        pros:editorial.filter(t=>t.type==='advantage'),cons:editorial.filter(t=>t.type==='consideration'),
        questions:uniq(unknown.map(id=>'Confirm '+id).concat(overlap.map(id=>'Check whether '+id+' is already covered by your existing tool.'))),
        costs:costScenario(engine,scopes,o.origin==='customer'?[]:o.priceReferences,asOf,months,privateCosts.get(o.id)||new Map())};
    });
    let recommendation=null, reason='Review the trade-offs and outstanding information before deciding.';
    const eligible=results.filter(x=>x.fit==='meets_modeled_needs');
    // An unknown alternative is not a worse alternative. Do not name a winner
    // on an incomplete required-capability or cost comparison.
    if(request.priority==='cost' && eligible.length>=2 && results.every(x=>x.fit!=='needs_confirmation') && eligible.every(x=>x.costs.complete)) {
      const ranked=eligible.slice().sort((a,b)=>a.costs.total-b.costs.total);
      if(ranked[0].costs.total<ranked[1].costs.total) {recommendation=ranked[0].id;reason='Lowest modeled total over the selected period using current reference prices and any private estimates or quotes. Confirm the full cost before committing.';}
    } else if(request.priority==='preferences' && preferred.length && eligible.length>=2 && results.every(x=>x.fit!=='needs_confirmation') && eligible.every(x=>!x.preferredUnknown.length)) {
      const ranked=eligible.slice().sort((a,b)=>b.preferredMatches.length-a.preferredMatches.length);
      if(ranked[0].preferredMatches.length>ranked[1].preferredMatches.length) {recommendation=ranked[0].id;reason='Matches more of your stated preferences among the options meeting the modeled requirements.';}
    }
    if(!required.length) { recommendation=null;reason='Confirm what you need before choosing an option.'; }
    if(required.every(id=>existing.includes(id))&&required.length) { recommendation=null;reason='Your confirmed existing tools already cover these requirements. Check whether another purchase is necessary.'; }
    return {version:VERSION,asOf,months,required,preferred,alreadyCovered:required.filter(id=>existing.includes(id)),options:results,recommendation,reason,
      note:'Business preparation only. Fit is limited to the modeled requirements; it is not regulatory or clinical approval.'};
  }
  function purchasingQueue(plan,snapshot,profile={}) {
    const records=new Map(list(snapshot?.records).filter(r=>r.status==='published').map(r=>[r.id,r]));
    const dreamer=profile.stage==='exploring';
    const simple=new Set(['eq:linens','eq:towels','eq:headbands','eq:blankets','eq:laundry-hamper','eq:bowls-brushes','eq:disposables']);
    const groups={alreadyHave:[],review:[],compare:[],planned:[],buyWhenConvenient:[],later:[]};
    for(const item of list(plan?.items)) {
      if(item.kind!=='equipment') continue;
      const r=records.get(item.ref?.id), b=r?.body||{};
      let group, explanation;
      const hasAsset=!!item.assetId||item.owned===true;
      const asset=list(profile.assets).find(a=>a.id===item.assetId);
      if(asset?.status==='ordered') {group='review';explanation='Ordered, not yet received. Track delivery and suitability.';}
      else if(hasAsset&&item.owned===true&&!item.attention?.reviewNeeded) {group='alreadyHave';explanation='Recognized existing equipment. Suitability and running costs remain separate.';}
      else if(item.progress==='skipped'||item.status==='not_applicable'||b.tier==='upgrade') {group='later';explanation='Not in the current purchasing priority.';}
      else if(item.attention?.reviewNeeded) {group='review';explanation='Something changed. Review the existing decision before spending.';}
      else if(dreamer||item.status==='later') {group='later';explanation='Research now if useful; avoid premature commitments.';}
      else if(simple.has(item.ref?.id)) {group='buyWhenConvenient';explanation='Keep this in your room collection. Review availability before offering the associated services.';}
      else if(b.category==='device'||b.tier==='launch_essential'||item.attention?.highWarning) {group='compare';explanation='Review fit, cost and outstanding requirements before committing.';}
      else {group='planned';explanation='Compare practical options when the room and services are known.';}
      groups[group].push({key:item.key,title:item.title,reason:explanation,openConfirmations:list(item.openConfirmations).slice(),unmetDependencies:list(item.unmetDependencies).slice(),
        currentlySatisfied:item.currentlySatisfied===true,requiresReview:!!item.attention?.reviewNeeded});
    }
    return {version:VERSION,stage:profile.stage||'unknown',groups,note:'Purchasing priority does not waive required checks or authorize opening.'};
  }
  function comparePlanImpact(before,after) {
    if(!before?.costs?.opening||!after?.costs?.opening||!before.costs.recurring||!after.costs.recurring) fail('Use canonical plans.');
    function delta(a,b,key) {
      const old=a[key], next=b[key];
      if(!Number.isFinite(old)||!Number.isFinite(next)) fail('Invalid canonical totals.');
      return {beforeKnown:old,afterKnown:next,knownDelta:Math.round((next-old)*100)/100,beforeUnknown:a.unknown,afterUnknown:b.unknown,
        complete:a.complete===true&&b.complete===true};
    }
    return {opening:delta(before.costs.opening,after.costs.opening,'known'),recurring:delta(before.costs.recurring,after.costs.recurring,'monthly'),
      beforeHash:before.hash,afterHash:after.hash,note:'Changes to known modeled amounts only. A partial total is not a full budget or a savings guarantee.'};
  }
  function previewCostChoice(adapter,snapshot,choice,asOf) {
    if(!adapter||typeof adapter.buildSnapshot!=='function') fail('Load MMEngineAdapter first.');
    day(asOf);
    const before=adapter.buildSnapshot(snapshot,{asOf});
    if(!choice||choice.expectedPlanHash!==before.hash) fail('Your plan changed. Review the current amounts before saving.');
    const base=list(before.costs.lines).find(x=>x.id===choice.baseLineId&&x.included===true);
    if(!base||base.id.startsWith('coverage:')||base.id.startsWith('unselected:')) fail('Choose a current expense or resolve its outstanding comparison first.');
    if(base.basis==='actual'||base.committed||base.obligation) fail('Review the recorded purchase or obligation before replacing it.');
    if(!idOk(choice.id)||!choice.id.startsWith('expense:')||!idOk(base.slot)||list(before.costs.lines).some(x=>x.id===choice.id)) fail('A new unique expense ID is required.');
    if(!['quote','her_estimate','unknown'].includes(choice.basis)) fail('Record actual purchases in the existing purchase workflow.');
    const amount=money(choice.amount);
    if((amount===null)!==(choice.basis==='unknown')) fail('Choose the correct amount type.');
    if(choice.basis==='quote'&&(!dateOk(choice.date)||choice.date>asOf)) fail('A quote needs a valid received date.');
    if(choice.expires!==undefined&&(!dateOk(choice.expires)||choice.expires<asOf||(choice.date&&choice.expires<choice.date))) fail('Quote expired or invalid.');
    const proposed=copy(snapshot);
    proposed.work=proposed.work||{};
    const w=proposed.work;
    const saved=w.engine||{v:1,migrated:false,items:{},confirmations:{},costLines:[],costComparisons:{},acknowledgements:[]};
    saved.costLines=list(saved.costLines);saved.costComparisons=saved.costComparisons||{};
    if(saved.costLines.length>=120) fail('The current saved-plan expense limit has been reached.');
    const line={id:choice.id,slot:base.slot,label:boundedText(choice.label),amount,kind:base.kind,cadence:base.cadence,
      basis:choice.basis,active:true,selected:true,...(base.itemKey?{itemKey:base.itemKey}:{}),
      ...(choice.date?{date:day(choice.date)}:{}),...(choice.expires?{expires:choice.expires}:{})};
    // Existing quote lines are retained. A generated placeholder needs only a
    // matching slot/item; the canonical assembler suppresses it.
    const generated=base.id.startsWith('slot:');
    if(!generated) {
      const group=base.comparisonKey||'compare:'+base.id;
      if(!idOk(group)) fail('Invalid comparison group.');
      const existing=saved.costComparisons[group];
      if(existing&&existing.selectedId!==base.id) fail('The current selected amount changed.');
      const groupLines=list(before.costs.lines).filter(x=>x.comparisonKey===group);
      if(groupLines.some(x=>x.basis==='actual'||x.committed||x.obligation)) fail('Review commitments before changing this comparison.');
      saved.costComparisons[group]={baseId:existing?.baseId||base.id,selectedId:line.id};
      line.comparisonKey=group;
    }
    if(base.slot==='slot:software'&&base.kind==='recurring') {
      if(choice.softwareCoverage!=='additional'&&choice.softwareCoverage!=='included'&&choice.softwareCoverage!=='unsure') fail('Confirm software overlap before comparing.');
      line.softwareCoverage=choice.softwareCoverage;line.softwareBasis=w.softwareMode==='itemized'?'itemized':'aggregate';
    }
    // Do not silently change units or treat a per-use estimate as a flat monthly bill.
    if(base.cadence==='per_use') {
      if(!Number.isFinite(choice.volume)||choice.volume<0||choice.volume>100000) fail('Enter the expected monthly usage.');
      line.volume=choice.volume;
    }
    if(base.quantity!==undefined&&base.quantity!==1&&base.quantity!==null) fail('Review quantity-based costs using the existing cost editor.');
    saved.costLines.push(line);w.engine=saved;
    const after=adapter.buildSnapshot(proposed,{asOf,previous:before});
    const selected=list(after.costs.lines).find(x=>x.id===line.id);
    if(!selected||selected.included!==true||list(after.costs.lines).some(x=>x.id===base.id&&x.included===true)) fail('The canonical engine could not safely replace this cost. Review it in Costs.');
    return {version:VERSION,proposedSnapshot:proposed,beforeHash:before.hash,afterHash:after.hash,impact:comparePlanImpact(before,after),selected:copy(selected),requiresConfirmation:true};
  }
  function normalizeCustomProducts(rows, costLines=[]) {
    if(!Array.isArray(rows)||rows.length>30) fail('The saved-plan custom product limit is 30.');
    const ids=new Set();
    return rows.map(raw=>{
      const p=normalizeCustomProduct(raw);
      if(ids.has(p.id)) fail('Duplicate custom product ID.');
      ids.add(p.id);
      if(raw.costLineId!==undefined&&raw.costLineId!==null) {
        if(!idOk(raw.costLineId)||!list(costLines).some(line=>line.id===raw.costLineId)) fail('Review the linked expense before saving this product.');
        p.costLineId=raw.costLineId;
      }
      return p;
    });
  }
  function addCustomProduct(snapshot,raw,costLineId) {
    const proposed=copy(snapshot);
    proposed.work=proposed.work||{};
    const engine=proposed.work.engine||{v:1,migrated:false,items:{},confirmations:{},costLines:[],costComparisons:{},acknowledgements:[]};
    const saved=normalizeCustomProducts(engine.customProducts||[],engine.costLines||[]);
    const p=normalizeCustomProduct(raw);
    if(saved.some(x=>x.id===p.id)) fail('This product already exists. Review its linked cost before changing it.');
    if(costLineId!==undefined) p.costLineId=costLineId;
    engine.customProducts=normalizeCustomProducts(saved.concat(p),engine.costLines||[]);
    proposed.work.engine=engine;
    return proposed;
  }
  function previewCustomProductChoice(adapter,snapshot,request,asOf) {
    const p=normalizeCustomProduct(request.product);
    const preview=previewCostChoice(adapter,snapshot,{
      expectedPlanHash:request.expectedPlanHash,baseLineId:request.baseLineId,id:request.costLineId,
      label:p.title,amount:p.amount,basis:p.basis,softwareCoverage:request.softwareCoverage,volume:request.volume
    },asOf);
    const proposed=addCustomProduct(preview.proposedSnapshot,p,preview.selected.id);
    const after=adapter.buildSnapshot(proposed,{asOf});
    // Metadata is private and does not create another expense.
    if(after.hash!==preview.afterHash) fail('Custom metadata unexpectedly changed the canonical plan.');
    return {...preview,proposedSnapshot:proposed,product:p};
  }
  function compareCatalog(engine,catalog,request) {
    if(!catalog||catalog.schemaVersion!=='2.0-draft'||!Array.isArray(catalog.decisions)) fail('Load the reviewed decision catalog.');
    const d=catalog.decisions.find(x=>x.id===request.decisionId);
    if(!d) fail('Unknown decision.');
    const goals=d.goals||{};
    const goal=request.goal||'balanced';
    if(!Object.prototype.hasOwnProperty.call(goals,goal)) fail('Unknown decision goal.');
    const privateOptions=list(request.customOptions).map(p=>{
      const c=normalizeCustomProduct(p);
      if(c.decisionId!==d.id) fail('This custom product belongs to a different decision.');
      return c;
    });
    const profile=request.profile||{};
    const existing=uniq(list(profile.subscriptions).flatMap(s=>list(s.confirmedCaps)));
    const required=uniq(list(d.requiredCapabilities).concat(list(request.additionalRequiredCapabilities)));
    const result=compareOptions(engine,{asOf:request.asOf,months:request.months,
      requiredCapabilities:required,preferredCapabilities:list(goals[goal].preferredCapabilities),
      confirmedExistingCapabilities:existing,priority:goals[goal].priority,
      options:list(d.options).concat(privateOptions),costScopes:d.costScopes,
      privateCostOverrides:request.privateCostOverrides});
    return {...result,decisionId:d.id,catalogId:catalog.id,goal,scopeNote:d.scopeNote,catalogStatus:catalog.status};
  }
  return {VERSION,compareOptions,compareCatalog,purchasingQueue,normalizeCustomProduct,normalizeCustomProducts,addCustomProduct,previewCustomProductChoice,researchSubmission,comparePlanImpact,previewCostChoice};
});
