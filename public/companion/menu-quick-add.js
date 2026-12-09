/* The drawer keeps only unsaved choices. My Menu and My Vision read the same offering IDs. */
(function (root) {
  'use strict';

  // These are names for editable add-ons. Prices and products come from the founder's plan.
  const facialExtras = [
    {name:'LED Light', resource:'device', matches:item => item.need === 'led'},
    {name:'Hydrojelly Mask', resource:'product', matches:item => /hydro.?jelly/i.test(item.name)},
    {name:'Lip & Eye Upgrade', resource:'product', matches:item => /\b(lip|eye)\b/i.test(item.name)},
    {name:'Neck & Chest', resource:'product', matches:item => /neck|chest|décollet/i.test(item.name)}
  ];
  const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const productLabel = item => [item.brandName, item.name].filter(Boolean).join(' · ');
  const familyOrder = new Map(['skin','peels','micro','inject','devices','body'].map((id,index)=>[id,index]));
  const familyName = service => ({peels:'Exfoliation & Peels',devices:'Laser & Energy',body:'Body Treatments'})[service.id] || service.name;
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

  function open(host, c, vision, first, onSave, extrasOnly = false) {
    if (!first?.inVision || !host.canWrite()) return;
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
      '<section class="mq-extras"><h3 tabindex="-1">Quick add-ons</h3><div class="mq-grid"></div><div class="mq-addons" aria-label="Selected add-ons"></div><button type="button" class="mmv-text" data-custom-extra>+ My own add-on</button>'+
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
        const extras = family.id === 'skin' ? [...facialExtras] : [];
        for (const idea of ideas.filter(x => x.kind === 'enhancement' && !x.missing.length)) {
          if (extras.some(spec => idea.uses.some(ref => items.some(i => i.id === ref.id && spec.matches(i))))) continue;
          const ids = new Set(idea.uses.map(r => r.id));
          extras.push({name:idea.name, resource:'product', matches:item => ids.has(item.id)});
        }
        const presets = family.treatments.length ? family.treatments.slice().sort((a,b) => Number(b.selected) - Number(a.selected)) : [family];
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
    function renderExtras() {
      box('.mq-grid').innerHTML = familyData().extras.map((spec,index) => {
        const key = specKey(spec), row = rows.get(key);
        const saved = vision.offerings.find(o => o.service === family.id && o.kind === 'enhancement' && sameName(o.label,spec.name));
        const matches = familyData().items.filter(spec.matches);
        const link = row ? linkLabel(row) : saved ? saved.uses.map(productLabel).join(', ') : matches.length===1 ? productLabel(matches[0]) : '';
        return '<button type="button" data-extra-index="'+index+'" aria-pressed="'+Boolean(row||saved)+'"'+(saved?' data-saved="'+e(saved.id)+'"':'')+'><span><strong>'+e(row?.name || spec.name)+'</strong>'+
          (link?'<small>'+e(link)+'</small>':'')+(saved?'<small>On your menu</small>':'')+'</span><b aria-hidden="true">'+(row||saved?'✓':'+')+'</b></button>';
      }).join('');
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
    // An add-on is the same card as a treatment: name, price, time, and one product from Services.
    function extraChoices(row) {
      const pool = available(row.service), spec = row.spec;
      let list = pool.filter(i => spec.matches(i) || row.uses.includes(i.id));
      return list.length ? list : pool.filter(i => (spec.resource === 'device') === (i.kind === 'system'));
    }
    function syncExtra(card, row) {
      for (const t of card.querySelectorAll('[data-use]')) t.setAttribute('aria-pressed', String(row.uses.includes(t.dataset.use)));
      for (const b of card.querySelectorAll('[data-min]')) b.setAttribute('aria-pressed', String(row.minutes !== '' && b.dataset.min === String(row.minutes)));
      const own = card.querySelector('[data-own]'), input = own.querySelector('input');
      own.hidden = !row.ownOpen; input.disabled = !row.ownOpen; input.required = Boolean(row.ownOpen);
      card.querySelector('[data-own-product]').setAttribute('aria-expanded', String(Boolean(row.ownOpen)));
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
        '<div class="mq-uses"><p class="md-label">From Services</p>'+(choices.length?tiles(choices,row.uses):'<p class="mq-none">Nothing in Services fits this yet.</p>')+
        '<button type="button" class="mmv-text" data-own-product aria-expanded="false">+ My own '+(row.spec.resource==='device'?'device':'product')+'</button>'+
        '<label data-own hidden>'+(row.spec.resource==='device'?'Device name':'Product name')+'<input name="own" maxlength="60" value="'+e(row.own)+'"></label></div>';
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
        row.own = ''; row.ownOpen = false; card.querySelector('[name=own]').value = '';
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
        const spec = {name:treatment?.name.trim() || '',resource:'product',matches:i=>i.kind!=='system'};
        toggleExtra(id,spec,group(treatment?.service || family.id), treatment ? {uses:treatment.uses.filter(use=>available(treatment.service).some(i=>i.id===use && i.kind!=='system')).slice(0,1)} : {name:'',uses:[]});
        if (!treatment) cardFor(id).querySelector('[name=name]').focus();
      }
    });

    form.onsubmit = event => {
      event.preventDefault();
      if (!rows.size) { host.toast('Choose a treatment or add-on first.'); return; }
      if (box('footer button').disabled || !host.canWrite() || !form.reportValidity()) return;
      const current = host.guide().vision, day = host.today(), G = host.G, K = host.knowledge;
      const ids = [], draft = [...rows.values()];
      let failure = '';
      host.change(original => {
        let plan = original;
        for (const row of draft) {
          const service = group(row.service), fresh = current.services.find(s=>s.id===row.service);
          if (!fresh || fresh.inVision !== service.inVision) { failure = 'Your service choices changed. Reopen the drawer.'; break; }
          if (!fresh.inVision) plan = G.setIntent(plan,K,service.id,'open',day);
          if ((plan.offerings || []).some(o=>o.service===service.id && o.kind===row.kind && (row.visit && row.visit===o.visit || sameName(o.name||'',row.name)))) {
            failure = row.name+' is already on your menu.'; break;
          }
          const patch = {service:row.service,kind:row.kind,visit:row.visit,name:row.name.trim(),amount:Number(row.amount),
            minutes:row.minutes===''?null:Number(row.minutes),approaches:fresh.approaches.chosen,status:'ready',uses:row.kind==='treatment'?row.uses:[]};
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
