import { describe, expect, it } from 'vitest';
import { returnPath, signInReturningTo } from './returnPath';

// A10 finding 5 (Owner pick 14 Oct): a parent who signs in from the invite page comes back to it.
describe('sign-in return path', () => {
  it('the invite page asks sign-in to bring the parent back', () => {
    expect(signInReturningTo('/invite')).toBe('/login?next=%2Finvite');
    expect(returnPath(new URLSearchParams('next=%2Finvite').get('next'))).toBe('/invite');
  });
  it('anything else is ignored, so ?next= cannot send anyone off the app', () => {
    for (const value of [null, '', '/family', 'https://example.com', '//example.com', '/invite/../admin', '/invite?x=1']) expect(returnPath(value)).toBeNull();
  });
});
