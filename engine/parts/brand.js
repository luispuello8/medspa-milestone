/* Part: brand. Her brand colours, and what she decided about her logo, for the Branding screen.
   Contract: docs/contracts/engine-parts.md, "brand". The founder approved the saved colours for the test site on
   December 7 (plan format 15, engine 1.8.35).

   WHAT IT GIVES
     guide.brand   { colors[], max, palettes[], feel, logo }
       colors     her own colours, in the order she picked them: '#RRGGBB' in capitals, at most `max`
       max        how many colours she can keep (6)
       palettes   the looks the guide already offers ("How should your practice feel?"), for swatches she can tap:
                  [{ id, label, colors[4], chosen }]. `chosen` is true for the look she picked in that decision
       feel       the id of that look, or '' when she has not picked one (or said she has her own colours)
       logo       { step, choice, label, decided, keeps }
                    step     the roadmap decision that holds her answer ('dec:logo'), to open or to save with
                             G.choose(plan, K, 'dec:logo', 'other', day) when she uploads her own
                    choice   '' until she decides, else the option id ('simple', 'designer', 'other')
                    label    the words of her choice
                    decided  true once she has decided
                    keeps    'device': the logo FILE is never in her plan. The screen keeps it on her device
                             (public/companion/device-logo.js) and it never reaches the server

   WHAT IT SAVES (plan.ext.brand), optional
     colors: ['#562B40', ...]   colour codes only. They say nothing about her, so they are part of her online copy.
   The logo file and any note she types are not saved here: the file stays on her device, and a note uses the
   decision's own `detail` (G.choose), which already stays on her device.

   WRITING
     G.setBrandColors(plan, K, ['#562B40', '#AFB59B'])   replaces her colours. An empty list takes them away.
       Anything that is not a list of colour codes changes nothing. Repeats are dropped; the first `max` are kept.

   To extend: the looks are the options of the decision named below in knowledge/guide/guide.json (`palette`).
   A new look there appears here by itself. */
(function (root, install) {
  'use strict';
  // Under Node the engine installs this part (engine/parts/index.js). In a page or the server it installs itself.
  if (typeof module === 'object' && module.exports) module.exports = install;
  else install(root.MMGuide);
})(typeof globalThis === 'object' ? globalThis : this, function (G) {
  'use strict';

  const MAX = 6, COLOR = /^#[0-9A-Fa-f]{6}$/;
  const FEEL = 'dec:brand-feel', LOGO = 'dec:logo';

  /* A list of colour codes, in capitals, without repeats. null when the value is not such a list. */
  function colorsOf(value) {
    if (!Array.isArray(value) || value.some(c => typeof c !== 'string' || !COLOR.test(c))) return null;
    const list = value.map(c => c.toUpperCase());
    return list.filter((c, at) => list.indexOf(c) === at).slice(0, MAX);
  }

  function clean(raw, t) {
    // An old or damaged slice keeps the colours that are colours and drops the rest.
    const kept = colorsOf(t.arr(t.obj(raw).colors).filter(c => typeof c === 'string' && COLOR.test(c)));
    return kept && kept.length ? { colors: kept } : null;
  }

  function read(c, guide, t) {
    const decisions = t.arr(c.k.decisions), saved = t.obj(c.progress.decisions);
    const feelDef = t.obj(decisions.find(d => d && d.id === FEEL)), logoDef = t.obj(decisions.find(d => d && d.id === LOGO));
    const feel = t.obj(saved[FEEL]).option || '', logo = t.obj(saved[LOGO]);
    const palettes = t.arr(feelDef.options).filter(o => o && t.arr(o.palette).length)
      .map(o => ({ id: o.id, label: o.label, colors: o.palette.map(x => String(x).toUpperCase()), chosen: o.id === feel }));
    const option = t.arr(logoDef.options).find(o => o && o.id === logo.option);
    const choice = typeof logo.option === 'string' && (option || logo.option === 'other') ? logo.option : '';
    guide.brand = {
      colors: (clean(c.ext.brand, t) || { colors: [] }).colors, max: MAX, palettes: palettes,
      feel: palettes.some(p => p.chosen) ? feel : '',
      logo: { step: LOGO, choice: choice, label: !choice ? '' : option ? option.label : logoDef.otherLabel || '', decided: !!choice, keeps: 'device' }
    };
  }

  G.extend({
    id: 'brand', gives: ['brand'], clean: clean, read: read,
    // Colour codes only: nothing here is her own words.
    share(slice, t) { return clean(slice, t); },
    commands: {
      setBrandColors(ctx, colors) {
        const list = colorsOf(colors);
        if (!list) return;
        if (list.length) ctx.slice.colors = list; else delete ctx.slice.colors;
      }
    }
  });
});
