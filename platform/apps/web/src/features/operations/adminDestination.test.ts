import { afterEach, describe, expect, it, vi } from 'vitest';
import { focusAdminDestination } from './adminDestination';

afterEach(() => vi.unstubAllGlobals());
describe('admin destinations', () => {
  it('opens and focuses the family disclosure when arriving from navigation', () => {
    const summary = { setAttribute: vi.fn(), focus: vi.fn(), scrollIntoView: vi.fn() };
    const target = { tagName: 'DETAILS', closest: () => null, setAttribute: vi.fn(), querySelector: () => summary };
    const getElementById = vi.fn(() => target);
    vi.stubGlobal('document', { getElementById });
    focusAdminDestination('#families');
    expect(getElementById).toHaveBeenCalledWith('families');
    expect(target.setAttribute).toHaveBeenCalledWith('open', '');
    expect(summary.focus).toHaveBeenCalledOnce();
  });
  it('does not move focus for ordinary hashes or hidden destinations', () => {
    const querySelector = vi.fn();
    const getElementById = vi.fn(() => ({ closest: () => ({}), querySelector }));
    vi.stubGlobal('document', { getElementById });
    focusAdminDestination('#unrelated');
    expect(getElementById).not.toHaveBeenCalled();
    focusAdminDestination('#families');
    expect(querySelector).not.toHaveBeenCalled();
  });
});
