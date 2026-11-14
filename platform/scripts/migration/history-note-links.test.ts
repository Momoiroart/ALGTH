import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The shared note-link fixture (docs/proposals/HISTORY_FOUNDATION_H0.md revision 5, sections 5 and 6.1): the single
// definition of "a link" that GPT's H1 projector and H0b's apply both read. This test compiles the patterns exactly as
// the fixture states (JavaScript, flag u, on the ASCII-lowercased text) and checks every example. It runs no SQL:
// Relief evaluates the same examples in PostgreSQL (prepared ~ regex) when H0b exists.
type Pattern = { name: string; regex: string; about: string };
type Refuse = { text: string; pattern: string; reason: string };
type Allow = { text: string; reason: string };
const fixture = JSON.parse(readFileSync(new URL('./history/fixtures/note-links-v1.json', import.meta.url), 'utf8')) as {
  fixture: string; version: number;
  prepare: { steps: string[] };
  dialect: { javascript_flags: string; postgresql_flags: string };
  known_hosts: string[]; common_tlds: string[]; not_covered: string[];
  patterns: Pattern[]; refuse: Refuse[]; allow: Allow[];
};

/** The fixture's one preparation step: A-Z to a-z, nothing else. */
const prepare = (text: string) => text.replace(/[A-Z]/g, c => String.fromCharCode(c.charCodeAt(0) + 32));
const compiled = fixture.patterns.map(pattern => ({ name: pattern.name, test: new RegExp(pattern.regex, fixture.dialect.javascript_flags) }));
const matching = (text: string) => compiled.filter(pattern => pattern.test.test(prepare(text))).map(pattern => pattern.name);
const hasLink = (text: string) => matching(text).length > 0;
const escaped = (list: string[]) => list.map(item => item.replace(/\./g, '\\.')).join('|');
const pattern = (name: string) => fixture.patterns.find(item => item.name === name)?.regex;

