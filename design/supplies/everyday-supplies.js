/* Integration candidate; no existing engine files changed. */
(function(root){const api=(function factory(catalog,art) {
  "use strict";
  const defs=catalog.map(r=>Object.freeze({...r})); Object.freeze(defs);
  const byId=new Map(defs.map(x=>[x.id,x]));
  const array=x=>Array.isArray(x)?x:[], nameOf=x=>typeof x==="string"?x.replace(/[\u0000-\u001f\u007f]/g," ").trim().replace(/\s+/g," ").slice(0,80):"";
  const norm=x=>nameOf(x).toLowerCase().replace(/[’']/g,"").replace(/[^a-z0-9]+/g," ").trim();
  const customId=x=>typeof x==="string"&&/^sup:custom-[a-f0-9-]{16,64}$/i.test(x);
  const alias={
    "sup:disposable-headbands":["disposable headband","single use headbands"],
    "sup:facial-sponges":["facial sponge"],
    "sup:cotton-rounds":["cotton round","round cotton pads"],
    "sup:facial-tissues":["facial tissue","tissues"],
    "sup:disposable-bed-covers":["disposable bed cover","disposable bed sheets"],
    "sup:disposable-applicators":["disposable applicator","single use applicators"],
    "sup:cotton-swabs":["cotton swab","cotton tipped swabs"],
    "sup:gauze":["gauze","gauze pad"],
    "sup:surface-disinfectant":["surface disinfectants"],
    "sup:hand-soap":["hand soaps"],
    "sup:disposable-gloves":["single use gloves","examination gloves","disposable examination gloves"],
    "sup:paper-towels":["paper towel"],
    "sup:trash-bags":["trash bag","bin liners"],
    "sup:laundry-detergent":["laundry detergents"]
  };
  const genericNames=new Map();
  for(const d of defs)for(const n of [d.name,...(alias[d.id]||[])])genericNames.set(norm(n),d.id);
  function clean(raw){
    raw=raw&&typeof raw==="object"?raw:{};
    const own=[], ids=new Set(), names=new Set();
    for(const row of array(raw.own)){
      if(!row||!customId(row.id)||ids.has(row.id)||own.length>=100)continue;
      const name=nameOf(row.name), n=norm(name);
      if(!n||genericNames.has(n)||names.has(n))continue;
      ids.add(row.id);names.add(n);own.push({id:row.id,name});
    }
    const have=[...new Set(array(raw.have).filter(id=>byId.has(id)||ids.has(id)))].sort();
    const hidden=[...new Set(array(raw.hidden).filter(id=>byId.has(id)))].sort();
    return have.length||hidden.length||own.length?{have,hidden,own}:null;
  }
  function state(raw){return clean(raw)||{have:[],hidden:[],own:[]};}
  function share(raw){
    const s=state(raw);
    // Generic status IDs can travel. All custom names, their IDs and ticks stay together on her device.
    return clean({have:s.have.filter(id=>byId.has(id)),hidden:s.hidden,own:[]});
  }
  function change(raw,cmd){
    const s=state(raw);
    if(!cmd||typeof cmd!=="object")return clean(s);
    const {id,op}=cmd, known=byId.has(id)||s.own.some(x=>x.id===id);
    if(op==="have"&&known&&typeof cmd.value==="boolean"&&!s.hidden.includes(id)){
      const set=new Set(s.have);if(cmd.value)set.add(id);else set.delete(id);s.have=[...set];
    }else if(op==="hide"&&byId.has(id)&&typeof cmd.value==="boolean"){
      const set=new Set(s.hidden);if(cmd.value)set.add(id);else set.delete(id);s.hidden=[...set];
    }else if(op==="add"&&customId(id)&&!known&&s.own.length<100){
      const name=nameOf(cmd.name), n=norm(name);
      if(n&&!genericNames.has(n)&&!s.own.some(x=>norm(x.name)===n))s.own.push({id,name});
    }else if(op==="remove"&&customId(id)&&known){
      s.own=s.own.filter(x=>x.id!==id);s.have=s.have.filter(x=>x!==id);
    }
    return clean(s);
  }
  function project(raw,inventory){
    const s=state(raw), have=new Set(s.have), hidden=new Set(s.hidden), seen=new Set(), usedGeneric=new Set(), usedNames=new Set();
    const items=array(inventory&&inventory.items), selected=[];
    for(const item of items){
      if(!item||item.group!=="products"||item.optional||typeof item.id!=="string"||!item.id||seen.has(item.id))continue;
      seen.add(item.id);
      const name=nameOf(item.name)||"Opening product", n=norm(name), match=genericNames.get(n);
      if(match)usedGeneric.add(match);usedNames.add(n);
      const fixed=!!(item.provided||item.paid||item.receivedOn||["ordered","arriving_today"].includes(item.status)||["ordered","arriving_today"].includes(item.whereStatus));
      const canonical=item.id.startsWith("vision:")?item.id.slice(7):item.id;
      selected.push({id:item.id,name,category:"treatment",origin:"existing",have:!!item.hasItem,protected:fixed,action:fixed?"openingItem":"supplyTick",status:item.provided?"Suite provides":item.status==="arriving_today"?"Arriving today":item.status==="ordered"||item.whereStatus==="ordered"?"On order":item.hasItem?"In hand":"Still need",thumbnail:art[canonical]||"",record:item});
    }
    // Exact generic equivalents and custom name matches do not create extra purchases or counters.
    // Do not fuzzy-merge distinct selected catalog products, pack sizes or similar-looking SKUs.
    const suggestions=defs.filter(d=>!hidden.has(d.id)&&!usedGeneric.has(d.id)).map(d=>({...d,origin:"suggested",have:have.has(d.id),status:have.has(d.id)?"In hand":"Still need",action:"suppliesHave"}));
    const own=s.own.filter(d=>!usedNames.has(norm(d.name))).map(d=>({...d,category:"essentials",origin:"custom",have:have.has(d.id),status:have.has(d.id)?"In hand":"Still need",action:"suppliesHave",thumbnail:"/images/candle-01/illustrations/supply.webp"}));
    const rows=[...suggestions.filter(x=>x.category==="essentials"),...own,...selected,...suggestions.filter(x=>x.category==="cleaning")];
    const completed=rows.filter(x=>x.have).length;
    return {rows,hidden:defs.filter(d=>hidden.has(d.id)&&!usedGeneric.has(d.id)).map(d=>({...d,have:have.has(d.id)})),counts:{total:rows.length,have:completed,left:rows.length-completed},categories:["all","essentials","treatment","cleaning"]};
  }
  function install(G){
    G.extend({
      id:"supplies",needs:["inventory","ledger"],gives:["suppliesChecklist"],clean,share,
      read(c,g){g.suppliesChecklist=project(c.ext.supplies,G.selectInventorySummary(g));},
      commands:{updateEverydaySupplies(ctx,cmd){
        const next=change(ctx.slice,cmd);
        Object.keys(ctx.slice).forEach(k=>delete ctx.slice[k]);
        if(next)Object.assign(ctx.slice,next);
      }},
      functions:{projectEverydaySupplies:project}
    });
    return G;
  }
  return {catalog:defs,clean,share,change,project,install};
})([
  {
    "id": "sup:disposable-headbands",
    "name": "Disposable headbands",
    "category": "essentials",
    "thumbnail": "/images/industry/supplies/disposable-headbands.webp",
    "summary": "Keeps hair away from the face."
  },
  {
    "id": "sup:facial-sponges",
    "name": "Facial sponges",
    "category": "essentials",
    "thumbnail": "/images/industry/supplies/facial-sponges.webp",
    "summary": "Soft sponges for your treatment tray."
  },
  {
    "id": "sup:cotton-rounds",
    "name": "Cotton rounds",
    "category": "essentials",
    "thumbnail": "/images/industry/supplies/cotton-rounds.webp",
    "summary": "Small round cotton pads."
  },
  {
    "id": "sup:facial-tissues",
    "name": "Facial tissues",
    "category": "essentials",
    "thumbnail": "/images/items/supply-facial-tissues.svg",
    "summary": "A box of tissues for the room."
  },
  {
    "id": "sup:disposable-bed-covers",
    "name": "Disposable bed covers",
    "category": "essentials",
    "thumbnail": "/images/industry/supplies/disposable-bed-covers.webp",
    "summary": "Disposable covers for the treatment bed.",
    "note": "Set aside if your reusable linens cover your setup."
  },
  {
    "id": "sup:disposable-applicators",
    "name": "Disposable applicators",
    "category": "essentials",
    "thumbnail": "/images/industry/supplies/applicator-brushes.webp",
    "summary": "Small applicators for your treatment tray."
  },
  {
    "id": "sup:cotton-swabs",
    "name": "Cotton swabs",
    "category": "essentials",
    "thumbnail": "/images/items/supply-cotton-swabs.svg",
    "summary": "Small cotton-tipped sticks."
  },
  {
    "id": "sup:gauze",
    "name": "Gauze pads",
    "category": "essentials",
    "thumbnail": "/images/industry/supplies/gauze-pads.webp",
    "summary": "Small gauze squares for the treatment tray."
  },
  {
    "id": "sup:surface-disinfectant",
    "name": "Surface disinfectant",
    "category": "cleaning",
    "thumbnail": "/images/industry/supplies/surface-cleaning-supplies.webp",
    "summary": "A product for cleaning and disinfecting surfaces as labeled."
  },
  {
    "id": "sup:hand-soap",
    "name": "Hand soap",
    "category": "cleaning",
    "thumbnail": "/images/items/supply-hand-soap.svg",
    "summary": "Soap for the handwashing area."
  },
  {
    "id": "sup:disposable-gloves",
    "name": "Disposable gloves",
    "category": "cleaning",
    "thumbnail": "/images/industry/supplies/examination-gloves.webp",
    "summary": "Single-use gloves."
  },
  {
    "id": "sup:paper-towels",
    "name": "Paper towels",
    "category": "cleaning",
    "thumbnail": "/images/items/supply-paper-towels.svg",
    "summary": "Disposable towels for the room."
  },
  {
    "id": "sup:trash-bags",
    "name": "Trash bags",
    "category": "cleaning",
    "thumbnail": "/images/items/supply-trash-bags.svg",
    "summary": "Liners for the room's trash bin."
  },
  {
    "id": "sup:laundry-detergent",
    "name": "Laundry detergent",
    "category": "cleaning",
    "thumbnail": "/images/items/supply-laundry-detergent.svg",
    "summary": "Detergent for washable linens.",
    "note": "Set aside if laundry is provided or not part of your setup."
  }
],{
  "prod:dermaplanepro-10r": "/images/items/supply-dermaplaning-blades.svg",
  "prod:dermaplanepro-10d": "/images/items/supply-dermaplaning-blades.svg",
  "prod:skinpen-precision-kit": "/images/items/supply-treatment-kit.svg",
  "prod:skinpen-precision-case24": "/images/items/supply-treatment-kit.svg",
  "prod:skinpen-elite-kit": "/images/items/supply-treatment-kit.svg",
  "prod:candela-exceed-cartridge": "/images/items/supply-device-cartridge.svg",
  "prod:rejuvapen-iso-tips": "/images/items/supply-device-cartridge.svg",
  "prod:dermalogica-pro-pen-cartridge": "/images/items/supply-device-cartridge.svg",
  "MMV-061": "/images/items/supply-hydro-solutions.svg",
  "MMV-062": "/images/items/supply-hydro-tips.svg",
  "MMV-063": "/images/items/supply-microdermabrasion-crystals.svg"
});if(typeof module==='object'&&module.exports)module.exports=api;else root.MMEverydaySupplies=api;})(typeof globalThis==='object'?globalThis:this);
