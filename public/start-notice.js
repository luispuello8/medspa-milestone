// One short sequence per visit. The CTA always leads to the existing page content.
(() => {
  const $ = selector => document.querySelector(selector);
  // Buy-links wires this native link like the hero, retaining the referral and calculator choices.
  const quick = $('#mm-quick');
  function busy() {
    return document.hidden || innerHeight < 440 ||
      !!$('dialog[open], #mini-sheet:not([hidden]), #try-sheet:not([hidden])') ||
      document.activeElement?.matches('input,textarea,select,[contenteditable="true"],iframe');
  }
  function quickState() {
    quick.hidden = !window.MMBuy?.link || !document.body.classList.contains('past-hero') || busy();
  }
  const changes = new MutationObserver(() => {
    quickState();
    if (busy()) $('.mm-notice')?.setAttribute('hidden', '');
  });
  for (const el of document.querySelectorAll('body,dialog,#mini-sheet,#try-sheet'))
    changes.observe(el, {attributes:true,attributeFilter:['class','open','hidden']});
  for (const event of ['focusin','focusout','visibilitychange']) document.addEventListener(event, quickState);
  window.addEventListener('resize', quickState);
  quickState();

  const stopKey = 'mm-start-notices-dismissed';
  try { if (sessionStorage.getItem(stopKey)) return; } catch {}
  const card = document.createElement('aside');
  card.className = 'mm-notice';
  card.hidden = true;
  card.setAttribute('aria-label', 'Medspa Milestone highlights');
  card.innerHTML = `
    <a>
      <svg viewBox="0 0 52 52" aria-hidden="true" fill="none">
        <rect x="1" y="1" width="50" height="50" rx="16" fill="#583146"/>
        <circle cx="35" cy="15" r="10" fill="#d3ac66" opacity=".11"/>
        <path d="M10 37h8v-6h8v-6h8v-5h7" stroke="#f4d499" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M37 7c0 4-5 5-3 9 1 2 4 2 5 0 2-3-1-5-2-9" fill="#f1c277"/>
        <path d="M37 12c0 2-3 3-1 5 2 1 3-2 1-5" fill="#fff8e7"/>
        <path d="m17 13 1 3 3 1-3 1-1 3-1-3-3-1 3-1z" fill="#ffefca"/>
      </svg>
      <span><small></small><strong></strong><span class="mn-link"></span></span>
    </a>
    <button type="button" aria-label="Dismiss all highlights">×</button>`;
  document.body.append(card);
  const link = card.querySelector('a');
  const picks = [
    ['Medspa Milestone', 'Try the app with a sample suite', 'Explore the free demo', 'try', '#try-go'],
    ['Inside the bundle', 'Your 9-chapter Opening Binder', 'See a sample binder', 'take-home', '.out-case'],
    ['Founder Field Kit', '15 designs for opening day', 'Preview the designs', 'take-home', '.out-browse']
  ];
  const sale = ['Recent purchase', 'Someone purchased Medspa Milestone', 'See what’s included', 'take-home', '#out-title'];
  let index = 0, showTimer, hideTimer, stopped = false, active;
  function blocked() {
    return busy() || !!$('#try-screen iframe');
  }
  function hide() {
    clearTimeout(hideTimer);
    card.hidden = true;
  }
  function dismiss() {
    stopped = true;
    clearTimeout(showTimer);
    hide();
    try { sessionStorage.setItem(stopKey, '1'); } catch {}
  }
  function autoHide() {
    if (card.hidden || stopped) return;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!card.matches(':focus-within') && !card.matches(':hover')) hide();
    }, 8500);
  }
  // Try a little higher if tour controls or an existing button occupy the corner.
  function place() {
    card.style.marginBottom = '';
    const rect = card.getBoundingClientRect();
    let bottom = rect.bottom;
    const controls = [...document.querySelectorAll('a[href],button,input,textarea,select,summary,iframe,[role="slider"]')]
      .filter(el => !card.contains(el) && !el.closest('[inert]'))
      .map(el => el.getBoundingClientRect())
      .filter(r => r.width && r.height && r.left < rect.right && r.right > rect.left)
      .sort((a,b) => b.bottom - a.bottom);
    for (const r of controls) {
      if (r.top < bottom + 4 && r.bottom > bottom - rect.height - 12) bottom = r.top - 12;
    }
    if (rect.bottom - bottom > 186 || bottom - rect.height < innerHeight / 2) return false;
    card.style.marginBottom = (rect.bottom - bottom) + 'px';
    return true;
  }
  // No polling, no identity and no fabricated names, locations or timestamps.
  async function recent() {
    if (!window.MMBuy?.link || window.MMBuy.link.includes('/test_')) return false;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2200);
    try {
      const response = await fetch('/api/buy/recent', {credentials:'omit', cache:'no-store', signal:controller.signal});
      return response.ok && (await response.json()).recent === true;
    } catch { return false; }
    finally { clearTimeout(timeout); }
  }
  let checked = false;
  async function show() {
    if (stopped || index >= picks.length) return;
    showTimer = setTimeout(show, 30000);
    if (blocked() || !card.hidden) return;
    if (!checked) {
      checked = true;
      if (await recent()) picks[0] = sale;
      if (stopped || blocked()) return;
    }
    active = picks[index];
    const [label, title, action, section, target] = active;
    if (!$(target) || $(target).hidden) { index++; return; }
    link.href = '#' + section;
    link.querySelector('small').textContent = label;
    link.querySelector('strong').textContent = title;
    link.querySelector('.mn-link').textContent = action;
    card.hidden = false;
    if (!place()) { hide(); return; }
    index++;
    autoHide();
  }
  link.onclick = e => {
    e.preventDefault();
    const dest = $(active[4]);
    dismiss();
    if (!dest) return;
    if (dest.matches('.out-browse')) { dest.focus({preventScroll:true}); dest.click(); return; }
    if (!dest.matches('button')) dest.tabIndex = -1;
    dest.focus({preventScroll:true});
    dest.scrollIntoView({block:'center', behavior:'instant'});
  };
  card.querySelector('button').onclick = dismiss;
  card.onmouseleave = autoHide;
  card.onfocusout = autoHide;
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !card.hidden) dismiss(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) hide(); });
  document.addEventListener('focusin', e => { if (!card.contains(e.target)) hide(); });
  window.addEventListener('scroll', () => { if (!card.matches(':focus-within')) hide(); }, {passive:true});
  window.addEventListener('resize', hide);
  document.addEventListener('click', e => { if (!card.contains(e.target)) hide(); });
  showTimer = setTimeout(show, 30000);
})();
