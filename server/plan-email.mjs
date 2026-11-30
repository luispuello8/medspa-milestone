/* Requested-plan email presentation. No recommendation, access or delivery rules. */
const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const line=value=>typeof value==='string'?value.replace(/[\u0000-\u001f\u007f]+/g,' ').trim():'';

function preparedDate(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return '';
 const day=new Date(value+'T00:00:00Z');
 if(!Number.isFinite(day.getTime())||day.toISOString().slice(0,10)!==value)return '';
 return new Intl.DateTimeFormat('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'}).format(day);
}

export function renderPlanEmail({link,firstName='',services='',title='',action='',why='',hasReport=false,asOf='',preview=false,guideAttached=false}={}){
 const safeLink=new URL(link);
 if(safeLink.protocol!=='https:'||safeLink.username||safeLink.password)throw Error('Invalid email link');
 const name=line(firstName).slice(0,60),date=preparedDate(asOf);
 const heading=name?name+', your plan is ready.':'Your plan is ready.';
 const intro=hasReport
  ?'Your branded launch report is attached. Start with one useful step, then keep building your plan at your own pace.'
  :'We organized a starting plan around your answers. Start with one useful step, then keep building at your own pace.';
 const priorityTitle=line(title)||'One useful next step',priorityAction=line(action),reason=line(why),serviceList=line(services);
 const attachment=hasReport?'\n\nYOUR REPORT\nmedspa-milestone-launch-plan.pdf'+(date?' · Prepared '+date:'')+'\nKeep or print this snapshot of your roadmap, decisions and questions to confirm. Your interactive plan continues as you make progress.'+(guideAttached?'\n\nYOUR OPENING GUIDE\nmedspa-milestone-opening-guide.pdf\nOne thing to do today, your next four weeks, and messages you can send.':''):'';
 const privacy=hasReport
  ?'Keep this email private. Your PDF does not contain this private sign-in link.'
  :'Keep this email private. It contains your private sign-in link.';
 const text=(preview?'FICTIONAL EMAIL PREVIEW — no message was sent and no sign-in link is active.\n\n':'')+
  'MEDSPA MILESTONE\n\n'+heading+'\n\n'+intro+
  (serviceList?'\n\nYour planned services: '+serviceList:'')+
  '\n\nSTART HERE\n'+priorityTitle+(priorityAction?'\n'+priorityAction:'')+
  (reason?'\n\nWhy this comes first: '+reason:'')+
  '\n\nOPEN MY ACTION PLAN\n'+(preview?'[Preview only — button disabled]':safeLink.href)+
  '\n\nThis private, one-time link is valid for 30 minutes. If it expires, request a new link from Medspa Milestone.\n'+privacy+
  attachment+'\n\nYour dream. Your practice. One milestone at a time.\n\nPlanning guidance, not professional approval.\nYou received this email because a plan link was requested for this address. If you did not request it, ignore it.';
 const buttonStyle='display:block;background-color:#64795D;border:1px solid #64795D;border-radius:10px;color:#FFFFFF;font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:bold;line-height:24px;padding:15px 20px;text-align:center;text-decoration:none;';
 const button=preview
  ?'<span aria-disabled="true" style="'+buttonStyle+'">Open my action plan <span style="font-size:14px;font-weight:normal;">(preview)</span></span>'
  :'<a href="'+escape(safeLink.href)+'" style="'+buttonStyle+'">Open my action plan</a>';
 const previewBanner=preview?'<tr><td style="padding:14px 20px;background-color:#F6EEEB;color:#35332E;font:14px/21px Arial,Helvetica,sans-serif;text-align:center;"><strong>Fictional email preview.</strong> No message was sent. The button is disabled.</td></tr>':'';
 const reportCard=hasReport?`<tr><td class="content-pad" style="padding:8px 36px 28px;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;border:1px solid #DEDBD1;border-radius:12px;background-color:#FFFDF9;">
   <tr><td style="padding:20px;">
    <p style="margin:0 0 8px;font:700 14px/20px Arial,Helvetica,sans-serif;color:#506449;">YOUR REPORT, READY TO KEEP</p>
    <p style="margin:0 0 8px;font:18px/26px Georgia,'Times New Roman',serif;color:#35332E;">Your personalized launch companion</p>
    <p style="margin:0 0 10px;font:16px/25px Arial,Helvetica,sans-serif;color:#35332E;">Keep or print this snapshot of your roadmap, decisions and questions to confirm. Your interactive plan continues as you make progress.</p>
    <p style="margin:0;font:14px/21px Arial,Helvetica,sans-serif;color:#506449;overflow-wrap:anywhere;word-break:break-word;">PDF attachment${date?' &middot; '+escape(date):''}</p>${guideAttached?'<p style="margin:14px 0 0;padding-top:14px;border-top:1px solid #DEDBD1;font:16px/25px Arial,Helvetica,sans-serif;color:#35332E;"><strong>Also attached: your opening guide.</strong> One thing to do today, your next four weeks, and messages you can send.</p>':''}
   </td></tr>
  </table>
 </td></tr>`:'';
 const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>Your Medspa Milestone launch companion</title>
<style>
body,table,td,p,a{-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}table,td{mso-table-lspace:0pt;mso-table-rspace:0pt}body{margin:0!important;padding:0!important}.email-heading,.priority-pad h2,.priority-pad p{overflow-wrap:anywhere;word-break:break-word}a:focus-visible{outline:3px solid #35332E;outline-offset:3px}
@media only screen and (max-width:480px){.outer-pad{padding:12px 8px!important}.content-pad{padding-left:20px!important;padding-right:20px!important}.email-heading{font-size:30px!important;line-height:36px!important}.brand-name{font-size:22px!important}.priority-pad{padding:20px!important}}
</style></head>
<body style="margin:0;padding:0;background-color:#FAF7F2;color:#35332E;">
<div style="display:none!important;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">${escape(hasReport?'Your report is attached. '+priorityTitle:'Your next useful step: '+priorityTitle)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#FAF7F2" style="width:100%;background-color:#FAF7F2;"><tr><td class="outer-pad" align="center" style="padding:28px 16px;">
<!--[if mso]><table role="presentation" width="600" align="center" cellspacing="0" cellpadding="0" border="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;background-color:#FFFDF9;border:1px solid #DEDBD1;border-radius:16px;">
${previewBanner}
<tr><td class="content-pad" style="padding:30px 36px 24px;border-bottom:1px solid #DEDBD1;">
 <table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr>
  <td aria-hidden="true" valign="bottom" style="width:44px;padding-right:12px;">
   <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="height:30px;"><tr>
    <td valign="bottom" style="width:8px;height:30px;"><div style="height:6px;border-top:2px solid #C9A05F;border-right:2px solid #C9A05F;"></div></td>
    <td valign="bottom" style="width:8px;height:30px;"><div style="height:12px;border-top:2px solid #C9A05F;border-right:2px solid #C9A05F;"></div></td>
    <td valign="bottom" style="width:8px;height:30px;"><div style="height:18px;border-top:2px solid #C9A05F;border-right:2px solid #C9A05F;"></div></td>
    <td valign="top" style="width:12px;height:30px;font:15px/16px Georgia,serif;color:#C9A05F;">&#10022;</td>
   </tr></table>
  </td>
  <td class="brand-name" style="font:26px/32px Georgia,'Times New Roman',serif;color:#35332E;">Medspa Milestone</td>
 </tr></table>
</td></tr>
<tr><td class="content-pad" style="padding:30px 36px 24px;">
 <p style="margin:0 0 12px;font:700 14px/20px Arial,Helvetica,sans-serif;letter-spacing:1px;color:#506449;">YOUR LAUNCH COMPANION</p>
 <h1 class="email-heading" style="margin:0 0 16px;font:36px/43px Georgia,'Times New Roman',serif;font-weight:normal;color:#35332E;">${escape(heading)}</h1>
 <p style="margin:0;font:16px/26px Arial,Helvetica,sans-serif;color:#35332E;">${escape(intro)}</p>
 ${serviceList?'<p style="margin:16px 0 0;font:14px/22px Arial,Helvetica,sans-serif;color:#506449;"><strong>Your planned services:</strong> '+escape(serviceList)+'</p>':''}
</td></tr>
<tr><td class="content-pad" style="padding:0 36px 24px;">
 <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;background-color:#E8EEE4;border:1px solid #DEDBD1;border-radius:12px;"><tr><td class="priority-pad" style="padding:24px;">
  <p style="margin:0 0 10px;font:700 14px/20px Arial,Helvetica,sans-serif;letter-spacing:1px;color:#506449;">START HERE</p>
  <h2 style="margin:0 0 12px;font:23px/30px Georgia,'Times New Roman',serif;font-weight:normal;color:#35332E;">${escape(priorityTitle)}</h2>
  ${priorityAction?'<p style="margin:0;font:16px/26px Arial,Helvetica,sans-serif;color:#35332E;">'+escape(priorityAction)+'</p>':''}
  ${reason?'<p style="margin:16px 0 0;font:16px/26px Arial,Helvetica,sans-serif;color:#35332E;"><strong>Why this comes first</strong><br>'+escape(reason)+'</p>':''}
 </td></tr></table>
</td></tr>
<tr><td class="content-pad" style="padding:0 36px 12px;">${button}</td></tr>
<tr><td class="content-pad" style="padding:0 36px 24px;">
 <p style="margin:0;font:14px/22px Arial,Helvetica,sans-serif;color:#506449;">This private, one-time link is valid for 30 minutes. If it expires, request a new link from Medspa Milestone.</p>
 <p style="margin:8px 0 0;font:14px/22px Arial,Helvetica,sans-serif;color:#506449;">${escape(privacy)}</p>
</td></tr>
${reportCard}
<tr><td class="content-pad" style="padding:24px 36px;background-color:#F6EEEB;border-top:1px solid #DEDBD1;">
 <p style="margin:0 0 12px;font:22px/29px Georgia,'Times New Roman',serif;color:#35332E;">Your dream. Your practice.<br>One milestone at a time.</p>
 <p style="margin:0;font:14px/22px Arial,Helvetica,sans-serif;color:#506449;">Planning guidance, not professional approval.</p>
</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;"><tr><td style="padding:18px 16px 0;text-align:center;">
 <p style="margin:0;font:14px/22px Arial,Helvetica,sans-serif;color:#506449;">You received this email because a plan link was requested for this address. If you did not request it, ignore it.</p>
</td></tr></table>
</td></tr></table></body></html>`;
 return {subject:'Your Medspa Milestone launch companion is ready',text,html};
}
