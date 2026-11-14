import { dom, resetDom, removeDom, elementsIn, reactProps, settle } from '../payDialogTestDom';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReplacementPanel } from './ReplacementPanel';
import { replacementEn, replacementTh } from './replacement.i18n';
import { opsEn } from '../../../i18n/ops.en';
import { opsTh } from '../../../i18n/ops.th';
import type { ClassReplacements } from './replacementModel';

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('../../../lib/backend-client', () => ({ getSupabaseClient: async () => ({ rpc }) }));
afterAll(removeDom);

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
    const html = view({ links: [], closures: [], leaves: [] }, locale);
    expect(html).toContain('data-replacement="pending"'); expect(html).toContain(copy.pending); expect(html).toContain(copy.pendingHelp);
    expect(html).toContain('<option value="m">'); expect(html).toContain(ops.kinds.makeup);
    expect(html).toContain(`>${copy.link}</button>`); expect(html).toContain(`>${copy.close}</button>`);
    expect(html).not.toContain('admin-inline-ask');
  });

  it('pending with no booked meeting: says how to get one', () => {
    const html = view({ links: [{ original_id: 'x', successor_id: 'm', owed: false }], closures: [], leaves: [] });
    expect(html).toContain(replacementEn.none); expect(html).not.toContain('<select');
  });

  it('linked: names the replacement and offers Unlink; owed hides Unlink and explains', () => {
    const linked = view({ links: [{ original_id: 'o', successor_id: 'm', owed: false }], closures: [], leaves: [] });
    expect(linked).toContain('data-replacement="linked"'); expect(linked).toContain('data-successor="m"');
    expect(linked).toContain(`>${replacementEn.unlink}</button>`); expect(linked).not.toContain(replacementEn.owed);
    const owed = view({ links: [{ original_id: 'o', successor_id: 'm', owed: true }], closures: [], leaves: [] });
    expect(owed).toContain(replacementEn.owed); expect(owed).not.toContain(`>${replacementEn.unlink}</button>`);
  });

  it('closed: explains the shorter round and offers Reopen', () => {
    const html = view({ links: [], closures: ['o'], leaves: [] });
    expect(html).toContain('data-replacement="closed"'); expect(html).toContain(replacementEn.closedHelp); expect(html).toContain(`>${replacementEn.reopen}</button>`);
  });

  it('shows nothing for a cancelled replacement: its original lesson carries the link', () => {
    expect(view({ links: [{ original_id: 'x', successor_id: 'o', owed: true }], closures: [], leaves: [] })).toBe('');
  });

  it('keeps an empty status line ready, so the success can be heard inside the dialog', () => {
    expect(view({ links: [], closures: ['o'], leaves: [] })).toContain('<p role="status" class="admin-replacement-done"></p>');
  });

  it.each(['en', 'th'] as const)('says the success inside the section after Reopen, in %s; a new attempt clears it (r2.7 #4)', async locale => {
    const copy = locale === 'en' ? replacementEn : replacementTh;
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(['class-replacements', 'org', 'k'], { links: [], closures: ['o'], leaves: [] });
    rpc.mockImplementation(async (name: string) => name === 'list_class_replacements'
      ? { data: { links: [], closures: ['o'], leaves: [] }, error: null } : { data: null, error: null });
    const run = vi.fn(async (fn: () => PromiseLike<{ error: unknown }>) => !(await fn()).error);
    const root = createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
    await act(async () => root.render(createElement(QueryClientProvider, { client }, createElement(ReplacementPanel, {
      session: lesson, sessions: [lesson, makeup], orgId: 'org', locale, copy, opsCopy: locale === 'en' ? opsEn : opsTh, run, disabled: false }))));
    const status = () => elementsIn(dom.document.body).find(e => e.tagName === 'P' && e.getAttribute('role') === 'status');
    const reopen = () => elementsIn(dom.document.body).find(e => e.tagName === 'BUTTON' && e.textContent === copy.reopen);
    await act(async () => { reactProps(reopen()!).onClick(); await settle(); });
    expect(rpc).toHaveBeenCalledWith('reopen_replacement', { p_original: 'o', p_operation: expect.any(String) });
    expect(run).toHaveBeenCalledWith(expect.any(Function), copy.reopenedDone, expect.anything());
    expect(status()?.textContent).toBe(copy.reopenedDone);
    rpc.mockImplementation(async (name: string) => name === 'list_class_replacements'
      ? { data: { links: [], closures: ['o'], leaves: [] }, error: null } : { data: null, error: { code: 'XX000', message: 'boom' } });
    await act(async () => { reactProps(reopen()!).onClick(); await settle(); });
    expect(status()?.textContent).toBe('');
    await act(async () => root.unmount()); resetDom(); rpc.mockReset();
  });
});
