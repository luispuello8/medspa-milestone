/* Pure policy. No scheduled sends or payment processing in this module. */
const DAY=86400000;
const routes={results:"results",costs:"costs",digital:"digital",journey:"journey",purchases:"purchases"};
const tips={
 exploring:{subject:"Before you start spending on your medspa",heading:"Start with the decisions that shape your budget",body:"Write down the services you want to offer, the kind of space you need and the commitments you have not priced. Confirm the relevant professional and local requirements before committing.",route:routes.results},
 planning:{subject:"Before you sign for your medspa space",heading:"Compare more than the rent",body:"Ask for permitted use in writing, confirm who pays for alterations and plumbing, and record shared charges and utilities. Compare total costs and unresolved requirements before choosing.",route:routes.journey},
 preparing:{subject:"Test the work behind your opening day",heading:"Make your first visit work on paper",body:"Walk through a fictional booking, forms, staff permissions, checkout and follow-up using your chosen systems. Confirm that each step works without entering patient data into Milestone.",route:routes.digital},
 operating:{subject:"One useful review for your current practice",heading:"Check the commitments you already have",body:"Review your recurring bills, account ownership, renewal dates and supply purchasing arrangements. Separate existing commitments from proposed upgrades.",route:routes.costs}
};
export function segment(profile){return {stage:tips[profile?.stage]?profile.stage:"exploring",blocker:profile?.blocker||"unsure"};}
export function followUp(stage,day,profile={}){
 const tip=stage==='planning'&&profile.location==='secured'?{subject:'Turn your space into an opening plan',heading:'Prepare the room you already have',body:'Confirm the permitted use, layout, utilities, alterations and delivery requirements for the services you plan to offer. Record what you already own before ordering additional equipment.',route:routes.purchases}:tips[stage]||tips.exploring;
 if(day===2)return {...tip,day};
 if(day===4)return {day,subject:"The monthly cost is not always the next bill",heading:"Separate your overhead from payment dates",body:"An annual insurance or software bill can have a small monthly equivalent while requiring its full amount on one date. Record the actual bill amount and due date separately in your plan.",route:routes.costs};
 if(day===7)return {day,subject:"Your practice plan is waiting for you",heading:"Keep your plan moving",body:"Review the decisions you have made, the costs you still need to confirm and your next useful action. Your original recommendations remain available.",route:routes.results};
 return null;
}
export function dueFollowUps(contact,now=Date.now()){
 if(!contact||contact.verified!==true||contact.marketingConsent!==true||contact.unsubscribed===true||contact.paid===true||!Number.isFinite(contact.consentAt)||contact.consentAt>now)return [];
 const sent=new Set(contact.sentDays||[]);
 return [2,4,7].filter(day=>now>=contact.consentAt+day*DAY&&!sent.has(day)).map(day=>followUp(contact.stage,day,contact.profile));
}
/* A proposal for server enforcement. Do not use client state as proof of payment.
 * Execution restrictions are deliberately not enabled on the local preview.
 */
export const freeCapabilities=Object.freeze(["view-plan","download-plan","interactive-preview","request-return-link"]);
export const paidCapabilities=Object.freeze(["durable-execution-records","ongoing-bill-tracking","custom-quote-management"]);
export function canAccess(capability,verifiedEntitlement){
 return freeCapabilities.includes(capability)||(paidCapabilities.includes(capability)&&verifiedEntitlement?.active===true);
}
