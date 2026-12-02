/* The approach is a browsing filter. Catalog entries and saved preferences come from MMGuide. */
(function (root) {
  'use strict';
  const paths = [
    { id: 'hands-on', label: 'Hands-on', copy: 'Professional skincare and manual techniques.', image: 'signature-facial' },
    { id: 'device-assisted', label: 'Device-assisted', copy: 'Facial technology and the supplies that go with it.', image: 'hydrodermabrasion' },
    { id: 'hybrid', label: 'Hybrid', copy: 'Explore both skincare and facial technology.', image: 'led-enhanced-facial' }
  ];
  const kindLabels = { line: 'Individual products', sample: 'Samples', kit: 'Kits', bundle: 'Bundles', cleanser: 'Cleansers', exfoliant: 'Exfoliants', mask: 'Masks', serum: 'Serums', moisturiser: 'Moisturizers', spf: 'SPF', treatment: 'Treatments' };
  const pageSize = 5;
  const isSkincareProduct = item => item.kind === 'product' && ['item','line','sample','kit','bundle'].includes(item.productKind);

  function create(host, model, components) {
    const { e, action, pic, mark, visualLabel, offerPrice, systemPrice, source } = components;
    const collectLabel = collected => collected ? '✓ Collected' : 'Add to collection';
    const collectButton = (id,collected) => action(collectLabel(collected),'facial-item',id,{pressed:collected,disabled:!host.canWrite()});
    function heading(kicker, title, subtitle) {
      return '<header class="mmv-head"><p class="mmv-kicker">' + e(kicker) + '</p><h1>' + e(title) + '</h1><p>' + e(subtitle) + '</p></header>';
    }
    function approach() {
      const cards = paths.map(path =>
        '<button type="button" class="fd-path" data-v-action="facial-path" data-v-id="' + path.id + '">' +
        '<img alt="" src="/images/industry/treatments/' + path.image + '.webp"><span><strong>' + path.label +
        '</strong><small>' + path.copy + '</small></span><i aria-hidden="true">›</i></button>').join('');
      return '<div class="mmv-content fd-content">' + heading('Facials · Discover', 'How do you envision your facials?', 'Choose an approach to explore. You can switch at any time.') +
        '<div class="fd-paths">' + cards + '</div></div>';
    }
    function skincare(vision, filter, catalog) {
      const skin = model.find(vision, 'skin');
      const products = catalog.filter(isSkincareProduct);
      const brands = (model.group(vision, skin)?.brands || []).filter(b => products.some(item => item.brand === b.id));
      const categoryOf = item => item.category || item.productKind;
      const brand = brands.find(b => b.id === filter.brand);
      const kinds = [...new Set(products.map(categoryOf))];
      const filters = '<div class="fd-filters"><label>Brand<select aria-label="Brand" data-facial-filter="brand"><option value="">All brands</option>' +
        brands.map(b => '<option value="' + e(b.id) + '"' + (brand === b ? ' selected' : '') + '>' + e(b.name) + '</option>').join('') +
        '</select></label><label>Category<select aria-label="Category" data-facial-filter="category"><option value="">All categories</option>' +
        kinds.map(k => '<option value="' + e(k) + '"' + (k === filter.category ? ' selected' : '') + '>' + e(kindLabels[k] || k) + '</option>').join('') +
        '</select></label></div>';
      const limit = filter.batch * pageSize;
      const brandList = brands.slice(0,limit).map(b => {
        const count = products.filter(item => item.brand === b.id).length;
        const initials = b.name.split(/\s+/).map(word => word[0]).slice(0,2).join('');
        return '<button type="button" class="fd-brand" data-v-action="facial-brand" data-v-id="' + e(b.id) + '">' +
          '<span class="fd-initials" aria-hidden="true">' + e(initials) + '</span><span class="fd-brand-name">' + mark(b) +
          '<small>' + count + (count === 1 ? ' product' : ' products') +
          '</small></span><span aria-hidden="true">›</span></button>';
      }).join('');
      const items = products.filter(item => (!brand || item.brand === brand.id) && (!filter.category || categoryOf(item) === filter.category));
      const browsingBrands = !brand && !filter.category;
      const total = browsingBrands ? brands.length : items.length;
      return '<section class="fd-section" aria-label="Professional skincare">' + (filter.path === 'hybrid' ? '<h2>Professional skincare</h2>' : '') + filters +
        (browsingBrands ? '<div class="fd-brands">' + brandList + '</div>' :
          '<div class="fd-items">' + (items.slice(0,limit).map(o =>
            '<article class="mmv-product">' + pic(o) + '<div><small>' + e([o.brandName, visualLabel(o)].filter(Boolean).join(' · ')) + '</small><h3>' + e(o.name) + '</h3><p>' + e(offerPrice({amount:o.price.amount,priceKind:o.price.kind,per:o.price.per})) + '</p>' +
            (o.priceStale ? '<small>Price needs checking again.</small>' : '') +
            action('Details', 'offer-detail', o.id, { text: true }) +
            collectButton(o.id,o.collected) + '</div></article>').join('') ||
            '<p>No published items match these filters.</p>') + '</div>') +
        (total > limit ? action('See more', 'facial-more') : '') + '</section>';
    }
    function devices(catalog) {
      const systems = catalog.filter(item => item.kind === 'system');
      const brands = [...new Set(systems.map(item => item.brandName))];
      return '<section class="fd-section"><h2>Facial technology</h2>' + (brands.map(brand =>
        '<details class="fd-equipment"><summary>' + e(brand) + '</summary>' + systems.filter(item => item.brandName === brand).map(s =>
          '<article><h3>' + e(s.name) + '</h3><p>' + e(systemPrice(s)) + '</p>' +
          (s.supplies?.length ? '<p>Supporting supplies: ' + s.supplies.map(e).join(', ') + '</p>' : '') +
          source(s.source, 'Manufacturer details', s.checkedOn) + '</article>').join('') + '</details>').join('') || '<p>Equipment research is pending.</p>') + '</section>';
    }
    function discovery(vision, filter) {
      const path = paths.find(p => p.id === filter.path);
      if (!path) return approach();
      const catalog = host.discover({service:'skin', approaches:path.id === 'hybrid' ? ['hands-on','device-assisted'] : [path.id]}).items;
      const title = path.id === 'hands-on' ? 'Discover your skincare' : path.id === 'hybrid' ? 'Build your facial collection' : 'Explore facial technology';
      const subtitle = path.id === 'hands-on' ? 'Choose a brand to explore its products.' : path.id === 'hybrid' ? 'Explore skincare and equipment for your facials.' : 'Explore devices and their supporting supplies.';
      return '<div class="mmv-content fd-content">' + heading('Facials · ' + path.label, title, subtitle) +
        (path.id === 'device-assisted' ? '' : skincare(vision, filter, catalog)) +
        (path.id === 'hands-on' ? '' : devices(catalog)) +
        action('Continue planning my services', 'facial-continue', '', { primary: true }) + '</div>';
    }
    function savedSkincare(batch,showEmpty) {
      const items=host.discover({service:'skin',approaches:['hands-on']}).items.filter(item=>item.collected && isSkincareProduct(item));
      if(!items.length && !showEmpty)return '';
      const limit=batch*pageSize;
      const rows=items.map((item,index)=>{
        const price=offerPrice({amount:item.price.amount,priceKind:item.price.kind,per:item.price.per});
        const size=item.quantity && item.quantity.amount+' '+item.quantity.unit;
        return '<details class="fd-saved-item" data-saved-id="'+e(item.id)+'"'+(index>=limit?' hidden':'')+'><summary><span><small>'+e(item.brandName)+'</small><strong>'+e(item.name)+'</strong></span></summary>'+
          '<div>'+(size?'<small>'+e(size)+'</small>':'')+'<p>'+e(price)+'</p>'+
          components.staleNote(item.priceStale,item.checkedOn,'Price')+source(item.source,'Official product page',item.checkedOn)+'</div></details>';
      }).join('');
      return '<section class="fd-saved" aria-label="Saved skincare"><header><h2>Saved skincare</h2><span>'+items.length+'</span></header>'+
        (rows || '<p>Products you collect while exploring Facials will appear here.</p>')+
        (items.length>limit?action('See more','collection-more'):'')+'</section>';
    }
    return { approach, discovery, savedSkincare, pageSize, collectButton, collectLabel };
  }
  root.MMFacialDiscovery = { create };
})(window);
