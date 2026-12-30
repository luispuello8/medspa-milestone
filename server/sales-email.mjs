/* Emails for the sales path: the welcome after a purchase and the free Mini Opening Plan.
   Presentation only. Every value printed here comes from the server (amounts, dates, sample figures),
   never from text a visitor typed. Brand: plum #583146, cream #FCF8F3, champagne #C9A05F. */
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SERIF = "Georgia,'Times New Roman',serif", SANS = 'Arial,Helvetica,sans-serif';
export const usd = n => '$' + Math.round(n).toLocaleString('en-US');
export const longDate = ms => new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' }).format(new Date(ms));

function safeHref(link) {
  const u = new URL(link);
  if (u.protocol !== 'https:' || u.username || u.password) throw Error('Invalid email link');
  return u.href;
}

/* rows: [{label, value}] ; steps: [string] or [{why, do, app}] (Build 202) ; chips: [string] */
function stepCard(s, i) {
  if (typeof s === 'string') return `<p style="margin:0 0 8px;font:16px/24px ${SANS};color:#2A1D23;"><span style="display:inline-block;width:24px;height:24px;border-radius:12px;background:#583146;color:#FCF8F3;text-align:center;font:bold 13px/24px ${SANS};margin-right:8px;">${i + 1}</span>${esc(s)}</p>`;
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;margin:0 0 10px;border:1px solid #EADFD6;border-radius:12px;background:#FFFFFF;"><tr><td style="padding:12px 14px;">`
    + `<p style="margin:0 0 4px;font:bold 12.5px/18px ${SANS};color:#9A5667;">${esc(s.why)}</p>`
    + `<p style="margin:0;font:bold 16px/23px ${SANS};color:#2A1D23;"><span style="display:inline-block;width:22px;height:22px;border-radius:11px;background:#583146;color:#FCF8F3;text-align:center;font:bold 12px/22px ${SANS};margin-right:8px;">${i + 1}</span>${esc(s.do)}</p>`
    + `<p style="margin:8px 0 0;padding:8px 10px;border-radius:10px;background:#EEF2EC;font:14px/21px ${SANS};color:#2F3D2B;"><b style="color:#64795D;">In the app:</b> ${esc(s.app)}</p>`
    + `</td></tr></table>`;
}
const stepText = (s, i) => (i + 1) + '. ' + (typeof s === 'string' ? s : s.do + '\n   ' + s.why + '.\n   In the app: ' + s.app);
function shell({ preheader, eyebrow, heading, intro, attached = null, chips = [], rows = [], stepsTitle = '', steps = [], button, note = '', footer }) {
  /* Build 203: a quiet card that says what the attached PDF holds. */
  const attachedHtml = attached ? `<tr><td class="pad" style="padding:0 32px 18px;"><div style="border:1px solid #E7D7B8;border-left:3px solid #C9A05F;border-radius:12px;background:#FBF5EA;padding:13px 16px;"><p style="margin:0 0 4px;font:bold 12px/18px ${SANS};letter-spacing:.08em;color:#8A6A2F;">${esc(attached.title)}</p><p style="margin:0;font:15px/22px ${SANS};color:#2A1D23;">${esc(attached.text)}</p></div></td></tr>` : '';
  const chipHtml = chips.length ? `<tr><td class="pad" style="padding:0 32px 14px;">${chips.map(c => `<span style="display:inline-block;margin:0 6px 6px 0;padding:4px 10px;border:1px solid #E4D3D9;border-radius:999px;background:#FFFFFF;font:13px/18px ${SANS};color:#583146;">${esc(c)}</span>`).join('')}</td></tr>` : '';
  const rowHtml = rows.length ? `<tr><td style="padding:4px 32px 18px;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;border:1px solid #EADFD6;border-radius:12px;background:#FFFFFF;">${rows.map((r, i) => `<tr><td style="padding:11px 16px;${i ? 'border-top:1px solid #F1E8E1;' : ''}font:15px/22px ${SANS};color:#6D5F65;">${esc(r.label)}</td><td align="right" style="padding:11px 16px;${i ? 'border-top:1px solid #F1E8E1;' : ''}font:bold 15px/22px ${SANS};color:#2A1D23;white-space:nowrap;">${esc(r.value)}</td></tr>`).join('')}</table></td></tr>` : '';
  const stepHtml = steps.length ? `<tr><td style="padding:4px 32px 10px;"><p style="margin:0 0 8px;font:bold 12px/18px ${SANS};letter-spacing:.08em;color:#583146;">${esc(stepsTitle)}</p>${steps.map(stepCard).join('')}</td></tr>` : '';
  const btn = button ? `<tr><td style="padding:14px 32px 8px;"><a href="${esc(safeHref(button.href))}" style="display:block;background:#583146;border-radius:12px;color:#FCF8F3;font:bold 16px/24px ${SANS};padding:15px 20px;text-align:center;text-decoration:none;">${esc(button.label)}</a></td></tr>` : '';
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(heading)}</title>
<style>@media only screen and (max-width:480px){.pad{padding-left:18px!important;padding-right:18px!important}.h{font-size:28px!important;line-height:33px!important}}</style></head>
<body style="margin:0;padding:0;background:#FCF8F3;color:#2A1D23;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;background:#FCF8F3;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:580px;background:#FFFDF9;border:1px solid #EADFD6;border-radius:18px;">
<tr><td class="pad" style="padding:26px 32px 6px;font:bold 13px/18px ${SERIF};letter-spacing:.16em;color:#583146;">MEDSPA MILESTONE</td></tr>
<tr><td class="pad" style="padding:14px 32px 0;font:bold 12px/18px ${SANS};letter-spacing:.08em;color:#9A5667;">${esc(eyebrow)}</td></tr>
<tr><td class="pad h" style="padding:4px 32px 8px;font:32px/38px ${SERIF};color:#2A1D23;">${esc(heading)}</td></tr>
<tr><td class="pad" style="padding:0 32px 18px;font:16px/25px ${SANS};color:#2A1D23;">${esc(intro).replace(/\n/g, '<br>')}</td></tr>
${attachedHtml}${chipHtml}${rowHtml}${stepHtml}${btn}
${note ? `<tr><td class="pad" style="padding:10px 32px 4px;font:14px/21px ${SANS};color:#6D5F65;">${esc(note)}</td></tr>` : ''}
<tr><td class="pad" style="padding:18px 32px 26px;font:12.5px/19px ${SANS};color:#8A7C82;border-top:1px solid #F1E8E1;">${footer}</td></tr>
</table></td></tr></table></body></html>`;
  const text = 'MEDSPA MILESTONE\n\n' + eyebrow + '\n' + heading + '\n\n' + intro +
    (attached ? '\n\n' + attached.title + '\n' + attached.text : '') +
    (rows.length ? '\n\n' + rows.map(r => r.label + ': ' + r.value).join('\n') : '') +
    (chips.length ? '\n\nFrom what you picked: ' + chips.join(', ') : '') +
    (steps.length ? '\n\n' + stepsTitle + '\n' + steps.map(stepText).join('\n') : '') +
    (button ? '\n\n' + button.label.toUpperCase() + '\n' + safeHref(button.href) : '') +
    (note ? '\n\n' + note : '') + '\n\n' + footer.replace(/<br>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
  return { html, text };
}

const NOT_ADVICE = 'Planning guidance, not legal, medical or tax advice. Sample figures are estimates, not quotes.';

export function renderWelcomeEmail({ link, amountCents, paidAt, accessUntil, support }) {
  const body = shell({
    preheader: 'Payment received. Your plan is ready to build.',
    eyebrow: 'YOU’RE IN',
    heading: 'Your opening plan is ready to build.',
    intro: 'Thank you for choosing Medspa Milestone. Answer a few questions and your plan opens with Ember, your guide, ready to walk you through it.',
    rows: [
      { label: 'Paid', value: usd(amountCents / 100) + ', one payment' },
      { label: 'Date', value: longDate(paidAt) },
      { label: 'Access until', value: longDate(accessUntil) },
      { label: 'Renewal', value: 'None. No subscription.' }
    ],
    stepsTitle: 'WHAT HAPPENS NEXT',
    steps: ['Answer a few questions about your practice. About 3 minutes.', 'Your plan opens with a short tour from Ember.', 'Download your Opening Binder PDF any time.'],
    button: { label: 'Build my plan', href: link },
    note: 'This link signs you in for the next 7 days. Keep this email private. Changed your mind? Reply within 14 days of purchase for a full refund.',
    footer: 'Questions? Reply to this email or write to ' + esc(support) + '.<br>' + NOT_ADVICE + '<br>You received this email because you bought Medspa Milestone with this address. Stripe sends your receipt separately.'
  });
  return { subject: 'You’re in. Your Medspa Milestone plan is ready to build', ...body };
}

export function renderMiniPlanEmail({ plan, startLink, unsubscribeLink, support, tips, attached = false }) {
  const body = shell({
    preheader: plan.label + ': ' + usd(plan.bills) + ' a month in bills, about ' + plan.coverPerWeek + ' visits a week to cover them.',
    eyebrow: 'YOUR FREE STARTER OPENING PLAN',
    heading: 'Your ' + plan.label.toLowerCase() + ' plan, from what you picked.',
    intro: plan.ember,
    attached: attached ? { title: 'ATTACHED: YOUR 7-PAGE STARTER OPENING PLAN', text: 'Your numbers, an opening budget at checked prices, your 7 milestones, a suite tour sheet to print and a safety starter with sources.' } : null,
    chips: plan.chips || [],
    rows: [
      { label: 'Estimated monthly bills', value: usd(plan.bills) + ' / mo' },
      { label: 'What you’d have left', value: (plan.net < 0 ? '-' : '+') + usd(Math.abs(plan.net)) + ' / mo' },
      { label: 'Visits a week to cover your bills', value: 'about ' + plan.coverPerWeek }
    ],
    stepsTitle: 'YOUR NEXT THREE STEPS',
    steps: plan.steps,
    button: { label: 'Build my full opening plan · $89', href: startLink },
    note: 'Sample figures for ' + plan.article + ' ' + plan.label.toLowerCase() + ', after supplies and before taxes. The full plan uses your real rent, prices and gear.',
    footer: 'You asked for this Starter Opening Plan on medspamilestone.com. ' + (tips ? 'You also asked for opening tips. <a href="' + esc(safeHref(unsubscribeLink)) + '" style="color:#583146;">Stop tips</a>.' : 'We won’t send you anything else unless you ask.') + '<br>Questions? Write to ' + esc(support) + '.<br>' + NOT_ADVICE
  });
  return { subject: 'Your Starter Opening Plan: ' + plan.label, ...body };
}

/* Build 351: the three emails of "Ask Luis a question" on a guide. The reader's words are printed as text (shell
   escapes every value) and are never used as a link.
   Build 352: row labels are one short word. A long label wraps badly beside a long value on a phone. */
/* Build 357: a guide may open the box with a question from Luis (starter), so her words can be an answer. Words that
   end in a question mark are "your question"; anything else is "what you wrote". */
const isQuestion = s => /\?\s*$/.test(String(s || ''));
export function renderQuestionConfirmEmail({ question, headline, confirmLink, support, starter = '' }) {
  const asks = isQuestion(question), asked = starter ? [{ label: 'Asked', value: starter }] : [];
  const body = shell({
    preheader: asks ? 'One tap sends your question to Luis.' : 'One tap sends it to Luis.',
    eyebrow: asks ? 'YOUR QUESTION FOR LUIS' : 'FOR LUIS',
    heading: asks ? 'Is this your question?' : 'Is this what you wrote?',
    intro: '“' + question + '”',
    rows: [...asked, { label: 'Guide', value: headline }],
    button: { label: 'Yes, send it to Luis', href: confirmLink },
    note: 'This step shows us you are a real person. If you did not ' + (asks ? 'ask' : 'write') + ' this, ignore this email. Nothing is sent without your tap.',
    footer: (asks ? 'You asked a question' : 'You wrote to Luis') + ' on medspamilestone.com.<br>Questions? Write to ' + esc(support) + '.'
  });
  return { subject: asks ? 'One tap to send your question to Luis' : 'One tap to send it to Luis', ...body };
}

/* Build 357: the one email of The Future Founders Club invitation. She is on the list only after this tap. */
export function renderClubConfirmEmail({ confirmLink, support }) {
  const body = shell({
    preheader: 'One tap and you are in.',
    eyebrow: 'THE FUTURE FOUNDERS CLUB',
    heading: 'Join the Club?',
    intro: 'For the woman who knows she wants something of her own, even if she hasn’t figured out how to get there yet.',
    button: { label: 'Yes, add me', href: confirmLink },
    note: 'This step shows us you are a real person. If you did not ask to join, ignore this email. Nothing happens without your tap.',
    footer: 'You asked to join The Future Founders Club on medspamilestone.com.<br>Questions? Write to ' + esc(support) + '.'
  });
  return { subject: 'One tap to join The Future Founders Club', ...body };
}

export function renderQuestionNotifyEmail({ name, email, question, headline, join, reviewLink, starter = '' }) {
  const asks = isQuestion(question), asked = starter ? [{ label: 'Asked', value: starter }] : [];
  const body = shell({
    preheader: name + (asks ? ' asked a question on a guide.' : ' wrote to you on a guide.'),
    eyebrow: asks ? 'A NEW QUESTION' : 'A NEW NOTE',
    heading: name + (asks ? ' asked a question.' : ' wrote to you.'),
    intro: '“' + question + '”',
    rows: [...asked, { label: 'Guide', value: headline }, { label: 'Email', value: email }, { label: 'Club', value: join ? 'Yes, asked to join' : 'No' }],
    button: { label: 'Answer it', href: reviewLink },
    note: 'Your answer goes on the guide with the first name, and to their inbox. Nothing shows until you post it. Keep this email: the button is the way back to this question.',
    footer: 'This was confirmed from the reader’s own inbox.'
  });
  return { subject: (asks ? 'New question from ' : 'New note from ') + name + ': ' + headline, ...body };
}

export function renderQuestionAnswerEmail({ name, question, answer, headline, postLink, callLink, unsubscribeLink, join, support }) {
  const asks = isQuestion(question);
  const body = shell({
    preheader: asks ? 'Luis answered your question.' : 'Luis wrote back.',
    eyebrow: asks ? 'LUIS ANSWERED' : 'LUIS WROTE BACK',
    heading: asks ? 'Here is your answer, ' + name + '.' : 'Luis wrote back, ' + name + '.',
    intro: answer,
    rows: [{ label: asks ? 'Question' : 'Yours', value: question }, { label: 'Guide', value: headline }],
    button: { label: 'See it on the guide', href: postLink },
    footer: 'Want to talk it through? <a href="' + esc(safeHref(callLink)) + '" style="color:#583146;">Book a free 15-minute call with Luis</a>.<br>' + (asks ? 'You asked this question' : 'You wrote this') + ' on medspamilestone.com. ' + (join ? 'You also asked to join The Future Founders Club. <a href="' + esc(safeHref(unsubscribeLink)) + '" style="color:#583146;">Leave the club</a>.' : 'We won’t send you anything else unless you ask.') + '<br>Questions? Write to ' + esc(support) + '.'
  });
  return { subject: asks ? 'Luis answered your question' : 'Luis wrote back', ...body };
}
