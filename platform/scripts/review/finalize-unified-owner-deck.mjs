import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const dir='D:/prototype1/review/2026-11-12_0830_unified-owner-review';
const read=name=>JSON.parse(fs.readFileSync(path.join(dir,name),'utf8'));
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(path.join(dir,file))).digest('hex');
const validation=read('deck-validation.json');
if(validation.status!=='DECK_MECHANICS_PASS'||validation.captures.length!==22)throw Error('DECK_CHECK_REQUIRED');
// This is an explicit attestation step, never an automated visual PASS.
// Run only after Relief personally opens the exact final validation captures.
if(!process.argv.includes('--attest-personal-inspection'))throw Error('PERSONAL_IMAGE_INSPECTION_ATTESTATION_REQUIRED');
const observations={
 '01-desktop-overview.png':'Unified title, bilingual instructions, HOLD notice and navigation readable on PC.',
 '01-tablet-overview.png':'Tablet overview reflows with wrapped navigation and visible evidence scope.',
 '01-phone-overview.png':'Phone overview stacks; review controls and bilingual scope remain readable.',
 '02-desktop-p9-compare.png':'Prior and repaired actual-route evidence distinguished in PC comparison.',
 '02-tablet-p9-compare.png':'Old/New comparison and device images remain distinguishable on tablet.',
 '02-phone-p9-compare.png':'Old/New stacks vertically on phone; images can be enlarged.',
 '03-desktop-th-dark-teacher.png':'Thai dark-theme teacher section contrasts with its surface; source still is not dark-app acceptance.',
 '04-phone-th-dark-accounts.png':'Four-role phone account card wraps identifiers and instructions.',
 '05-section-p1.png':'Workspace concept framed inline; historical phone clipping remains explicitly unaccepted.',
 '05-section-p1-loader.png':'Loader concept visible; historical phone clipping and motion limitations retained.',
 '05-section-p2.png':'Corrected captures show desert map, not introduction; concept-only notice present.',
 '05-section-p3.png':'Parent-auth concept shown with invitation/isolation limitations.',
 '05-section-p4.png':'Corrected capture shows course-selection wizard; phone viewport shows only upper content.',
 '05-section-p4-schedule.png':'Corrected capture shows scheduling formats; sample rates not accepted.',
 '05-section-p5.png':'Actual optional-practice entry separated from historical authenticity claim.',
 '05-section-p6.png':'Simulation concept shown without runtime-motion PASS.',
 '05-section-p7.png':'Focused actual teacher evidence shown; unsaved changes not described as durable save.',
 '05-section-p8.png':'Draft payroll evidence distinguished from unaccepted financial/export behavior.',
 '05-section-p9.png':'Repaired practice header actual-route still identified with build and evidence limits.',
 '05-section-p10.png':'Progression concept visible without server-progression acceptance.',
 '05-section-p11.png':'Unavailable batch actual-route still retained; full locks/audit remain unaccepted.',
 '05-section-p12.png':'Draft-only pay actual evidence shown without banking/export acceptance.'
};
const ledger=validation.captures.map(file=>({file:'deck-check/'+file,sha256:hash('deck-check/'+file),reviewer:'Relief',reviewMethod:'PERSONALLY_OPENED_FINAL_STILL',observation:observations[file],result:'DECK_PRESENTATION_INSPECTED_NOT_FEATURE_PASS',source:'unified local review page; application evidence 907ba9c0; concepts separately labelled',limits:'Viewport still, not full flow, physical device or motion acceptance.'}));
const correctionReadback={
 'p2-en-desktop.png':'Map landmarks and route visible; full map extends below viewport.',
 'p2-th-phone.png':'Thai vertical map and selected phone control visible; lower landmarks below viewport.',
 'p4-en-desktop.png':'Step one campus/course selection and next action visible.',
 'p4-th-phone.png':'Thai step-one wizard and course cards visible; lower fields below viewport; some concept course text remains English.',
 'p4-schedule-en-desktop.png':'Step-two schedule modes and timetable visible; historical simulated checks/rates unapproved.',
 'p4-schedule-th-phone.png':'Three Thai modes and upper timetable visible; native select text truncated; lower fields below viewport.'
};
for(const [name,observation] of Object.entries(correctionReadback)){const file='concept-corrections/'+name;ledger.push({file,sha256:hash(file),reviewer:'Relief',reviewMethod:'PERSONALLY_REOPENED_CORRECTED_STILL',observation,result:'CONCEPT_SUBJECT_CORRECTED_NOT_DESIGN_ACCEPTANCE',limits:'Historical proposal content; no feature, full localization, responsiveness or motion acceptance.'});}
fs.writeFileSync(path.join(dir,'inspection-ledger.json'),JSON.stringify({at:new Date().toISOString(),images:ledger,limits:'Other embedded sources retain their original inspection scopes. Helper-only entries must remain separate.'},null,2));
const helper=read('concept-inspection.json');
const manifest=read('manifest.json');
for(const image of helper.images){
 const name=path.basename(image.path),file='concept-corrections/'+name;
 if(hash(file)!==image.sha256)throw Error('HELPER_INSPECTION_STALE '+name);
 const entry=manifest.images.find(row=>row.url===file);
 if(!entry||entry.sha256!==image.sha256)throw Error('MANIFEST_MISMATCH '+name);
 entry.helperInspection={reviewer:helper.reviewer,ledger:'concept-inspection.json',observation:image.observation,defects:image.defects,limits:image.sourceLimitations};
 const personal=ledger.find(row=>row.file===file);
 if(personal)entry.personalInspection={reviewer:'Relief',ledger:'inspection-ledger.json',observation:personal.observation};
}
fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify(manifest,null,2));
validation.scope='Local review-page mechanics only. Final 22 deck stills personally inspected; see inspection-ledger.json. Does not accept application features.';
validation.visualInspectionLedger='inspection-ledger.json';
fs.writeFileSync(path.join(dir,'deck-validation.json'),JSON.stringify(validation,null,2));
const verification=read('verification.json');
verification.conceptInspection={ledger:'concept-inspection.json',reviewer:'visual helper',imagesOpened:18,hashesMatched:18,findings:helper.summary.findings,acceptance:'NOT_GRANTED'};
Object.assign(verification,{deckStatus:'DECK_READY_FOR_OWNER_REVIEW',finalizedAt:new Date().toISOString(),deckChecks:{record:'deck-validation.json',checks:validation.checks.length,layoutPermutations:18,pageErrors:0,validationStills:22},visualInspection:{ledger:'inspection-ledger.json',personallyViewedDeckStills:22,personallyReopenedCorrectedConceptStills:6,scope:'Presentation review only; historical concept defects and incomplete flows explicitly retained.'}});
verification.gateStatus='HOLD';
fs.writeFileSync(path.join(dir,'verification.json'),JSON.stringify(verification,null,2));
console.log(JSON.stringify({deckStatus:verification.deckStatus,gate:'HOLD',inspectionRecords:ledger.length}));
