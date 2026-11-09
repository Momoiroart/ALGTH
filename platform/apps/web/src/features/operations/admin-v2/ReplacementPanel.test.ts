import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReplacementPanel } from './ReplacementPanel';
import { replacementEn, replacementTh } from './replacement.i18n';
import { opsEn } from '../../../i18n/ops.en';
import { opsTh } from '../../../i18n/ops.th';
import type { ClassReplacements } from './replacementModel';

vi.mock('../../../lib/backend-client', () => ({ getSupabaseClient: async () => ({ rpc: vi.fn() }) }));

const lesson = { id: 'o', class_id: 'k', round_number: 1, kind: 'weekly', status: 'cancelled', unscheduled: false,
  cancelled_at: '2026-11-09T02:00:00Z', created_at: '2026-10-01T00:00:00Z', starts_at: '2026-11-10T02:00:00Z', ends_at: '2026-11-10T03:00:00Z' };
const makeup = { ...lesson, id: 'm', kind: 'makeup', status: 'scheduled', cancelled_at: null, created_at: '2026-11-09T03:00:00Z', starts_at: '2026-11-12T02:00:00Z' };

function view(replacements: ClassReplacements | undefined, locale: 'en' | 'th' = 'en', session = lesson) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  if (replacements) client.setQueryData(['class-replacements', 'org', 'k'], replacements);
  return renderToStaticMarkup(createElement(QueryClientProvider, { client }, createElement(ReplacementPanel, {
    session, sessions: [lesson, makeup], orgId: 'org', locale, copy: locale === 'en' ? replacementEn : replacementTh,
    opsCopy: locale === 'en' ? opsEn : opsTh, run: vi.fn(), disabled: false })));
}

describe('Card 1a (L4): the Replacement section of a cancelled lesson', () => {
  it('says it is checking while the links load', () => {
    const html = view(undefined);
    expect(html).toContain(replacementEn.title); expect(html).toContain('role="status"'); expect(html).toContain(replacementEn.loading);
  });

  it.each(['en', 'th'] as const)('pending in %s: offers the booked make-up and the close action, with no question yet', locale => {
    const copy = locale === 'en' ? replacementEn : replacementTh, ops = locale === 'en' ? opsEn : opsTh;
    const html = view({ links: [], closures: [] }, locale);
    expect(html).toContain('data-replacement="pending"'); expect(html).toContain(copy.pending); expect(html).toContain(copy.pendingHelp);
    expect(html).toContain('<option value="m">'); expect(html).toContain(ops.kinds.makeup);
    expect(html).toContain(`>${copy.link}</button>`); expect(html).toContain(`>${copy.close}</button>`);
    expect(html).not.toContain('admin-inline-ask');
  });

  it('pending with no booked meeting: says how to get one', () => {
    const html = view({ links: [{ original_id: 'x', successor_id: 'm', owed: false }], closures: [] });
    expect(html).toContain(replacementEn.none); expect(html).not.toContain('<select');
  });

  it('linked: names the replacement and offers Unlink; owed hides Unlink and explains', () => {
    const linked = view({ links: [{ original_id: 'o', successor_id: 'm', owed: false }], closures: [] });
    expect(linked).toContain('data-replacement="linked"'); expect(linked).toContain('data-successor="m"');
    expect(linked).toContain(`>${replacementEn.unlink}</button>`); expect(linked).not.toContain(replacementEn.owed);
    const owed = view({ links: [{ original_id: 'o', successor_id: 'm', owed: true }], closures: [] });
    expect(owed).toContain(replacementEn.owed); expect(owed).not.toContain(`>${replacementEn.unlink}</button>`);
  });

  it('closed: explains the shorter round and offers Reopen', () => {
    const html = view({ links: [], closures: ['o'] });
    expect(html).toContain('data-replacement="closed"'); expect(html).toContain(replacementEn.closedHelp); expect(html).toContain(`>${replacementEn.reopen}</button>`);
  });

  it('shows nothing for a cancelled replacement: its original lesson carries the link', () => {
    expect(view({ links: [{ original_id: 'x', successor_id: 'o', owed: true }], closures: [] })).toBe('');
  });
});
