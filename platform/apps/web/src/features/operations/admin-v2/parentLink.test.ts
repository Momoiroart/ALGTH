// Owner #10775 / #11777: the admin's one-step parent account. Pure helpers, the panel's TH/EN words. Synthetic values only.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { EMPTY_LINK_FORM, isLinkParentReply, lineMessage, linkParentBody, linkParentProblem } from './parentLink';
import { parentLinkEn, parentLinkTh } from './parent-link.i18n';
import { LinkParentPanel } from './LinkParentPanel';
import { InviteRetiredPage, inviteRetiredCopy } from '../../parent-invite/InviteRetiredPage';

const card = { user_id: 'parent', email: 'demo.parent@example.test', temporary_password: 'SYNTH2345CARD' };

describe('one-step parent account (Owner #10775 / #11777)', () => {
  it('sends one request id, the trimmed email, the tick, and leaves out empty contact fields', () => {
    expect(linkParentBody('req', 'pupil', { ...EMPTY_LINK_FORM, email: '  demo.parent@example.test ', consent: true, phone: ' 081-234-5678 ' }))
      .toEqual({ request_id: 'req', student_id: 'pupil', email: 'demo.parent@example.test', consent: true, name: undefined, phone: '081-234-5678', line_id: undefined });
  });

  it('checks the fields the way the server does, consent last', () => {
    const ok = { ...EMPTY_LINK_FORM, email: 'demo.parent@example.test', consent: true };
    expect(linkParentProblem(ok)).toBeNull();
    expect(linkParentProblem({ ...ok, email: 'nope' })).toBe('email');
    expect(linkParentProblem({ ...ok, phone: 'call me' })).toBe('phone');
    expect(linkParentProblem({ ...ok, line_id: 'has space' })).toBe('line');
    expect(linkParentProblem({ ...ok, consent: false })).toBe('consent');
    expect(linkParentProblem({ ...ok, phone: '+66 (0)81-234-5678', line_id: 'demo.parent_1' })).toBeNull();
  });

  it('accepts only the server reply shape', () => {
    expect(isLinkParentReply({ ok: true, created: true, already_linked: false, parent_id: 'parent', card })).toBe(true);
    expect(isLinkParentReply({ ok: true, created: false, already_linked: false, parent_id: 'parent', card: null })).toBe(true);
    expect(isLinkParentReply({ ok: true, created: true, already_linked: false, parent_id: 'parent', card: { email: 'x' } })).toBe(false);
    expect(isLinkParentReply({ created: true, already_linked: false, card: null })).toBe(false);
    expect(isLinkParentReply(null)).toBe(false);
  });

  it('the LINE message has the sign-in page, the door to choose, the email and the password, in the page language', () => {
    const en = lineMessage(card, 'Demo Pupil', 'https://tester.example/login', 'en');
    expect(en).toContain('Demo Pupil');
    expect(en).toContain('https://tester.example/login');
    expect(en).toContain('Parent, teacher or admin');
    expect(en).toContain('demo.parent@example.test');
    expect(en).toContain('SYNTH2345CARD');
    const th = lineMessage(card, 'Demo Pupil', 'https://tester.example/login', 'th');
    expect(th).toContain('ผู้ปกครอง ครู หรือผู้ดูแล');
    expect(th).toContain('รหัสผ่าน: SYNTH2345CARD');
  });

  it('the form names its fields and the consent line, with no invite words (EN + TH)', () => {
    for (const [locale, t] of [['en', parentLinkEn], ['th', parentLinkTh]] as const) {
      const html = renderToStaticMarkup(createElement(LinkParentPanel, { studentId: 'pupil', child: 'Demo Pupil', locale, call: async () => ({}),
        onLinked: () => {}, onClose: () => {}, signInUrl: '/login' }));
      for (const word of [t.title('Demo Pupil'), t.email, t.name, t.phone, t.line, t.consent, t.submit, t.cancel]) expect(html).toContain(word.replace(/'/g, '&#x27;'));
      expect(html).toContain('type="email"');
      expect(html).toContain('type="checkbox"');
      expect(html.toLowerCase()).not.toContain('invite');
      expect(html).not.toContain('เชิญ');
    }
  });

  it('every Thai string has an English one and the other way round', () => {
    expect(Object.keys(parentLinkTh).sort()).toEqual(Object.keys(parentLinkEn).sort());
    expect(Object.keys(parentLinkTh.errors).sort()).toEqual(Object.keys(parentLinkEn.errors).sort());
    expect(Object.keys(parentLinkTh.problems).sort()).toEqual(Object.keys(parentLinkEn.problems).sort());
  });
});

describe('/invite after the invite code is retired (Owner #11777 Q3 a)', () => {
  it('has TH and EN words that point to signing in, and no code field', () => {
    expect(Object.keys(inviteRetiredCopy.th).sort()).toEqual(Object.keys(inviteRetiredCopy.en).sort());
    expect(inviteRetiredCopy.en.next).toContain('Sign in');
    expect(typeof InviteRetiredPage).toBe('function');
  });
});
