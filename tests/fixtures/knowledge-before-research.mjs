// The knowledge as it stood before the December 1, 2026 knowledge review (library 9, guide 17), rebuilt from the
// current knowledge by taking that review's additions back out. Tests of mechanisms that need a service we have
// not researched (planning lines, allowances, reconciliation) use it, because since library 10 every service has
// purchasing research. It is a fixture: it never reaches a customer. What the review added is listed once, here.
const NEW_NEEDS = ['microderm-device', 'laser-hair', 'ipl-device', 'resurfacing-laser', 'muscle-device', 'neurotoxin-stock', 'filler-stock', 'peel-stock', 'sharps-disposal'];
const NEW_RECORDS = ['MMV-082', 'MMV-083', 'MMV-084', 'MMV-085', 'MMV-086', 'MMV-087', 'MMV-088', 'MMV-089', 'MMV-090', 'MMV-091', 'MMV-092', 'MMV-093', 'MMV-094', 'MMV-095', 'MMV-096', 'MMV-097', 'MMV-098', 'MMV-099', 'MMV-100', 'MMV-101'];
const OLD_CATEGORY = { 'MMV-016': 'Facial equipment', 'MMV-023': 'Laser / light equipment', 'MMV-024': 'Laser / light equipment', 'MMV-025': 'Laser / light equipment' };
const NEW_BRANDS = ['brand:sciton', 'brand:diamondtome', 'brand:btl', 'brand:cutera', 'brand:allergan', 'brand:dbh', 'brand:skin-therapeutic', 'brand:vi-peel'];

export const RESEARCHED_ON_DECEMBER_1 = { needs: NEW_NEEDS, records: NEW_RECORDS, brands: NEW_BRANDS };

export function beforeResearch(K) {
  const k = JSON.parse(JSON.stringify(K));
  k.id = '2026-12-01.guide.17'; k.libraryId = '2026-12-01.library.9';
  k.needs = k.needs.filter(n => !NEW_NEEDS.includes(n.id));
  const fe = k.needs.find(n => n.id === 'facial-eq'); if (fe) fe.cats = ['Facial equipment'];
  k.needGroups = k.needGroups.filter(g => g[0] !== 'supplies');
  k.treatments.forEach(t => { if (NEW_NEEDS.includes(t.need)) delete t.need; });
  k.services.forEach(s => { if (['peels', 'inject', 'devices', 'body'].includes(s.id)) s.researched = false; });
  k.compliance = k.compliance.filter(c => c.id !== 'comp:scope-peels' && c.id !== 'comp:scope-body');
  if (k.catalog && Array.isArray(k.catalog.records)) {
    k.catalog.records = k.catalog.records.filter(r => !NEW_RECORDS.includes(r.id));
    k.catalog.records.forEach(r => { if (OLD_CATEGORY[r.id]) r.category = OLD_CATEGORY[r.id]; });
  }
  if (Array.isArray(k.brands)) k.brands = k.brands.filter(b => !NEW_BRANDS.includes(b.id) && !NEW_NEEDS.includes(b.key));
  if (Array.isArray(k.brands)) k.brands.forEach(b => { if (Array.isArray(b.ledger)) b.ledger = b.ledger.filter(id => !NEW_RECORDS.includes(id)); });
  return k;
}
