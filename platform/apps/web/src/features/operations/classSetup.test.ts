import { describe, expect, it } from 'vitest';
import { isSetupResult, makeSetupRequest, validSetupPupils } from './classSetup';
const pupils = [
  { row_id:'r1',display_name:' Pupil A ',username:' PUPIL.A ',parent_email:' Parent@Example.test ' },
  { row_id:'r2',display_name:'Pupil B',username:'pupil.b',parent_email:'parent@example.test' },
];
const cls = { id:'class',org_id:'org',name:'Class',teacher_id:null,learning_platform:'ours' };
describe('class setup request', () => {
  it('shares one parent credential across siblings but gives each pupil its own credential', () => {
    const request = makeSetupRequest(cls,pupils,true);
    expect(request.class).not.toHaveProperty('org_id');
    expect(request.parent_consent_confirmed).toBe(true);
    expect(request.pupils[0]).toMatchObject({display_name:'Pupil A',username:'pupil.a',parent_email:'parent@example.test'});
    expect(request.pupils[0].parent_password).toBe(request.pupils[1].parent_password);
    expect(request.pupils[0].temporary_password).not.toBe(request.pupils[1].temporary_password);
    for (const row of request.pupils) expect(row.temporary_password).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{12}$/);
  });
  it('sends each ticked family with its exact children, and no family without the ticks', () => {
    const rows = [...pupils, { row_id:'r3',display_name:'Pupil C',username:'pupil.c',parent_email:'Other@Example.test' }, { row_id:'r4',display_name:'Pupil D',username:'pupil.d',parent_email:' ' }];
    expect(makeSetupRequest(cls,rows,true).family_consents).toEqual([
      { parent_email:'parent@example.test',row_ids:['r1','r2'],confirmed:true },
      { parent_email:'other@example.test',row_ids:['r3'],confirmed:true },
    ]);
    const unticked = makeSetupRequest(cls,rows);
    expect(unticked.family_consents).toEqual([]);
    expect(unticked.parent_consent_confirmed).toBe(false);
    const noParents = makeSetupRequest(cls,[{...pupils[0],parent_email:''}],true);
    expect(noParents.family_consents).toEqual([]);
    expect(noParents.parent_consent_confirmed).toBe(false);
  });
  it('never creates a student credential for an external-platform pupil', () => {
    const request = makeSetupRequest({...cls,learning_platform:'algonova'},pupils);
    expect(request.pupils.every(row => row.username === '' && !row.temporary_password)).toBe(true);
  });
  it('rejects duplicate usernames after normalization and malformed parent email', () => {
    expect(validSetupPupils(pupils,'ours')).toBe(true);
    expect(validSetupPupils([pupils[0],{...pupils[1],username:'pupil.a'}],'ours')).toBe(false);
    expect(validSetupPupils([{...pupils[0],parent_email:'bad'}],'ours')).toBe(false);
    expect(validSetupPupils([{...pupils[0],username:''}],'algonova')).toBe(true);
  });
  it('refuses incomplete, duplicate or malformed result rows instead of showing success', () => {
    const request = makeSetupRequest(cls,pupils);
    const rows = pupils.map(p => ({row_id:p.row_id,status:'complete',parent_status:'created'}));
    expect(isSetupResult({ok:true,class_id:'class',rows},request)).toBe(true);
    for (const bad of [[],[rows[0],rows[0]],[null,null],[rows[0],{...rows[1],status:'failed'}]])
      expect(isSetupResult({ok:true,class_id:'class',rows:bad},request)).toBe(false);
  });
});