describe('history note links: the shared fixture', () => {
  it('is version 1 with the stated preparation and flags', () => {
    expect([fixture.fixture, fixture.version]).toEqual(['note-links', 1]);
    expect(fixture.prepare.steps).toEqual(['ascii_lowercase']);
    expect([fixture.dialect.javascript_flags, fixture.dialect.postgresql_flags]).toEqual(['u', '']);
    expect(fixture.patterns.map(item => item.name)).toEqual(['scheme', 'www', 'email', 'known_host', 'host_with_path', 'common_tld']);
  });

  it('refuses every refuse example through the pattern it names', () => {
    expect(fixture.refuse.length).toBeGreaterThanOrEqual(40);
    const failed = fixture.refuse.filter(example => !matching(example.text).includes(example.pattern)).map(example => example.reason);
    expect(failed).toEqual([]);
  });

  it('allows every allow example', () => {
    expect(fixture.allow.length).toBeGreaterThanOrEqual(40);
    const failed = fixture.allow.filter(example => hasLink(example.text)).map(example => `${example.reason}: ${matching(example.text).join(',')}`);
    expect(failed).toEqual([]);
  });

  it('gives every pattern an example that only it refuses', () => {
    const sole = new Set(fixture.refuse.filter(example => matching(example.text).length === 1).map(example => matching(example.text)[0]));
    expect(fixture.patterns.map(item => item.name).filter(name => !sole.has(name))).toEqual([]);
  });

  it('keeps the examples well formed: NFC, LF, one reason each, no text twice', () => {
    const all = [...fixture.refuse, ...fixture.allow];
    expect(all.filter(example => example.text !== example.text.normalize('NFC') || example.text.includes('\r') || !example.text || !example.reason)).toEqual([]);
    expect(new Set(all.map(example => example.text)).size).toBe(all.length);
    const names = new Set(fixture.patterns.map(item => item.name));
    expect(fixture.refuse.filter(example => !names.has(example.pattern))).toEqual([]);
  });

  it('builds the two list patterns from their lists', () => {
    expect(pattern('known_host')).toBe(`(?:^|[^a-z0-9-])(?:${escaped(fixture.known_hosts)})(?:$|[^a-z0-9-])`);
    expect(pattern('common_tld')).toBe(`[a-z0-9]\\.(?:${fixture.common_tlds.join('|')})(?:$|[^a-z0-9-])`);
    for (const list of [fixture.known_hosts, fixture.common_tlds]) {
      expect(new Set(list).size).toBe(list.length);
      expect(list.filter(item => !/^[a-z0-9]+(?:\.[a-z0-9]+)*$/.test(item))).toEqual([]);
    }
  });

  it('shows each known host bare and with a path in a refuse example', () => {
    const texts = fixture.refuse.filter(example => example.pattern === 'known_host').map(example => prepare(example.text));
    // Bare: the host is not followed by a path anywhere in the example.
    const bare = (host: string) => texts.some(text => text.includes(host) && !text.includes(`${host}/`));
    const withPath = (host: string) => texts.some(text => text.includes(`${host}/`));
    expect(fixture.known_hosts.length).toBeGreaterThanOrEqual(6);
    expect(fixture.known_hosts.filter(host => !bare(host))).toEqual([]);
    expect(fixture.known_hosts.filter(host => !withPath(host))).toEqual([]);
    // Each host is refused by the host pattern itself, not only by a neighbouring rule.
    const known = compiled.find(item => item.name === 'known_host')!.test;
    expect(fixture.known_hosts.filter(host => !known.test(host) || !known.test(`${host}/xxxx`) || !known.test(`sub.${host}`))).toEqual([]);
  });

  it('shows each common ending in a refuse example', () => {
    const texts = fixture.refuse.filter(example => example.pattern === 'common_tld').map(example => prepare(example.text));
    expect(fixture.common_tlds.filter(tld => !texts.some(text => new RegExp(`\\.${tld}(?:$|[^a-z0-9-])`, 'u').test(text)))).toEqual([]);
  });

  it('uses only the common dialect of JavaScript (u) and PostgreSQL advanced regular expressions', () => {
    for (const { name, regex } of fixture.patterns) {
      expect(regex, name).toMatch(/^[\x21-\x7e]+$/);                    // printable ASCII, no space
      expect(regex, name).not.toMatch(/\\(?!\.)/);                      // \. is the only escape: no \p \b \d \w \s \k \1
      expect(regex, name).not.toMatch(/\(\?(?!:)/);                     // no lookahead, lookbehind, named group, inline flag
      expect(regex, name).not.toMatch(/^\*\*\*/);                       // no PostgreSQL director
      const brackets = regex.match(/\[\^?[^\]]*\]/g) ?? [];
      for (const bracket of brackets) {
        const body = bracket.slice(1, -1).replace(/^\^/, '');
        expect(body, name).toMatch(/^[a-z0-9_~%?#=&@+.-]+$/);           // no \ [ : ^ inside, so no escape and no POSIX class
        expect(body.replace(/a-z|0-9/g, '').replace(/-$/, ''), name).not.toContain('-'); // - only in a-z, 0-9, or last
      }
      const outside = regex.replace(/\[\^?[^\]]*\]/g, 'C').replace(/\\\./g, 'D');
      expect(outside, name).not.toMatch(/[\[\].]/);                     // no nested bracket, no unescaped dot
      expect(outside, name).not.toMatch(/[+*?}][+?]/);                  // no lazy or possessive quantifier
      expect(outside.replace(/\{2,\}|\{0,31\}/g, ''), name).not.toMatch(/[{}]/); // {2,} and {0,31} are the only bounds
      expect(outside.replace(/\(\?:[\^$]\|/g, '(?:'), name).not.toMatch(/[\^$]/); // anchors only as (?:^| and (?:$|
      expect(outside.replace(/\(\?:/g, ''), name).not.toMatch(/[(?]/);  // every group is (?: ), and there is no ? quantifier
    }
  });

  it('prepares text by folding A-Z only, so a look-alike capital is not a letter', () => {
    expect(prepare('HTTPS://Example.TEST/ครู\u212A\u0130')).toBe('https://example.test/ครู\u212A\u0130');
    // /iu would fold U+212A KELVIN SIGN to k and U+017F LONG S to s; the fixture's patterns must not.
    expect(hasLink('\u212A://y')).toBe(false);
    expect(hasLink('example.te\u017Ft/abc')).toBe(false);
    expect(hasLink('X://Y')).toBe(true);
  });

  it('gives the same answer for the whole text and for its whitespace-separated parts', () => {
    // Revision 7: the workbook masks a whole cell (a split link left its tail visible), but every example still has
    // its link inside one part, so the rule reads the same either way.
    const byPart = (text: string) => text.split(/\s+/u).some(part => part !== '' && hasLink(part));
    expect([...fixture.refuse, ...fixture.allow].filter(example => byPart(example.text) !== hasLink(example.text)).map(example => example.reason)).toEqual([]);
  });

  // Relief 8 Oct 23:40 P3 4: the unbounded scheme run backtracked quadratically in V8 (1.6 s for one 50,000-character
  // note). Bounded at 32 it answers fast. It answers as the unbounded form except where not_covered says: the 31
  // characters before :// hold no letter (Relief 9 Oct 01:02 P3).
  it('answers a long run of letters quickly, and as the unbounded scheme pattern would except the listed case', () => {
    const scheme = compiled.find(pattern => pattern.name === 'scheme')!.test, unbounded = /[a-z][a-z0-9+.-]*:\/\//u;
    const long = 'a'.repeat(50000), started = performance.now();
    expect(hasLink(long)).toBe(false);
    expect(performance.now() - started).toBeLessThan(400);
    for (const text of [long, long + '://x', 'a'.repeat(31) + '://', 'a'.repeat(32) + '://', 'a'.repeat(33) + '://', '9'.repeat(40) + 'a://', ':// a', 'a.b+c-d://',
      ...[...fixture.refuse, ...fixture.allow].map(example => prepare(example.text))])
      expect(scheme.test(text), text.slice(0, 40)).toBe(unbounded.test(text));
    // The listed difference (32 or more non-letters before ://), and its edge: 31 still match (Relief 9 Oct 01:58).
    for (const text of ['a' + '0'.repeat(32) + '://x', 'x' + '-'.repeat(32) + '://y', 'a' + '.+-9'.repeat(8) + '://']) {
      expect(unbounded.test(text), text).toBe(true); expect(scheme.test(text), text).toBe(false);
    }
    for (const text of ['a' + '0'.repeat(31) + '://x', 'x' + '-'.repeat(31) + '://y']) expect(scheme.test(text), text).toBe(true);
    expect(fixture.not_covered.some(line => line.includes('32 or more characters just before ://'))).toBe(true);
  });

  it('does not treat a phone number as a link', () => {
    for (const text of ['000-000-0000', '+66 00 000 0000', 'tel:0000000000', 'Tel: 0-0000-0000', 'โทร 0000000000 ต่อ 12']) expect(hasLink(text), text).toBe(false);
  });
});
