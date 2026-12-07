/* D1 domain rows project the verified plan. All row access is scoped to its authenticated practice. */
export const membershipQuery = `SELECT p.id,p.snapshot,p.revision,s.user_id,m.role FROM plan_sessions s
 JOIN practice_plans p ON p.id=s.plan_id JOIN practice_members m ON m.practice_id=p.id AND m.user_id=s.user_id
 WHERE s.token_hash=? AND s.expires_at>? AND p.verified_at IS NOT NULL`;
const tables = {
  inventory_items:['item_id','source_ref_id','item_group','where_status','owned','confirmed_price','est_price','expiry_ym','quantity','due_on','suite_id'],
  practice_services:['service_id','intent','safety_status'],menu_items:['item_id','price','supply_cost','kind'],
  milestone_tasks:['task_id','category','status','assigned_week','due_date','calendar_synced','metadata'],
  ledger_items:['expense_id','bucket','category','provenance','amount','source_label','checked_date','source_kind','source_entity_id'],
  receipts:['receipt_id','expense_id','amount','paid_on'],service_safety:['record_id','status']
};
export function domainRows(g){
  const v=g.money.verified, safety=[...g.safety.general.items,...g.safety.services.flatMap(s=>s.items)];
  const opening=new Map(g.money.board.setup.groups.flatMap(group=>group.lines).filter(l=>l.sourceEntityId).map(l=>[l.sourceEntityId,l]));
  return {
    inventory_items:Object.values(g.openingInventory?.records || {}).map(i=>[i.id,i.sourceRefId,i.group,(i.providedBy || g.shop.needs.find(n=>n.id===i.need)?.providedBy)?'in_suite':i.whereStatus,i.owned?1:0,i.confirmedPrice,opening.get(i.id)?.status==='estimate'?opening.get(i.id).amount:i.estPrice,i.expiryYm||null,i.quantity??null,i.eta||null,(i.providedBy || g.shop.needs.find(n=>n.id===i.need)?.providedBy)?.id||i.suiteId||null]),
    practice_services:g.vision.services.filter(s=>s.inVision).map(s=>[s.id,s.intent,null]),
    menu_items:g.vision.offerings.map(o=>[o.id,o.amount??null,g.money.visit.treatments.find(t=>t.id===o.id)?.supplies??null,o.kind]),
    milestone_tasks:g.roadmap.items.map(i=>[i.id,i.tile||i.tileId||i.tileLabel,i.state,i.week||null,i.due||null,i.calendarSynced?1:0,JSON.stringify({linked_ledger_ids:Object.values(g.money.expenses).filter(l=>l.tasks?.includes(i.id)).map(l=>l.id)})]),
    ledger_items:['setup','monthly'].flatMap(pipe=>v[pipe].groups.flatMap(group=>group.lines.map(l=>[l.id,pipe==='setup'?'to_open':'monthly',group.ring||group.from,l.sourceEntityId?(opening.get(l.sourceEntityId)?.evidence||l.evidence):l.evidence,l.sourceEntityId?opening.get(l.sourceEntityId)?.amount??l.amount:l.amount,l.source||null,l.checkedOn||null,l.sourceKind||null,l.sourceEntityId||null]))),
    receipts:v.receipts.map(r=>[r.expense+'/'+r.id,r.expense,r.amount,r.on||null]),
    service_safety:[...new Map(safety.map(s=>[s.id,[s.id,s.status]])).values()]
  };
}
export async function storePractice(env,p,snapshot,guide,initial=false) {
  const token=crypto.randomUUID(),revision=p.revision, rows=domainRows(guide);
  const q=(sql,...args)=>env.DB.prepare(sql).bind(...args), now=Date.now();
  const permitted=initial?"m.role IN ('owner','collaborator','advisor')":"m.role IN ('owner','collaborator')";
  const member='EXISTS(SELECT 1 FROM practice_members m WHERE m.practice_id=practice_plans.id AND m.user_id=? AND '+permitted+')';
  const first=initial?q('UPDATE practice_plans SET write_token=? WHERE id=? AND revision=? AND '+member+' AND EXISTS(SELECT 1 FROM practices WHERE id=? AND projected_revision<?)',token,p.id,revision,p.user_id,p.id,revision):
    q('UPDATE practice_plans SET write_token=?,snapshot=?,revision=revision+1,updated_at=? WHERE id=? AND revision=? AND '+member,token,JSON.stringify(snapshot),now,p.id,revision,p.user_id);
  const guard='EXISTS(SELECT 1 FROM practice_plans WHERE id=? AND write_token=?)', batch=[first];
  for(const [table,cols] of Object.entries(tables)){
    const id=cols[0],items=JSON.stringify(rows[table]), values=cols.map((_,i)=>"json_extract(j.value,'$["+i+"]')").join(',');
    const match=cols.slice(1).map((c,i)=>"t."+c+" IS NOT json_extract(j.value,'$["+(i+1)+"]')").join(' OR ');
    // Release old associations within this revision before the unique inventory links are upserted.
    if(table==='ledger_items'){
      batch.push(q("UPDATE ledger_items SET source_kind=NULL,source_entity_id=NULL WHERE practice_id=? AND "+guard+" AND source_kind='inventory_item' AND NOT EXISTS (SELECT 1 FROM json_each(?) j WHERE json_extract(j.value,'$[0]')=ledger_items.expense_id AND json_extract(j.value,'$[8]')=ledger_items.source_entity_id)",p.id,p.id,token,items));
    }
    if(['receipts','ledger_items','service_safety'].includes(table)){
      batch.push(q('INSERT INTO audit_logs(practice_id,actor_id,entity_type,entity_id,action) SELECT ?,?,?,json_extract(j.value,\'$[0]\'),CASE WHEN t.'+id+" IS NULL THEN 'create' ELSE 'change' END FROM json_each(?) j LEFT JOIN "+table+' t ON t.practice_id=? AND t.'+id+"=json_extract(j.value,'$[0]') WHERE "+guard+' AND (t.'+id+' IS NULL OR '+match+')',p.id,p.user_id,table,items,p.id,p.id,token));
    }
    batch.push(q('INSERT INTO '+table+'(practice_id,'+cols.join(',')+') SELECT ?,'+values+' FROM json_each(?) j WHERE '+guard+' ON CONFLICT(practice_id,'+id+') DO UPDATE SET '+cols.slice(1).map(c=>c==='metadata' ? "metadata=json_set("+table+".metadata,'$.linked_ledger_ids',json_extract(excluded.metadata,'$.linked_ledger_ids'))" : c+'=excluded.'+c).join(',')+',updated_at=unixepoch() WHERE '+cols.slice(1).map(c=>c==='metadata' ? "json_extract("+table+".metadata,'$.linked_ledger_ids') IS NOT json_extract(excluded.metadata,'$.linked_ledger_ids')" : table+'.'+c+' IS NOT excluded.'+c).join(' OR '),p.id,items,p.id,token));
    if(table!=='receipts'){
      const stale='practice_id=? AND '+guard+' AND '+id+" NOT IN (SELECT json_extract(value,'$[0]') FROM json_each(?))";
      if(table==='ledger_items'||table==='service_safety')batch.push(q('INSERT INTO audit_logs(practice_id,actor_id,entity_type,entity_id,action) SELECT practice_id,?,?,'+id+",'remove' FROM "+table+' WHERE '+stale,p.user_id,table,p.id,p.id,token,items));
      batch.push(q('DELETE FROM '+table+' WHERE '+stale,p.id,p.id,token,items));
    }
  }
  batch.push(q('UPDATE practices SET projected_revision=?,license_role=?,state=?,target_launch_date=?,menu_status=?,engine_version=?,updated_at=unixepoch() WHERE id=? AND '+guard,initial?revision:revision+1,guide.foundation.answers.role||null,guide.foundation.answers.region||null,guide.openingDate||null,guide.vision.myMenu.locked?'locked':'editing',globalThis.MMGuide.VERSION,p.id,p.id,token));
  const result=await env.DB.batch(batch);
  return !!result[0].meta.changes;
}
