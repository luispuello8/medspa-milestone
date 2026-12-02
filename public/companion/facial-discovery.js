/* The approach is a browsing filter. Catalog entries and saved preferences come from MMGuide. */
(function (root) {
  'use strict';
  const paths = [
    { id: 'hands-on', label: 'Hands-on', copy: 'Professional skincare and manual techniques.', image: 'signature-facial' },
    { id: 'device-assisted', label: 'Device-assisted', copy: 'Facial technology and the supplies that go with it.', image: 'hydrodermabrasion' },
    { id: 'hybrid', label: 'Hybrid', copy: 'Explore both skincare and facial technology.', image: 'led-enhanced-facial' }
  ];
  const kindLabels = { line: 'Individual products', sample: 'Samples', kit: 'Kits', bundle: 'Bundles' };

  function create(host, model, components) {
    const { e, action, pic, mark, visualLabel, offerPrice, systemPrice, source } = components;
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
    function skincare(vision, filter) {
      const skin = model.find(vision, 'skin');
      const brands = (model.group(vision, skin)?.brands || []).filter(b => b.offers.length);
      const rows = brands.flatMap(b =>
        b.offers.filter(o => Object.hasOwn(kindLabels, o.kind)).map(o => ({ b, o })));
      const selected = skin ? model.preference(vision, skin).offers : [];
      const brand = brands.find(b => b.id === filter.brand);
      const kinds = [...new Set(rows.map(row => row.o.kind))];
      const filters = '<div class="fd-filters"><label>Brand<select aria-label="Brand" data-facial-filter="brand"><option value="">All brands</option>' +
        brands.map(b => '<option value="' + e(b.id) + '"' + (brand === b ? ' selected' : '') + '>' + e(b.name) + '</option>').join('') +
        '</select></label><label>Category<select aria-label="Category" data-facial-filter="category"><option value="">All categories</option>' +
        kinds.map(k => '<option value="' + e(k) + '"' + (k === filter.category ? ' selected' : '') + '>' + e(kindLabels[k] || k) + '</option>').join('') +
        '</select></label></div>';
      const brandList = brands.map(b => {
        const count = rows.filter(row => row.b === b).length;
        const initials = b.name.split(/\s+/).map(word => word[0]).slice(0,2).join('');
        return '<button type="button" class="fd-brand" data-v-action="facial-brand" data-v-id="' + e(b.id) + '">' +
          '<span class="fd-initials" aria-hidden="true">' + e(initials) + '</span><span class="fd-brand-name">' + mark(b) +
          '<small>' + (count ? count + (count === 1 ? ' product' : ' products') : 'Products pending research') +
          '</small></span><span aria-hidden="true">›</span></button>';
      }).join('');
      const items = rows.filter(({ b, o }) => (!brand || b === brand) && (!filter.category || o.kind === filter.category));
      return '<section class="fd-section" aria-label="Professional skincare">' + (filter.path === 'hybrid' ? '<h2>Professional skincare</h2>' : '') + filters +
        (!brand && !filter.category ? '<div class="fd-brands">' + brandList + '</div>' :
          '<div class="fd-items">' + (items.map(({ b, o }) =>
            '<article class="mmv-product">' + pic(o) + '<div><small>' + e([b.name, visualLabel(o)].filter(Boolean).join(' · ')) + '</small><h3>' + e(o.name) + '</h3><p>' + e(offerPrice(o)) + '</p>' +
            action('Details', 'offer-detail', o.id, { text: true }) +
            action(selected.includes(o.id) ? '✓ Collected' : 'Add to collection', 'facial-item', o.id, { pressed: selected.includes(o.id), disabled: !host.canWrite() }) + '</div></article>').join('') ||
            '<p>No published items match these filters.</p>') + '</div>') + '</section>';
    }
    function devices(vision) {
      const skin = vision.services.find(s => s.id === 'skin');
      const keys = new Set(skin.treatments.map(t => t.group));
      const groups = vision.preferences.filter(g => keys.has(g.key) && g.kind === 'device');
      return '<section class="fd-section"><h2>Facial technology</h2>' + (groups.map(g =>
        '<details class="fd-equipment"><summary>' + e(g.title) + '</summary>' + g.brands.flatMap(b => b.systems.map(s =>
          '<article><h3>' + e(s.name) + '</h3><p>' + e(systemPrice(s)) + '</p>' +
          (s.supplies?.length ? '<p>Supporting supplies: ' + s.supplies.map(x => e(x.name)).join(', ') + '</p>' : '') +
          source(s.source, 'Manufacturer details', s.price?.checkedOn) + '</article>')).join('') + '</details>').join('') || '<p>Equipment research is pending.</p>') + '</section>';
    }
    function discovery(vision, filter) {
      const path = paths.find(p => p.id === filter.path);
      if (!path) return approach();
      const title = path.id === 'hands-on' ? 'Discover your skincare' : path.id === 'hybrid' ? 'Build your facial collection' : 'Explore facial technology';
      const subtitle = path.id === 'hands-on' ? 'Choose a brand to explore its products.' : path.id === 'hybrid' ? 'Explore skincare and equipment for your facials.' : 'Explore devices and their supporting supplies.';
      return '<div class="mmv-content fd-content">' + heading('Facials · ' + path.label, title, subtitle) +
        (path.id === 'device-assisted' ? '' : skincare(vision, filter)) +
        (path.id === 'hands-on' ? '' : devices(vision)) +
        action('Continue planning my services', 'facial-continue', '', { primary: true }) + '</div>';
    }
    return { approach, discovery };
  }
  root.MMFacialDiscovery = { create };
})(window);
