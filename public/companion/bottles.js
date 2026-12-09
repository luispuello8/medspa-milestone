/* Our own bottles (Claude, Build 163), from the approved Services shelf mockup (docs/mockups/services-shelf).
   A skincare product with no photo of its own is drawn as a bottle: one shape per kind of product (a pump cleanser,
   a dropper serum, a jar mask, a tall toner bottle), colored in its line's tones. No logo, no label words, nothing
   copied from a photo: it is an illustration, and the screens say so.

   MMBottles.svg(product) returns the drawing, or '' when the product is not skincare.
   MMBottles.look(product) returns [shape, role] (for tests and notes).

   Every shape is drawn in a 56 by 64 box and stands on y = 59. A tone is [body, cap]. */
(function (root) {
  'use strict';
  /* A line's tones by role: main (cleansers), light (toners, activators), alt (moisturizers, exfoliants), dark
     (serums, treatments), deep (masks), cool (sunscreens, mists), metal (eye care). Face Reality and Circadia carry
     the tones from the approved mockup; every other line gets one of our house palettes, the same one every time. */
  const LINES = {
    'brand:face-reality': {main: ['#F7F3EA', '#E4DCCD'], light: ['#FCFBF8', '#E9E3D8'], alt: ['#C9D1EB', '#B4BEDD'], dark: ['#52647A', '#3C4B5D'], deep: ['#51494A', '#3A3334'], cool: ['#C5D4DF', '#AFC1CE'], metal: ['#C2C8CE', '#A8B0B8']},
    'brand:circadia': {main: ['#FBFBFA', '#E6E8EC'], light: ['#FBFBFA', '#E6E8EC'], alt: ['#C7D5E8', '#AFC1DA'], dark: ['#2C4767', '#1F3550'], deep: ['#2C4767', '#1F3550'], cool: ['#5B7CA3', '#48678C'], metal: ['#C7D5E8', '#AFC1DA']}
  };
  const HOUSE = [
    {main: ['#F3E9DA', '#D9C7AE'], light: ['#FBF8F2', '#E6DCCB'], alt: ['#E9D3C3', '#D4B8A4'], dark: ['#8A6A55', '#6F5443'], deep: ['#4E3B33', '#3A2B25'], cool: ['#DCE3DD', '#C3CEC6'], metal: ['#C9C2B8', '#AFA79C']},
    {main: ['#F6E4E1', '#E5C9C4'], light: ['#FCF7F5', '#EADBD7'], alt: ['#EBC9CF', '#D9AEB6'], dark: ['#9C5D6B', '#7E4654'], deep: ['#5A2A3F', '#45202F'], cool: ['#E3E6EE', '#C9CEDC'], metal: ['#CFC6C8', '#B4AAAD']},
    {main: ['#E8EEE4', '#CCD8C6'], light: ['#FAFBF7', '#E1E7DC'], alt: ['#CFDCCB', '#B6C8B2'], dark: ['#5F7A62', '#4A624D'], deep: ['#34463A', '#26352B'], cool: ['#DCE6EA', '#C3D2D8'], metal: ['#C7CCC5', '#ACB2AA']},
    {main: ['#F2F2F0', '#D9D9D6'], light: ['#FFFFFF', '#E6E6E3'], alt: ['#D7DCE3', '#BCC4CF'], dark: ['#3D4A5C', '#2C3747'], deep: ['#222831', '#161B22'], cool: ['#CFDDE6', '#B5C8D5'], metal: ['#BFC3C8', '#A4A9AF']},
    {main: ['#F4E6CF', '#DDC6A2'], light: ['#FBF6EC', '#E8DCC6'], alt: ['#E7C9A0', '#D2AF80'], dark: ['#9A6324', '#7C4E1B'], deep: ['#4D3220', '#3A2517'], cool: ['#E2E4DA', '#C9CCBE'], metal: ['#CDBFA8', '#B2A38B']}
  ];
  const hash = s => Array.from(String(s || '')).reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  const tonesOf = brand => LINES[brand] || HOUSE[brand ? hash(brand) % HOUSE.length : 0];
  const SKIN = new Set(['cleanser', 'exfoliant', 'mask', 'serum', 'moisturiser', 'spf', 'treatment', 'activator', 'toner']);
  const ounces = q => !q || q.amount == null ? 0 : /^oz$/i.test(q.unit || '') ? Number(q.amount) : /^ml$/i.test(q.unit || '') ? Number(q.amount) / 29.57 : 0;
  /* Shapes a line is known for (from the mockup): Face Reality serums are slim tubes, its masks large tubes. */
  const SHAPES = {'brand:face-reality': {serum: 'tube-slim', mask: 'tube-large'}};

  /* Which bottle: the kind of product first, then its name and size. */
  function look(p) {
    p = p || {};
    const n = String(p.name || '').toLowerCase(), oz = ounces(p.quantity);
    const c = p.category === 'exfoliant' && (p.tags || []).includes('enzyme') ? 'enzyme' : p.category || '';
    const own = (SHAPES[p.brand] || {})[c];
    let out;
    if (/\bmist\b|spray/.test(n)) out = ['cylinder', 'cool'];
    else if (c === 'toner' || c === 'activator' || /\btoner\b|tonic|essence/.test(n)) out = ['bottle', 'light'];
    else if (c === 'cleanser') out = /oil|milk/.test(n) ? ['pump', 'light'] : ['tube-large', 'main'];
    else if (c === 'enzyme') out = ['jar', 'alt'];
    else if (c === 'exfoliant') out = /peel|acid|solution|resurfac/.test(n) ? ['bottle', 'light'] : /powder|polish/.test(n) ? ['jar', 'alt'] : ['tube-medium', 'alt'];
    else if (c === 'mask') out = /sheet|patch/.test(n) ? ['patch', 'deep'] : /clay|mud|cream|balm|jelly|enzyme|peel/.test(n) ? ['jar', 'deep'] : ['tube-large', 'deep'];
    else if (c === 'serum') out = oz > 1.5 ? ['pump', 'dark'] : ['dropper', 'dark'];
    else if (c === 'moisturiser') out = /\beye\b/.test(n) ? ['tube-small', 'metal'] : /cream|balm/.test(n) && (!oz || oz < 2.2) ? ['jar', 'alt'] : /lotion|fluid|milk/.test(n) ? ['pump', 'alt'] : ['tube-medium', 'alt'];
    else if (c === 'spf') out = /mineral|tint/.test(n) ? ['tube-slim', 'cool'] : ['tube-medium', 'cool'];
    else if (c === 'treatment') out = /gel/.test(n) ? ['tube-small', 'dark'] : ['tube-medium', 'dark'];
    else out = ['bottle', 'main'];
    if (own && !/\bmist\b|spray/.test(n)) out = [own, out[1]];
    return out;
  }

  const lum = hex => { const v = parseInt(hex.slice(1), 16); return (0.299 * (v >> 16) + 0.587 * (v >> 8 & 255) + 0.114 * (v & 255)) / 255; };
  function draw(shape, tone) {
    const body = tone[0], cap = tone[1], dark = lum(body) < 0.55;
    const ink = dark ? 'rgba(255,255,255,.62)' : 'rgba(70,60,72,.30)', shine = 'rgba(255,255,255,' + (dark ? '.16' : '.6') + ')', edge = dark ? 'none' : 'rgba(90,70,70,.16)';
    const label = (x, y, w) => '<circle cx="' + x + '" cy="' + (y - 4.2) + '" r="1.5" fill="none" stroke="' + ink + '" stroke-width=".7"/><rect x="' + (x - w / 2) + '" y="' + y + '" width="' + w + '" height="1.5" rx=".75" fill="' + ink + '"/><rect x="' + (x - w * .3) + '" y="' + (y + 3.2) + '" width="' + (w * .6) + '" height="1.2" rx=".6" fill="' + ink + '" opacity=".7"/>';
    /* A squeeze tube that stands on its cap: crimped seal on top, body, flip cap below. */
    const tube = (top, wTop, wBot, bodyBottom, capW) => {
      const x = 28, l = x - wTop / 2, r = x + wTop / 2, bl = x - wBot / 2, br = x + wBot / 2, n = Math.round(wTop / 2.4);
      let ticks = '';
      for (let i = 1; i < n; i++) ticks += '<path d="M' + (l + i * wTop / n) + ' ' + (top - 3) + 'v2.6" stroke="rgba(0,0,0,.10)" stroke-width=".5"/>';
      return '<path d="M' + (l - .8) + ' ' + (top - 3.4) + 'h' + (wTop + 1.6) + 'v3.4h-' + (wTop + 1.6) + 'z" fill="' + cap + '"/>' + ticks +
        '<path d="M' + l + ' ' + top + 'H' + r + 'L' + br + ' ' + (bodyBottom - 1.5) + 'Q' + br + ' ' + bodyBottom + ' ' + (br - 1.5) + ' ' + bodyBottom + 'H' + (bl + 1.5) + 'Q' + bl + ' ' + bodyBottom + ' ' + bl + ' ' + (bodyBottom - 1.5) + 'Z" fill="' + body + '" stroke="' + edge + '" stroke-width=".6"/>' +
        '<path d="M' + (l + 1.8) + ' ' + (top + 1.2) + 'L' + (bl + 2) + ' ' + (bodyBottom - 1.6) + 'h' + (wBot * .15) + 'L' + (l + 1.8 + wTop * .15) + ' ' + (top + 1.2) + 'Z" fill="' + shine + '"/>' +
        '<rect x="' + (x - capW / 2) + '" y="' + (bodyBottom - .2) + '" width="' + capW + '" height="' + (59.2 - bodyBottom) + '" rx="1.6" fill="' + cap + '" stroke="' + edge + '" stroke-width=".6"/>' +
        '<path d="M' + (x - capW / 2 + 1) + ' ' + (bodyBottom + 2.2) + 'h' + (capW - 2) + '" stroke="rgba(0,0,0,.08)" stroke-width=".6"/>' + label(x, top + (bodyBottom - top) * .46, wTop * .48);
    };
    if (shape === 'tube-large') return tube(9, 25, 27, 47, 23);
    if (shape === 'tube-medium') return tube(20, 22, 23.5, 48, 19);
    if (shape === 'tube-small') return tube(29, 13, 14, 46, 11.5);
    if (shape === 'tube-slim') return tube(11, 13, 14, 41, 11.5);
    if (shape === 'bottle') return '<rect x="20.5" y="6" width="15" height="10" rx="2.2" fill="' + cap + '" stroke="' + edge + '" stroke-width=".6"/><rect x="16.5" y="15" width="23" height="44" rx="5.5" fill="' + body + '" stroke="' + edge + '" stroke-width=".6"/><rect x="18.8" y="18" width="3.6" height="38" rx="1.8" fill="' + shine + '"/>' + label(28, 35, 11);
    if (shape === 'cylinder') return '<rect x="21" y="6" width="14" height="13" rx="2" fill="' + cap + '" stroke="' + edge + '" stroke-width=".6"/><rect x="21" y="18" width="14" height="41" rx="2.2" fill="' + body + '" stroke="' + edge + '" stroke-width=".6"/><rect x="22.8" y="20" width="2.6" height="37" rx="1.3" fill="' + shine + '"/>' + label(28, 37, 8);
    if (shape === 'pump') return '<rect x="26" y="6" width="4" height="8" fill="' + cap + '" stroke="' + edge + '" stroke-width=".6"/><path d="M21 3.5h11a2 2 0 0 1 2 2v2H21z" fill="' + cap + '" stroke="' + edge + '" stroke-width=".6"/><rect x="22" y="13" width="12" height="5" rx="1.5" fill="' + cap + '" stroke="' + edge + '" stroke-width=".6"/><rect x="17.5" y="17.5" width="21" height="41.5" rx="5" fill="' + body + '" stroke="' + edge + '" stroke-width=".6"/><rect x="19.8" y="21" width="3.4" height="35" rx="1.7" fill="' + shine + '"/>' + label(28, 36, 10);
    if (shape === 'dropper') return '<path d="M24.5 9a3.5 3.5 0 0 1 7 0v9h-7z" fill="' + cap + '"/><rect x="22.5" y="17" width="11" height="9" rx="1.6" fill="' + cap + '"/><path d="M23.5 26h9l5.5 5.5V55a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4V31.5z" fill="' + body + '" stroke="' + edge + '" stroke-width=".6"/><rect x="20.2" y="34" width="3.2" height="21" rx="1.6" fill="' + shine + '"/>' + label(28, 44, 10);
    if (shape === 'jar') return '<rect x="12.5" y="31" width="31" height="11" rx="2.6" fill="' + cap + '" stroke="' + edge + '" stroke-width=".6"/><path d="M14 41.5h28V55a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4z" fill="' + body + '" stroke="' + edge + '" stroke-width=".6"/><rect x="16.2" y="44" width="3.2" height="12" rx="1.6" fill="' + shine + '"/>' + label(28, 51, 11);
    if (shape === 'patch') return '<rect x="14" y="24" width="28" height="35" rx="3" fill="' + body + '" stroke="' + edge + '" stroke-width=".6"/><rect x="14" y="24" width="28" height="7" rx="3" fill="' + cap + '"/><circle cx="22.5" cy="41" r="3.4" fill="' + cap + '"/><circle cx="33.5" cy="41" r="3.4" fill="' + cap + '"/><circle cx="28" cy="51" r="3.4" fill="' + cap + '"/>';
    return '';
  }

  /* The drawing, decorative (the product's name is always beside it). */
  function svg(p) {
    p = p || {};
    if (p.kind === 'system' || !SKIN.has(p.category)) return '';
    const [shape, role] = look(p), tones = tonesOf(p.brand), tone = tones[role] || tones.main;
    // A short shape (a jar, a patch, a small tube) gets a shorter frame, so it fills a small thumbnail too.
    const top = {jar: 20, patch: 17, 'tube-small': 18}[shape] || 1, width = Math.min(46, 62 - top), left = 28 - width / 2;
    return '<svg class="mmv-bottle" viewBox="' + left + ' ' + top + ' ' + width + ' ' + (62 - top) + '" aria-hidden="true" focusable="false" data-bottle="' + shape + '"><ellipse cx="28" cy="59.6" rx="14" ry="1.8" fill="rgba(60,40,40,.13)"/>' + draw(shape, tone) + '</svg>';
  }
  root.MMBottles = {svg, look, tonesOf};
})(typeof window !== 'undefined' ? window : globalThis);
