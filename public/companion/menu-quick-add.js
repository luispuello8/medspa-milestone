/* The drawer keeps only unsaved choices. My Menu and My Vision read the same offering IDs. */
(function (root) {
  'use strict';

  // These are names for editable add-ons. Prices and products come from the founder's plan.
  const facialExtras = [
    {name:'LED Light', resource:'device', art:'led', matches:item => item.need === 'led'},
    {name:'Hydrojelly Mask', resource:'product', art:'mask', matches:item => /hydro.?jelly/i.test(item.name)},
    {name:'Lip & Eye Upgrade', resource:'product', art:'serum', matches:item => /\b(lip|eye)\b/i.test(item.name)},
    {name:'Neck & Chest', resource:'product', art:'moisturiser', matches:item => /neck|chest|décollet/i.test(item.name)}
  ];
  const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const productLabel = item => [item.brandName, item.name].filter(Boolean).join(' · ');
  const familyOrder = new Map(['skin','peels','micro','inject','devices','body'].map((id,index)=>[id,index]));
  // One name per family, the same as Services and My Menu's pills (Build 174: the sheet had its own three names).
  const familyName = service => service.name;
  const ownProduct = 'own-product';

  function extraEditor(host, c, family, spec, initial, onSelect, onRemove) {
    const saved = host.guide().vision.collection.byService[family.id]?.items || [];
    const catalog = host.discover({service:family.id, approaches:family.approaches.available.map(a => a.id)}).items;
    const options = new Map();
    for (const item of [...saved, ...catalog]) {
      if (!options.has(item.id) && !item.unavailable && !item.outOfView &&
          (spec.matches(item) || initial.uses.includes(item.id))) options.set(item.id, item);
    }
    const inVision = new Set(saved.map(item => item.id));
    const choices = [...options.values()].sort((a,b) => Number(inVision.has(b.id)) - Number(inVision.has(a.id)));
    let selected = initial.own ? ownProduct : initial.uses[0] || '';
    const e = c.e, resource = spec.resource || 'product';
    const productRows = choices.map((item,index) => '<label class="mq-product" data-option="'+index+'"><span>'+
      (item.brandName?'<small>'+e(item.brandName)+'</small>':'')+'<strong>'+e(item.name)+'</strong>'+
      (inVision.has(item.id)?'<small>From Services</small>':'')+'</span><input type="radio" name="product" value="'+e(item.id)+'"></label>').join('');
    const sheet = host.openSheet('Add-on details',
      '<form class="md-form tm-inline-form md-add mq-detail"><header><div><small>'+e(familyName(family))+' · Add-on</small><h2>'+e(spec.name)+'</h2></div>'+c.menuClose()+'</header>'+
      '<label>Menu name<input name="name" maxlength="60" required value="'+e(initial.name)+'"></label>'+
      '<fieldset class="mq-products"><legend>Linked '+resource+'</legend>'+
      (choices.length>4?'<label>Find a '+resource+'<input type="search" name="search"></label>':'')+productRows+
      (choices.length>4?'<button type="button" class="mmv-text" data-more-products>See all '+choices.length+'</button>':'')+
      (!choices.length?'<p>No matching '+resource+' in your saved choices or the catalog.</p>':'')+
      (resource==='product'?'<label class="mq-product">Add my own product<input type="radio" name="product" value="'+ownProduct+'"></label>':'')+
      '<label class="mq-product">Choose later<input type="radio" name="product" value=""></label></fieldset>'+
      '<label data-own hidden>Product name<input name="own" maxlength="60" value="'+e(initial.own || '')+'"></label>'+
      '<div class="tm-terms"><label>Add-on price ($)<input name="amount" type="number" step=".01" min="0" max="10000000" required inputmode="decimal" value="'+e(initial.amount)+'"></label>'+
      '<label>Added time (min)<input name="minutes" type="number" step="1" min="0" max="600" inputmode="numeric" value="'+e(initial.minutes)+'"></label></div>'+
      '<div class="mq-times" role="group" aria-label="Added time"><button type="button" data-min="0">During visit</button><button type="button" data-min="10">+10 min</button><button type="button" data-min="15">+15 min</button></div>'+
      (onRemove?'<button type="button" class="mmv-text" data-remove>'+(initial.id?'Remove from My Menu':'Remove from selection')+'</button>':'')+
      '<footer><button class="tm-quick-add" type="submit">'+(initial.id?'Save changes':onRemove?'Update selection':'Select add-on')+'</button></footer></form>', true);
    const form = sheet.querySelector('form'), fields = form.elements;
    let expanded = false;
    function filterProducts() {
      const query = fields.search?.value.trim().toLowerCase() || '';
      for (const el of form.querySelectorAll('[data-option]')) {
        const i = Number(el.dataset.option), item = choices[i];
        el.hidden = !(query ? productLabel(item).toLowerCase().includes(query) : expanded || i < 4 || item.id === selected);
      }
      const more=form.querySelector('[data-more-products]');
      if (more) { more.hidden=Boolean(query); more.textContent=expanded?'Show fewer':'See all '+choices.length; more.setAttribute('aria-expanded', String(expanded)); }
    }
    function sync() {
      for (const radio of form.querySelectorAll('[name=product]')) radio.checked = radio.value === selected;
      const own = selected === ownProduct;
      form.querySelector('[data-own]').hidden = !own;
      fields.own.required = own;
      fields.own.disabled = !own;
      for (const b of form.querySelectorAll('[data-min]')) b.setAttribute('aria-pressed', String(b.dataset.min === fields.minutes.value));
    }
    form.oninput = event => {
      if (event.target.name === 'search') { filterProducts(); return; }
      if (event.target.name === 'product') selected = event.target.value;
      sync();
    };
    form.onclick = event => {
      const b = event.target.closest('button');
      if (b?.hasAttribute('data-more-products')) { expanded=!expanded; filterProducts(); }
      if (b?.hasAttribute('data-min')) { fields.minutes.value = b.dataset.min; sync(); }
      if (b?.hasAttribute('data-remove')) host.closeThen(sheet, onRemove);
    };
    form.onsubmit = event => {
      event.preventDefault();
      const name = fields.name.value.trim(), own = fields.own.disabled ? '' : fields.own.value.trim();
      if (!name || (!fields.own.disabled && !own)) { (name ? fields.own : fields.name).focus(); return; }
      const product = options.get(selected);
      const row = {...initial, name, amount:fields.amount.value, minutes:fields.minutes.value,
        uses:product ? [product.id] : [], own, productLabel:product ? productLabel(product) : own};
      host.closeThen(sheet, () => onSelect(row));
    };
    filterProducts(); sync();
  }

  function linkExtra(host, plan, id, row, day) {
    const {G, knowledge} = host;
    let item = row.uses[0];
    if (row.own) {
      const prior = Object.keys(plan.collect);
      item = prior.find(key => {
        const saved = plan.collect[key];
        return saved.service === row.service && saved.name && sameName(saved.name,row.own);
      });
      if (!item) {
        plan = G.collect(plan,knowledge,'my:',{name:row.own,service:row.service,state:'interested'},day);
        item = Object.keys(plan.collect).find(key=>!prior.includes(key));
        if (!item) return null;
      }
    }
    if (!item) return plan;
    plan = G.useInOffering(plan,knowledge,id,item,{},day);
    return plan.offerings.find(o=>o.id===id)?.uses?.includes(item) ? plan : null;
  }

  // Older offers may have several linked products or upgrades. Their detailed editor preserves every link.
  function editSavedExtra(host, c, vision, offer, onSave) {
    if (!offer || offer.kind!=='enhancement' || offer.uses.length>1 || offer.missing || offer.status!=='ready' ||
        offer.uses.some(r=>r.role==='optional') || offer.customExtras?.length || offer.seriesVisits) return false;
    const family = vision.services.find(s=>s.id===offer.service && s.inVision);
    if (!family || !host.canWrite()) return false;
    const snapshot=JSON.stringify(host.offeringState(offer.id));
    const current=()=>host.canWrite() && JSON.stringify(host.offeringState(offer.id))===snapshot;
    const device=offer.uses.some(i=>i.kind==='system');
    const spec=(family.id==='skin' && facialExtras.find(x=>sameName(x.name,offer.label))) ||
      {name:offer.label,resource:device?'device':'product',matches:item=>(item.kind==='system')===device};
    const initial={id:offer.id,service:family.id,name:offer.label,amount:offer.amount??'',minutes:offer.minutes??'',
      uses:offer.uses.map(i=>i.id),own:'',spec};
    extraEditor(host,c,family,spec,initial,row=>{
      if (!current()) { host.toast('Your menu changed. Reopen this add-on.'); return; }
      const day=host.today();
      let saved=false;
      host.change(original=>{
        const patch={id:offer.id,name:row.name,amount:Number(row.amount),minutes:row.minutes===''?null:Number(row.minutes),uses:[]};
        const next=host.G.setOffering(original,host.knowledge,patch,day);
        const linked=linkExtra(host,next,offer.id,row,day);
        saved=Boolean(linked);
        return linked || original;
      },true);
      if (saved) onSave();
      else host.toast('The linked product or device could not be saved.');
    },()=>host.confirmSheet({kicker:'My Menu',title:'Remove '+offer.label+'?',message:'It will also leave your menu summary in My Vision. Your saved products stay in your collection.',
      acceptLabel:'Remove add-on',cancelLabel:'Keep add-on'},accepted=>{
      if (!accepted || !current()) return;
      host.change(plan=>host.G.removeOffering(plan,offer.id,host.today()),true);onSave();
    }));
    return true;
  }

  // The add-on ideas for one family: the facial set, then the engine's ready ideas that the set does not already cover.
  function extrasFor(host, family, items) {
    const ideas = family.inVision ? host.menuSuggestions(family.id, true) : [];
    const extras = family.id === 'skin' ? [...facialExtras] : [];
    for (const idea of ideas.filter(x => x.kind === 'enhancement' && !x.missing.length)) {
      if (extras.some(spec => idea.uses.some(ref => items.some(i => i.id === ref.id && spec.matches(i))))) continue;
      const ids = new Set(idea.uses.map(r => r.id));
      extras.push({name:idea.name, resource:'product', matches:item => ids.has(item.id)});
    }
    return extras;
  }
  const usable = (vision, id) => (vision.collection.byService[id]?.items || []).filter(i => !i.unavailable && !i.outOfView);

  // Saves draft rows (treatments or add-ons) in one change. `known` is the vision the sheet opened on: if her services
  // changed since, nothing is saved. Returns the new offering ids, or why nothing was saved.
  function saveRows(host, draft, known) {
    const current = host.guide().vision, day = host.today(), G = host.G, K = host.knowledge;
    const ids = [];
    let failure = '';
    host.change(original => {
      let plan = original;
      for (const row of draft) {
        const service = known.services.find(s => s.id === row.service), fresh = current.services.find(s => s.id === row.service);
        if (!service || !fresh || fresh.inVision !== service.inVision) { failure = 'Your service choices changed. Reopen the drawer.'; break; }
        if (!fresh.inVision) plan = G.setIntent(plan,K,service.id,'open',day);
        if ((plan.offerings || []).some(o=>o.service===service.id && o.kind===row.kind && (row.visit && row.visit===o.visit || sameName(o.name||'',row.name)))) {
          failure = row.name+' is already on your menu.'; break;
        }
        const patch = {service:row.service,kind:row.kind,visit:row.visit,name:row.name.trim(),amount:Number(row.amount),
          minutes:row.minutes===''||row.minutes==null?null:Number(row.minutes),approaches:fresh.approaches.chosen,status:'ready',uses:row.kind==='treatment'?row.uses:[]};
        const before = (plan.offerings || []).length;
        plan = G.setOffering(plan,K,patch,day);
        if (plan.offerings.length!==before+1) { failure='Your menu holds up to 24 items. Remove an item or reduce this selection.'; break; }
        const id = plan.offerings[before].id;
        if (row.kind==='enhancement') {
          const linked = linkExtra(host,plan,id,row,day);
          if (!linked) { failure='A linked product or device could not be saved. Review the selection.'; break; }
          plan = linked;
        } else if (row.uses.some(item=>!(plan.offerings[before].uses||[]).includes(item))) {
          failure='A linked product or device is unavailable. Review the selection.'; break;
        }
        ids.push(id);
      }
      return failure ? original : plan;
    },true);
    return {ids: failure ? [] : ids, failure};
  }

  const PRICE_STEPS = [125,150,175,200,225], TIME_STEPS = [45,60,75,90];
  // Price chips step by $25 around the published price for this kind of visit when there is one, and that price is
  // always one of them (it takes the place of the nearest step).
  function priceSteps(suggested) {
    if (!(suggested > 0)) return PRICE_STEPS;
    const steps = [-50,-25,0,25,50].map(d => Math.max(75, Math.round(suggested / 25) * 25) + d);
    if (!steps.includes(suggested)) steps[steps.reduce((best, s, i) => Math.abs(s - suggested) < Math.abs(steps[best] - suggested) ? i : best, 0)] = suggested;
    return steps;
  }
  const timeSteps = minutes => minutes > 0 && !TIME_STEPS.includes(minutes) ? [...TIME_STEPS, minutes].sort((a,b) => a-b) : TIME_STEPS;
  const dollars = n => '$' + Number(n).toLocaleString('en-US', {maximumFractionDigits: 2});
  const pencil = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';

  // Build 166, the founder's "Tap, Tap, Price, Voilà": one treatment at a time. She picks it (the picker folds to one
  // line), taps what is in it (nothing starts ticked), sets a price and time, and the one button says what it will add.
  function openTreatment(host, c, vision, first, onSave) {
    const e = c.e, guide = host.guide();
    const families = [...vision.services].sort((a,b) => (familyOrder.get(a.id) ?? familyOrder.size) - (familyOrder.get(b.id) ?? familyOrder.size));
    const group = id => vision.services.find(s => s.id === id);
    // timeAsked: the button has taken her to the time once; a second tap adds the treatment without one (her choice).
    let family = first, showAll = false, draft = null, picking = true, timeAsked = false;
    const title = 'Add a service';
    const sheet = host.openSheet(title,
      '<form class="md-form tm-inline-form md-add mq-batch mq-one" novalidate><header><div><small data-eyebrow></small><h2>'+title+'</h2></div>'+c.menuClose()+'</header>'+
      '<div class="mq-pick"><section class="md-families"><p class="md-label">Service family</p><div class="mq-family"><div data-category-filter class="mq-rail" role="group" aria-label="Service families"></div>'+
      '<button type="button" data-filter-families aria-expanded="false">Filter</button></div><div class="mq-filter-list" hidden></div></section>'+
      '<section class="md-quick"><p class="md-label">Pick a treatment</p><div class="md-names" lang="en"></div><button type="button" class="mmv-text" data-more></button>'+
      '<button type="button" class="mmv-text" data-custom>+ My own treatment</button></section></div>'+
      '<div class="mq-picked" hidden><span><i data-picked-pic aria-hidden="true"></i><b aria-hidden="true">✓</b> <span data-picked></span></span><button type="button" class="mmv-text" data-change>Change</button></div>'+
      '<section class="mq-draft" hidden aria-label="Your treatment">'+
      '<label class="mq-name"><input name="name" maxlength="60" aria-label="Treatment name" placeholder="Name your treatment">'+pencil+'</label>'+
      '<div class="mq-part mq-what"><div class="mq-part-head"><div><h3 tabindex="-1">1. What’s in this treatment?</h3><small>Tap what you use from Services</small></div><span class="mq-count" data-count aria-live="polite"></span></div><div data-uses></div></div>'+
      '<div class="mq-part mq-price"><div class="mq-part-head"><h3 data-price-title></h3><span class="mq-next" hidden>Next: tap a price</span></div>'+
      '<div class="mq-boxes"><label><span>Price per visit</span><span class="mq-box"><b aria-hidden="true">$</b><input name="amount" type="number" min="1" max="10000000" step=".01" inputmode="decimal"></span></label>'+
      '<label><span>Time</span><span class="mq-box"><input name="minutes" type="number" min="5" max="600" step="1" inputmode="numeric"><b aria-hidden="true">min</b></span></label></div>'+
      '<div class="mq-chips" role="group" aria-label="Quick prices" data-prices></div><div class="mq-chips is-time" role="group" aria-label="Quick times" data-times></div>'+
      '<div data-evidence></div><p class="md-net" data-net hidden></p></div></section>'+
      '<p data-family-note hidden></p><footer><button class="tm-quick-add" type="submit"></button></footer></form>', true);
    const form = sheet.querySelector('form'), box = sel => form.querySelector(sel), field = name => form.elements.namedItem(name);
    const savedOffer = (visit, name) => vision.offerings.find(o => o.service === family.id && o.kind === 'treatment' && (visit ? o.visit === visit : sameName(o.label, name)));
    /* Build 227: a treatment marked quick:false in the library stays out of Quick add unless she already chose it. */
    const quickOf = s => s.treatments.filter(t => t.quick !== false || t.selected);
    const presetsOf = s => s.treatments.length ? quickOf(s).sort((a,b) => Number(b.selected) - Number(a.selected)) : [s];
    const ready = () => Boolean(draft && draft.name.trim() && draft.amount !== '' && Number(draft.amount) > 0);
    // Build 174: a treatment without a visit time is not counted in Money, so the button asks for it like the price.
    const needsTime = () => ready() && !(Number(draft.minutes) > 0);

    function renderFamily() {
      box('[data-eyebrow]').textContent = 'My Menu · '+familyName(family);
      const pill = (s, attr) => '<button type="button" '+attr+'="'+e(s.id)+'" class="'+(s.inVision?'':'is-new')+'" aria-pressed="'+(s.id===family.id)+'">'+(s.inVision?'':'+ ')+e(familyName(s))+'</button>';
      box('.mq-rail').innerHTML = pill(family,'data-family');
      box('.mq-filter-list').innerHTML = families.map(s => pill(s,'data-filter-family')).join('')+(vision.offerings.some(o=>o.kind==='treatment' && o.status==='ready')?'<button type="button" data-package>Packages</button>':'');
      const note = box('[data-family-note]');
      note.hidden = family.inVision;
      note.textContent = family.inVision ? '' : familyName(family)+' joins your vision as Opening when you save a menu item in this family.';
      /* Build 236 (the founder: "services always has thing auto selected for me", "if i finish a service it should reset"):
         the sheet opens clean. Only the treatment she is on right now is drawn as picked. One already on her menu is not; it
         follows the ones she can still add, with a quiet "On your menu". A tap on it still asks before taking it off. */
      const onMenu = t => savedOffer(t === family ? '' : t.id, t.name);
      const all = presetsOf(family), presets = [...all.filter(t => !onMenu(t)), ...all.filter(onMenu)];
      box('.md-names').innerHTML = (showAll ? presets : presets.slice(0, 6)).map(t => {
        const saved = onMenu(t);
        const name = e(t.name).replace(/^(Hydro|Micro|Electro|Radio|Photo|Cryo)(?=[a-z]{6,})/,'$1&shy;');
        return '<button type="button" data-name="'+e(t.name)+'" data-visit="'+e(t.id)+'" aria-pressed="'+Boolean(!saved && draft && draft.service === family.id && draft.preset === t)+'"'+(saved?' data-saved="'+e(saved.id)+'" aria-label="'+e(t.name+', on your menu')+'"':'')+'><i>'+c.pic(t)+'</i><span>'+name+(saved?'<small>On your menu</small>':'')+'</span></button>';
      }).join('');
      box('[data-more]').hidden = presets.length <= 6;
      box('[data-more]').textContent = showAll ? 'Show fewer treatments' : 'See all '+presets.length+' treatments';
      box('[data-more]').setAttribute('aria-expanded',String(showAll));
    }
    function newTreatment(preset) {
      const row = {service:family.id, kind:'treatment', name:'', amount:'', minutes:'', visit:'', uses:[], own:'', preset, example:null};
      if (!preset) return row;
      row.name = preset.name;
      row.visit = preset === family ? '' : preset.id;
      if (preset.price?.amount != null) row.amount = String(preset.price.amount);   // her own saved price, never a suggestion
      if (preset.price?.minutes != null) row.minutes = String(preset.price.minutes);
      row.example = (preset.examples || []).find(g => g.suggested != null && g.items[0]?.minutes && g.items.every(x => x.minutes === g.items[0].minutes)) || null;
      return row;
    }
    // Her draft (choices, price and time) stays when she changes to another treatment in the same family.
    function pick(preset) {
      const next = newTreatment(preset);
      if (draft && draft.service === next.service) {
        next.uses = draft.uses;
        if (next.amount === '') next.amount = draft.amount;
        if (next.minutes === '') next.minutes = draft.minutes;
      }
      draft = next; picking = false; timeAsked = false;
      renderFamily(); renderDraft();
      sheet.querySelector('.c-panel')?.scrollTo?.({top: 0});
      if (!preset) field('name').focus();
      else box('.mq-what h3').focus({preventScroll:true});
    }
    function renderDraft() {
      box('.mq-pick').hidden = Boolean(draft) && !picking;
      box('.mq-picked').hidden = !draft || picking;
      box('.mq-draft').hidden = !draft;
      if (draft) {
        const items = usable(vision, draft.service);
        box('[data-picked]').textContent = draft.name.trim() || 'My own treatment';
        // Build 232 (the founder: "keep the thumbnail"): the folded line keeps the picture of what she picked; her own treatment shows its family's.
        const picOf = draft.preset || group(draft.service) || family, picBox = box('[data-picked-pic]');
        if (picBox.dataset.of !== picOf.id) { picBox.dataset.of = picOf.id; picBox.innerHTML = c.pic(picOf); }
        if (field('name').value !== draft.name) field('name').value = draft.name;
        if (field('amount').value !== draft.amount) field('amount').value = draft.amount;
        if (field('minutes').value !== draft.minutes) field('minutes').value = draft.minutes;
        box('.mq-what').hidden = !items.length;
        box('[data-uses]').innerHTML = '<div class="mq-tiles" role="group" aria-label="From Services">'+items.map(item =>
          '<button type="button" class="mq-tile" data-use="'+e(item.id)+'" aria-pressed="'+draft.uses.includes(item.id)+'"><i>'+c.pic(item,item.kind==='system'?'device':'skincare')+'</i><span>'+
          (item.brandName?'<small>'+e(item.brandName)+'</small>':'')+'<strong>'+e(item.name)+'</strong></span></button>').join('')+'</div>';
        box('[data-price-title]').textContent = (items.length ? '2. ' : '')+'Set your price & time';
        box('[data-prices]').innerHTML = priceSteps(draft.example?.suggested).map(p => '<button type="button" data-price="'+p+'">'+dollars(p)+'</button>').join('');
        box('[data-times]').innerHTML = timeSteps(draft.example?.items[0]?.minutes).map(m => '<button type="button" data-min="'+m+'">'+m+'m</button>').join('');
        const ex = draft.example;
        box('[data-evidence]').innerHTML = ex ? '<details class="mq-sources"><summary>Suggested '+e(dollars(ex.suggested))+' · '+e(ex.basis)+'</summary><ul>'+
          ex.items.map(item=>'<li><a target="_blank" rel="noopener" href="'+e(item.source)+'">'+e(item.where)+'</a> · '+e(dollars(item.amount))+' · '+e(item.checkedOn)+'</li>').join('')+'</ul></details>' : '';
      }
      sync();
    }
    // The light update while she types: counts, pressed chips, the price hint, what the visit leaves, the button.
    function sync() {
      if (draft) {
        const n = draft.uses.length;
        box('[data-count]').textContent = n+' picked';
        box('[data-count]').classList.toggle('is-on', n > 0);
        for (const t of form.querySelectorAll('[data-use]')) t.setAttribute('aria-pressed', String(draft.uses.includes(t.dataset.use)));
        for (const b of form.querySelectorAll('[data-price]')) b.setAttribute('aria-pressed', String(draft.amount !== '' && Number(b.dataset.price) === Number(draft.amount)));
        for (const b of form.querySelectorAll('[data-min]')) b.setAttribute('aria-pressed', String(draft.minutes !== '' && Number(b.dataset.min) === Number(draft.minutes)));
        const hint = Boolean(draft.name.trim()) && (n > 0 && !ready() || needsTime());
        box('.mq-next').hidden = !hint;
        box('.mq-next').textContent = needsTime() ? 'Next: tap a time' : 'Next: tap a price';
        box('.mq-price').classList.toggle('is-next', hint);
        box('[data-picked]').textContent = draft.name.trim() || 'My own treatment';
        const el = box('[data-net]');
        const p = host.G.visitPreview(guide,{service:draft.service,amount:draft.amount===''?null:Number(draft.amount),minutes:draft.minutes===''?null:Number(draft.minutes)});
        el.hidden = p.state === 'no-price';
        const estimate = p.supplies?.from==='estimate' ? ' est.' : '';
        el.classList.toggle('is-loss',p.state==='ready' && p.leaves<0);
        el.textContent = p.state === 'ready' ? 'After supplies: '+c.money(p.leaves)+' / visit'+estimate+(p.perHour!==null?' · '+c.money(p.perHour)+' / hr'+estimate:'') :
          'Add a supply cost in Money to see what this visit leaves.';
      }
      const b = box('footer button'), name = draft?.name.trim() || '';
      b.classList.toggle('is-ready', ready() && (!needsTime() || timeAsked));
      b.setAttribute('aria-disabled', String(!draft));
      b.textContent = !draft ? 'Pick a treatment above' : !name ? 'Name your treatment ↑' : !ready() ? 'Set price for '+name+' ↓' :
        needsTime() && !timeAsked ? 'Set time for '+name+' ↓' :
        'Add '+name+' · '+dollars(draft.amount)+(Number(draft.minutes) > 0 ? ' · '+Number(draft.minutes)+'m' : ' · time later')+' ✓';
    }
    // "Set price for …" and "Set time for …": she is taken to the price and time, which glow once, and the box still
    // empty is ready to type in.
    function toBox(name) {
      const part = box('.mq-price'), still = root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      part.scrollIntoView({behavior: still ? 'auto' : 'smooth', block: 'center'});
      part.classList.remove('is-pulse'); void part.offsetWidth; part.classList.add('is-pulse');
      setTimeout(() => part.classList.remove('is-pulse'), 1700);
      setTimeout(() => field(name).focus({preventScroll:true}), still ? 0 : 260);
    }
    const toPrice = () => toBox('amount');
    function toTime() { timeAsked = true; sync(); toBox('minutes'); }
    function removeSaved(id) {
      const offer = vision.offerings.find(o => o.id === id);
      if (!offer || !host.canWrite()) return;
      host.confirmSheet({kicker:'My Menu', title:'Take '+offer.label+' off your menu?',
        message:'Your products stay in Services. You can add it again any time.', acceptLabel:'Take it off', cancelLabel:'Keep it'}, accepted => {
        if (!accepted || !host.canWrite()) return;
        host.change(plan => host.G.removeOffering(plan, id, host.today()), true);
        vision = host.guide().vision;
        if (vision.offerings.some(o => o.id === id)) { host.toast(offer.label+' is still on your menu. Try again.'); return; }
        family = group(family.id) || family;
        renderFamily();
        host.refresh?.();
        host.toast(offer.label+' is off your menu.');
      });
    }
    let submitPoint;
    form.addEventListener('click', event => {
      const b = event.target.closest('button');
      if (!b) return;
      if (b.type === 'submit') {
        submitPoint = event.detail ? {x:event.clientX, y:event.clientY} : null;
        return;
      }
      const familyId = b.dataset.family || b.dataset.filterFamily;
      if (b.dataset.saved) removeSaved(b.dataset.saved);
      else if (b.hasAttribute('data-use')) {
        const id = b.dataset.use;
        draft.uses = draft.uses.includes(id) ? draft.uses.filter(x => x !== id) : [...draft.uses, id];
        sync();
      }
      else if (b.hasAttribute('data-price')) { draft.amount = b.dataset.price; field('amount').value = draft.amount; sync(); }
      else if (b.hasAttribute('data-min')) { draft.minutes = b.dataset.min; field('minutes').value = draft.minutes; sync(); }
      else if (b.hasAttribute('data-change')) {
        picking = true; family = group(draft.service) || family; renderFamily(); renderDraft();
        (box('.md-names [aria-pressed=true]') || box('.md-names button'))?.focus({preventScroll:true});
        sheet.querySelector('.c-panel')?.scrollTo?.({top: 0});
      }
      else if (b.hasAttribute('data-package')) host.closeThen(sheet,()=>root.MMConnected.actions.createPackage());
      else if (familyId) {
        family = group(familyId); showAll = false; renderFamily();
        box('.mq-filter-list').hidden = true; box('[data-filter-families]').setAttribute('aria-expanded','false');
        box('.mq-rail [aria-pressed=true]').focus({preventScroll:true});
      }
      else if (b.hasAttribute('data-filter-families')) {
        const list = box('.mq-filter-list'); list.hidden = !list.hidden;
        b.setAttribute('aria-expanded',String(!list.hidden));
        if (!list.hidden) list.querySelector('[aria-pressed=true]').focus({preventScroll:true});
      }
      else if (b.hasAttribute('data-more')) { showAll = !showAll; renderFamily(); }
      else if (b.hasAttribute('data-name')) pick(presetsOf(family).find(t => t.id === b.dataset.visit));
      else if (b.hasAttribute('data-custom')) pick(null);
    });
    form.addEventListener('input', event => {
      const input = event.target;
      if (!draft || !['name','amount','minutes'].includes(input.name)) return;
      draft[input.name] = input.value;
      sync();
    });
    form.onsubmit = event => {
      event.preventDefault();
      if (!draft) { box('.md-names button')?.focus(); return; }
      if (!draft.name.trim()) { field('name').focus(); return; }
      if (!ready()) { toPrice(); return; }
      if (needsTime() && !timeAsked) { toTime(); return; }
      if (box('footer button').disabled || !host.canWrite() || !form.reportValidity()) return;
      const {ids, failure} = saveRows(host, [draft], vision);
      if (failure || !ids.length || !host.offeringState(ids[0])) { host.toast(failure || 'Your menu changed. Reopen the drawer.'); return; }
      box('footer button').disabled = true;
      root.MMEmber.learn(host,'first-treatment');
      // After the sheet closes, a second tap at Save's position can hit the page underneath.
      if (submitPoint) {
        const stopRepeat = ev => {
          if (!ev.isTrusted || !ev.detail) return;
          window.removeEventListener('click', stopRepeat, true);
          if (!sheet.contains(ev.target) && Math.hypot(ev.clientX-submitPoint.x, ev.clientY-submitPoint.y) <= 10) {
            ev.preventDefault();
            ev.stopImmediatePropagation();
          }
        };
        window.addEventListener('click', stopRepeat, true);
        setTimeout(() => window.removeEventListener('click', stopRepeat, true), 350);
      }
      host.closeThen(sheet,()=>onSave(ids[0]));
    };
    renderFamily(); renderDraft();
    root.MMEmber.controlHint(host,'first-treatment','Pick a treatment, tap what you use, set your price, then add it to My Menu.',box('footer button'),box('footer'));
    const heading = box('h2'); heading.tabIndex = -1; heading.focus({preventScroll:true});
  }

  // Since Build 166 this sheet opens for add-ons only ("Add an add-on"); a new treatment opens openTreatment above.
  function open(host, c, vision, first, onSave, extrasOnly = false) {
    if (!first?.inVision || !host.canWrite()) return;
    if (!extrasOnly) return openTreatment(host, c, vision, first, onSave);
    const e = c.e, rows = new Map(), guide = host.guide(), cache = new Map();
    let family = first, serial = 0, showAll = false;
    const familyRank = s => familyOrder.get(s.id) ?? familyOrder.size;
    const families = [...vision.services].sort((a,b) => familyRank(a)-familyRank(b));
    const title = extrasOnly ? 'Add an add-on' : 'Add a service';
    const sheet = host.openSheet(title,
      '<form class="md-form tm-inline-form md-add mq-batch"><header><div><small data-eyebrow></small><h2>'+title+'</h2></div>'+c.menuClose()+'</header>'+
      '<section class="md-families"><p class="md-label">Service family</p><div class="mq-family"><div data-category-filter class="mq-rail" role="group" aria-label="Service families"></div>'+
      '<button type="button" data-filter-families aria-expanded="false">Filter</button></div><div class="mq-filter-list" hidden></div></section>'+
      (extrasOnly?'':'<section class="md-quick"><p class="md-label">Quick add · Tap multiple</p><div class="md-names" lang="en"></div><button type="button" class="mmv-text" data-more></button></section>'+
      '<section><div class="mq-section-head"><h3 data-selected>Selected treatments</h3><button type="button" class="mmv-text" data-jump-extras>Add-ons ↓</button></div><div data-records></div><button type="button" class="mmv-text" data-custom>+ My own treatment</button></section>')+
      '<section class="mq-extras"><h3 tabindex="-1">Quick add-ons</h3><div class="mq-grid"></div><div class="mq-addons" aria-label="Selected add-ons"></div>'+
      '</section><p data-family-note hidden></p>'+
      '<footer><button class="tm-quick-add" type="submit">Add to menu</button></footer></form>', true);
    const form = sheet.querySelector('form'), box = sel => form.querySelector(sel);
    const available = id => (vision.collection.byService[id]?.items || []).filter(i => !i.unavailable && !i.outOfView);
    const group = id => vision.services.find(s => s.id === id);
    const savedOffer = (kind, visit, name) => vision.offerings.find(o => o.service === family.id && o.kind === kind &&
      (visit ? o.visit === visit : sameName(o.label, name)));
    const cardFor = key => [...form.querySelectorAll('[data-record]')].find(el => el.dataset.record === key);
    // From Services: the products and devices she chose in Services, as pictures. One tap links or unlinks one.
    const tiles = (items, uses) => '<div class="mq-tiles" role="group" aria-label="From Services">'+items.map(item =>
      '<button type="button" class="mq-tile" data-use="'+e(item.id)+'" aria-pressed="'+uses.includes(item.id)+'"><i>'+c.pic(item,item.kind==='system'?'device':'skincare')+'</i><span>'+
      (item.brandName?'<small>'+e(item.brandName)+'</small>':'')+'<strong>'+e(item.name)+'</strong></span></button>').join('')+'</div>';
    const baseRow = kind => ({service:family.id, kind, name:'', amount:'', minutes:'', visit:'', uses:[], own:'', productLabel:''});
    function familyData() {
      if (!cache.has(family.id)) {
        const items = available(family.id);
        const ideas = family.inVision ? host.menuSuggestions(family.id, true) : [];
        const extras = extrasFor(host, family, items);
        const presets = family.treatments.length ? family.treatments.filter(t => t.quick !== false || t.selected).sort((a,b) => Number(b.selected) - Number(a.selected)) : [family];
        cache.set(family.id, {items, ideas, extras, presets});
      }
      return cache.get(family.id);
    }

    function newTreatment(preset) {
      const row = baseRow('treatment');
      if (!preset) return row;
      const {items, ideas} = familyData();
      row.name = preset.name;
      row.visit = preset === family ? '' : preset.id;
      const example = preset.examples.find(g => g.suggested != null && g.items[0]?.minutes &&
        g.items.every(x => x.minutes === g.items[0].minutes));
      if (preset.price?.amount != null || preset.price?.minutes != null) {
        row.amount = preset.price.amount ?? '';
        row.minutes = preset.price.minutes ?? '';
      } else if (example) {
        row.example = example;
        row.amount = example.suggested;
        row.minutes = example.items[0].minutes;
      }
      const idea = ideas.find(x => x.kind === 'treatment' && x.visit === row.visit && !x.missing.length);
      const need = (host.knowledge.treatments || []).find(t => t.id === row.visit)?.need;
      row.uses = [...new Set([...(idea?.uses || []).map(i => i.id), ...items.filter(i => need && i.need === need).map(i => i.id)])];
      row.uses = [...new Set([...row.uses, ...items.filter(i => i.kind !== 'system').map(i => i.id)])];
      if (!row.uses.length && items.length === 1) row.uses = [items[0].id];
      return row;
    }

    function renderFamily() {
      box('[data-eyebrow]').textContent = 'My Menu · '+familyName(family);
      const pill = (s, attr) => '<button type="button" '+attr+'="'+e(s.id)+'" class="'+(s.inVision?'':'is-new')+'" aria-pressed="'+(s.id===family.id)+'">'+(s.inVision?'':'+ ')+e(familyName(s))+'</button>';
      box('.mq-rail').innerHTML = pill(family,'data-family');
      box('.mq-filter-list').innerHTML = families.map(s => pill(s,'data-filter-family')).join('')+(vision.offerings.some(o=>o.kind==='treatment' && o.status==='ready')?'<button type="button" data-package>Packages</button>':'');
      const note = box('[data-family-note]');
      note.hidden = family.inVision;
      note.textContent = family.inVision ? '' : familyName(family)+' joins your vision as Opening when you save a menu item in this family.';
      if (!extrasOnly) renderPresets();
      renderExtras();
    }
    function renderPresets() {
      const presets = familyData().presets;
      box('.md-names').innerHTML = (showAll ? presets : presets.slice(0, 4)).map(t => {
        const saved = savedOffer('treatment', t === family ? '' : t.id, t.name);
        const name = e(t.name).replace(/^(Hydro|Micro|Electro|Radio|Photo|Cryo)(?=[a-z]{6,})/,'$1&shy;');
        return '<button type="button" data-name="'+e(t.name)+'" data-visit="'+e(t.id)+'" aria-pressed="'+Boolean(saved || rows.has(t.id))+'"'+(saved?' data-saved="'+e(saved.id)+'"':'')+'><i>'+c.pic(t)+'</i><span>'+name+(saved?'<small>On your menu</small>':'')+'</span></button>';
      }).join('');
      box('[data-more]').hidden = presets.length <= 4;
      box('[data-more]').textContent = showAll ? 'Show fewer treatments' : 'See all '+presets.length+' treatments';
      box('[data-more]').setAttribute('aria-expanded',String(showAll));
    }
    const specKey = spec => family.id+':'+spec.name;
    // Build 176 (Lu, December 9): "keep it simple". The ideas, then one more tile for an add-on of her own.
    const OWN_TILE = '<button type="button" class="mq-own-extra" data-custom-extra><i class="mq-thumb is-own" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></i><span><strong>Add-on</strong><small>Your own name and price</small></span><b aria-hidden="true">+</b></button>';
    // Lu (December 9): every add-on tile has its picture, as treatment tiles do: the product it uses when there is one
    // (her pick in this sheet, the saved add-on's product, or the one product that fits), otherwise a picture of its kind.
    function extraThumb(spec, row, saved, matches) {
      const picked = row && row.uses[0] ? familyData().items.find(i => i.id === row.uses[0]) : null;
      const item = picked || (!row && saved ? saved.uses.find(r => !r.missing) : null) || (matches.length === 1 ? matches[0] : null);
      return '<i class="mq-thumb" aria-hidden="true">'+(item ? c.pic(item, item.kind === 'system' ? 'device' : 'skincare') :
        '<span class="mmv-picture"><img class="mmv-real-image" src="/images/candle-01/illustrations/'+e(spec.art || 'facial')+'.webp" alt="" loading="lazy" decoding="async"></span>')+'</i>';
    }
    function renderExtras() {
      box('.mq-grid').innerHTML = familyData().extras.map((spec,index) => {
        const key = specKey(spec), row = rows.get(key);
        const saved = vision.offerings.find(o => o.service === family.id && o.kind === 'enhancement' && sameName(o.label,spec.name));
        const matches = familyData().items.filter(spec.matches);
        const link = row ? linkLabel(row) : saved ? saved.uses.map(productLabel).join(', ') : matches.length===1 ? productLabel(matches[0]) : '';
        return '<button type="button" data-extra-index="'+index+'" aria-pressed="'+Boolean(row||saved)+'"'+(saved?' data-saved="'+e(saved.id)+'"':'')+'>'+extraThumb(spec,row,saved,matches)+'<span><strong>'+e(row?.name || spec.name)+'</strong>'+
          (link?'<small>'+e(link)+'</small>':'')+(saved?'<small>On your menu</small>':'')+'</span><b aria-hidden="true">'+(row||saved?'✓':'+')+'</b></button>';
      }).join('') + OWN_TILE;
    }
    function linkLabel(row) {
      if (row.own.trim()) return row.own.trim();
      const item = available(row.service).find(i => i.id === row.uses[0]);
      return item ? productLabel(item) : '';
    }
    function count() {
      const n = rows.size;
      const footer = box('footer button');
      footer.textContent = n ? 'Add '+n+' to menu' : 'Add to menu';
      footer.setAttribute('aria-disabled', String(!n));
      if (!extrasOnly) box('[data-selected]').textContent = 'Selected treatments ('+[...rows.values()].filter(r => r.kind==='treatment').length+')';
    }
    function net(row, el) {
      const amount = row.amount === '' ? null : Number(row.amount);
      const p = host.G.visitPreview(guide,{service:row.service,amount,minutes:row.minutes===''?null:Number(row.minutes)});
      el.hidden = p.state === 'no-price';
      const estimate = p.supplies?.from==='estimate' ? ' est.' : '';
      el.classList.toggle('is-loss',p.state==='ready' && p.leaves<0);
      el.textContent = p.state === 'ready' ? 'After supplies: '+c.money(p.leaves)+' / visit'+estimate+(p.perHour!==null?' · '+c.money(p.perHour)+' / hr'+estimate:'') :
        'Add a supply cost in Money to see what this visit leaves.';
      if (p.state==='ready' && p.supplies.from==='estimate' && p.supplies.sourceUrl) {
        const source = document.createElement('a');
        source.href = p.supplies.sourceUrl; source.target = '_blank'; source.rel = 'noopener';
        source.textContent = p.supplies.label+(p.supplies.checkedOn?' · '+p.supplies.checkedOn:'');
        el.append(document.createElement('br'),source);
      }
    }
    function mountRow(key, row) {
      const card = document.createElement('fieldset');
      card.dataset.record = key;
      const items = available(row.service);
      const evidence = row.example;
      card.innerHTML = '<legend>'+e(familyName(group(row.service)))+'</legend><button type="button" class="mq-remove" data-remove-row aria-label="Remove '+e(row.name || 'custom treatment')+'">×</button>'+
        '<label>Name<input name="name" required maxlength="60" value="'+e(row.name)+'"></label>'+
        '<div class="tm-terms"><label>Price per visit ($)<input type="number" name="amount" min="0" max="10000000" step=".01" inputmode="decimal" required value="'+e(row.amount)+'"></label>'+
        '<label>Time per visit (min)<input type="number" name="minutes" min="5" max="600" step="1" inputmode="numeric" required value="'+e(row.minutes)+'"></label></div>'+
        (evidence?'<details class="mq-sources"><summary>Suggested '+e(c.money(evidence.suggested))+' · '+e(evidence.basis)+'</summary><ul>'+evidence.items.map(item=>'<li><a target="_blank" rel="noopener" href="'+e(item.source)+'">'+e(item.where)+'</a> · '+e(c.money(item.amount))+' · '+e(item.checkedOn)+'</li>').join('')+'</ul></details>':'')+
        '<p class="md-net" data-net></p>'+
        (items.length?'<div class="mq-uses"><p class="md-label">From Services</p>'+tiles([...items].sort((a,b)=>Number(row.uses.includes(b.id))-Number(row.uses.includes(a.id))),row.uses)+'</div>':'')+
        '<button type="button" class="mmv-text" data-as-extra>Also offer as an add-on</button>';
      box('[data-records]').append(card);
      card.oninput = event => {
        const input = event.target;
        if (['name','amount','minutes'].includes(input.name)) {
          row[input.name] = input.value;
          if (input.name==='name') {
            input.setCustomValidity(input.value.trim()?'':'Enter a treatment name.');
            card.querySelector('[data-remove-row]').setAttribute('aria-label','Remove '+(input.value.trim() || 'custom treatment'));
          } else net(row,card.querySelector('[data-net]'));
        }
      };
      net(row,card.querySelector('[data-net]'));
      return card;
    }
    // An add-on card is its name, price and added time. A quick add-on links its product from Services by itself; the
    // products show as tiles only when more than one fits it. Her own add-on has no product (Build 176, "keep it simple").
    function extraChoices(row) {
      if (row.spec.own) return [];
      return available(row.service).filter(i => row.spec.matches(i) || row.uses.includes(i.id));
    }
    function syncExtra(card, row) {
      for (const t of card.querySelectorAll('[data-use]')) t.setAttribute('aria-pressed', String(row.uses.includes(t.dataset.use)));
      for (const b of card.querySelectorAll('[data-min]')) b.setAttribute('aria-pressed', String(row.minutes !== '' && b.dataset.min === String(row.minutes)));
      const own = card.querySelector('[data-own]'), input = own?.querySelector('input');
      if (own) { own.hidden = !row.ownOpen; input.disabled = !row.ownOpen; input.required = Boolean(row.ownOpen); }
      card.querySelector('[data-own-product]')?.setAttribute('aria-expanded', String(Boolean(row.ownOpen)));
    }
    function mountExtra(key, row) {
      const card = document.createElement('fieldset');
      card.dataset.record = key;
      card.className = 'mq-addon';
      const choices = extraChoices(row);
      card.innerHTML = '<legend>Add-on</legend><button type="button" class="mq-remove" data-remove-row aria-label="Remove '+e(row.name || 'add-on')+'">×</button>'+
        '<label>Name<input name="name" required maxlength="60" value="'+e(row.name)+'"></label>'+
        '<div class="tm-terms"><label>Add-on price ($)<input type="number" name="amount" min="0" max="10000000" step=".01" inputmode="decimal" required value="'+e(row.amount)+'"></label>'+
        '<label>Added time (min)<input type="number" name="minutes" min="0" max="600" step="1" inputmode="numeric" value="'+e(row.minutes)+'"></label></div>'+
        '<div class="mq-times" role="group" aria-label="Added time"><button type="button" data-min="0">During visit</button><button type="button" data-min="10">+10 min</button><button type="button" data-min="15">+15 min</button></div>'+
        (choices.length>1?'<div class="mq-uses"><p class="md-label">From Services</p>'+tiles(choices,row.uses)+'</div>':'');
      box('.mq-addons').append(card);
      card.oninput = event => {
        const input = event.target;
        if (!['name','amount','minutes','own'].includes(input.name)) return;
        row[input.name] = input.value;
        if (input.name === 'name') {
          input.setCustomValidity(input.value.trim()?'':'Enter an add-on name.');
          card.querySelector('[data-remove-row]').setAttribute('aria-label','Remove '+(input.value.trim() || 'add-on'));
        }
        if (input.name === 'own' && input.value.trim()) row.uses = [];
        syncExtra(card,row); renderExtras();
      };
      syncExtra(card,row);
      return card;
    }
    function toggleExtra(key, spec, service, starter) {
      if (rows.has(key)) { rows.delete(key); cardFor(key)?.remove(); }
      else {
        const matches = available(service.id).filter(spec.matches);
        const row = {...baseRow('enhancement'), service:service.id, name:spec.name, spec, ownOpen:false,
          uses:matches.length===1?[matches[0].id]:[], ...starter};
        rows.set(key,row);
        mountExtra(key,row).scrollIntoView({block:'nearest'});
      }
      renderExtras(); count();
    }
    function pickUse(key, id) {
      const row = rows.get(key), card = cardFor(key);
      if (!row || !card) return;
      if (row.kind === 'enhancement') {
        row.uses = row.uses[0] === id ? [] : [id];
        row.own = ''; row.ownOpen = false; const ownInput = card.querySelector('[name=own]'); if (ownInput) ownInput.value = '';
        syncExtra(card,row); renderExtras();
      } else {
        row.uses = row.uses.includes(id) ? row.uses.filter(x => x !== id) : [...row.uses, id];
        for (const t of card.querySelectorAll('[data-use]')) t.setAttribute('aria-pressed', String(row.uses.includes(t.dataset.use)));
      }
    }
    // Something already on her menu: one tap asks once, then takes it off. Her products stay in Services.
    function removeSaved(id) {
      const offer = vision.offerings.find(o => o.id === id);
      if (!offer || !host.canWrite()) return;
      host.confirmSheet({kicker:'My Menu', title:'Take '+offer.label+' off your menu?',
        message:'Your products stay in Services. You can add it again any time.', acceptLabel:'Take it off', cancelLabel:'Keep it'}, accepted => {
        if (!accepted || !host.canWrite()) return;
        host.change(plan => host.G.removeOffering(plan, id, host.today()), true);
        vision = host.guide().vision;
        if (vision.offerings.some(o => o.id === id)) { host.toast(offer.label+' is still on your menu. Try again.'); return; }
        family = group(family.id) || family;
        cache.delete(family.id);
        renderFamily(); count();
        host.refresh?.();
        host.toast(offer.label+' is off your menu.');
      });
    }
    function toggleTreatment(key, preset) {
      const current = rows.get(key);
      if (current) {
        rows.delete(key);
        [...form.querySelectorAll('[data-record]')].find(el => el.dataset.record===key)?.remove();
      } else {
        const row = newTreatment(preset);
        rows.set(key,row);
        const card = mountRow(key,row);
        if (!preset) card.querySelector('input').focus();
      }
      renderPresets(); count();
    }
    form.addEventListener('click', event => {
      const b = event.target.closest('button');
      if (!b) return;
      const key = b.closest('[data-record]')?.dataset.record;
      const familyId = b.dataset.family || b.dataset.filterFamily;
      if (b.dataset.saved) { removeSaved(b.dataset.saved); return; }
      if (b.hasAttribute('data-use')) { pickUse(key, b.dataset.use); return; }
      if (b.hasAttribute('data-min') && key) {
        const row = rows.get(key); row.minutes = b.dataset.min; cardFor(key).querySelector('[name=minutes]').value = b.dataset.min;
        syncExtra(cardFor(key),row); renderExtras(); return;
      }
      if (b.hasAttribute('data-own-product') && key) {
        const row = rows.get(key), card = cardFor(key);
        row.ownOpen = !row.ownOpen;
        if (row.ownOpen) row.uses = []; else { row.own = ''; card.querySelector('[name=own]').value = ''; }
        syncExtra(card,row); renderExtras();
        if (row.ownOpen) card.querySelector('[name=own]').focus();
        return;
      }
      if(b.hasAttribute('data-package')){
        if(rows.size){host.toast('Save your selected treatments before adding a package.');return;}
        host.closeThen(sheet,()=>root.MMConnected.actions.createPackage());return;
      }
      if (familyId) {
        family = group(familyId); showAll = false; renderFamily();
        box('.mq-filter-list').hidden = true; box('[data-filter-families]').setAttribute('aria-expanded','false');
        const active = box('.mq-rail [aria-pressed=true]');
        active.focus({preventScroll:true}); active.scrollIntoView({block:'nearest',inline:'nearest'});
      } else if (b.hasAttribute('data-filter-families')) {
        const list = box('.mq-filter-list'); list.hidden = !list.hidden;
        b.setAttribute('aria-expanded',String(!list.hidden));
        if (!list.hidden) list.querySelector('[aria-pressed=true]').focus({preventScroll:true});
      } else if (b.hasAttribute('data-more')) { showAll = !showAll; renderPresets(); }
      else if (b.hasAttribute('data-visit')) {
        const visit = b.dataset.visit;
        toggleTreatment(visit,familyData().presets.find(t=>t.id===visit));
        [...form.querySelectorAll('[data-visit]')].find(p=>p.dataset.visit===visit)?.focus({preventScroll:true});
      }
      else if (b.hasAttribute('data-jump-extras')) {
        const heading=box('.mq-extras h3'); heading.focus({preventScroll:true});heading.scrollIntoView({block:'start'});
      }
      else if (b.hasAttribute('data-custom')) toggleTreatment('custom-'+(++serial),null);
      else if (b.hasAttribute('data-remove-row') && rows.get(key)?.kind === 'enhancement') {
        toggleExtra(key); box('.mq-extras h3').focus({preventScroll:true});
      }
      else if (b.hasAttribute('data-remove-row')) {
        toggleTreatment(key,null);
        const preset=[...form.querySelectorAll('[data-visit]')].find(p=>p.dataset.visit===key);
        (preset || box('[data-custom]')).focus({preventScroll:true});
      }
      else if (b.hasAttribute('data-extra-index')) {
        const spec = familyData().extras[Number(b.dataset.extraIndex)]; toggleExtra(specKey(spec),spec,family);
      } else if (b.hasAttribute('data-custom-extra') || b.hasAttribute('data-as-extra')) {
        const treatment = rows.get(key);
        const id = treatment ? 'extra-'+key : 'extra-'+(++serial);
        if (rows.has(id)) { cardFor(id).querySelector('[name=amount]').focus(); return; }
        const spec = {name:treatment?.name.trim() || '',resource:'product',matches:i=>i.kind!=='system',own:!treatment};
        toggleExtra(id,spec,group(treatment?.service || family.id), treatment ? {uses:treatment.uses.filter(use=>available(treatment.service).some(i=>i.id===use && i.kind!=='system')).slice(0,1)} : {name:'',uses:[]});
        if (!treatment) cardFor(id).querySelector('[name=name]').focus();
      }
    });

    form.onsubmit = event => {
      event.preventDefault();
      if (!rows.size) { host.toast('Choose a treatment or add-on first.'); return; }
      if (box('footer button').disabled || !host.canWrite() || !form.reportValidity()) return;
      const {ids, failure} = saveRows(host, [...rows.values()], vision);
      if (failure || !ids.length || !host.offeringState(ids[0])) { host.toast(failure || 'Your menu changed. Reopen the drawer.'); return; }
      box('footer button').disabled = true;
      root.MMEmber.learn(host,'first-treatment');
      host.closeThen(sheet,()=>onSave(ids[0]));
    };
    renderFamily(); count();
    if (!extrasOnly) root.MMEmber.controlHint(host,'first-treatment','Choose one or more treatments, enter your prices and times, then add them to My Menu.',box('footer button'),box('footer'));
    const heading = box('h2'); heading.tabIndex = -1; heading.focus({preventScroll:true});
  }
  root.MMMenuQuickAdd = {open,editSavedExtra};
})(window);
