import { describe, expect, it } from 'vitest';
import { areaOf, pairedPath } from './areaPairs';

// Owner 14b (plan G-14b-2, G-14b-5): the area comes from the address; switching keeps the page when a pair exists.
describe('areaOf', () => {
  it.each([
    '/admin', '/admin/', '/admin/today', '/admin/calendar', '/admin/classes', '/admin/logs', '/admin/pay', '/admin/families',
    '/admin/queue', '/admin/courses', '/admin/audit', '/admin/imports', '/admin/history', '/admin/fees', '/admin/registrations',
    '/admin/class-database',
  ])('%s is Office', path => expect(areaOf(path)).toBe('office'));

  it.each(['/teach', '/teach/', '/teach/calendar', '/teach/classes', '/teach/logs', '/teach/income'])('%s is Teaching', path =>
    expect(areaOf(path)).toBe('teaching'));

  it('never guesses Office for a look-alike or unknown address', () => {
    for (const path of ['/administrator', '/adminx/today', '/', '/account', '/family', '/learn']) expect(areaOf(path)).toBe('teaching');
  });
});

describe('pairedPath', () => {
  it.each([
    ['/admin/today', '/teach'], ['/admin/calendar', '/teach/calendar'], ['/admin/classes', '/teach/classes'],
    ['/admin/logs', '/teach/logs'], ['/admin/pay', '/teach/income'],
  ])('Office %s pairs with Teaching %s', (office, teaching) => {
    expect(pairedPath(office, '', 'teaching', true)).toBe(teaching);
    expect(pairedPath(teaching, '', 'office', true)).toBe(office);
  });

  it('keeps #accounts between the two Classes pages', () => {
    expect(pairedPath('/admin/classes', '#accounts', 'teaching', true)).toBe('/teach/classes#accounts');
    expect(pairedPath('/teach/classes', '#accounts', 'office', true)).toBe('/admin/classes#accounts');
  });

  it('drops a hash that has no pair', () => {
    expect(pairedPath('/admin/classes', '#families', 'teaching', true)).toBe('/teach/classes');
    expect(pairedPath('/admin/calendar', '#accounts', 'teaching', true)).toBe('/teach/calendar');
  });

  it.each(['/admin', '/admin/families', '/admin/queue', '/admin/courses', '/admin/audit', '/admin/imports', '/admin/history',
    '/admin/fees', '/admin/registrations', '/admin/class-database'])('Office %s has no pair and opens the Teaching home', path =>
    expect(pairedPath(path, '', 'teaching', true)).toBe('/teach'));

  it('opens the Office home from an unknown Teaching page', () => {
    expect(pairedPath('/teach/unknown', '', 'office', true)).toBe('/admin');
    expect(pairedPath('/account', '', 'office', true)).toBe('/admin');
  });

  it('sends Pay to the Teaching home where teacher income is off', () => {
    expect(pairedPath('/admin/pay', '', 'teaching', false)).toBe('/teach');
  });

  it('ignores a trailing slash', () => {
    expect(pairedPath('/admin/calendar/', '', 'teaching', true)).toBe('/teach/calendar');
    expect(pairedPath('/teach/', '', 'office', true)).toBe('/admin/today');
  });

  it('stays put when asked for the area it is already in', () => {
    expect(pairedPath('/admin/logs', '#x', 'office', true)).toBe('/admin/logs#x');
    expect(pairedPath('/teach/logs', '', 'teaching', true)).toBe('/teach/logs');
  });
});
