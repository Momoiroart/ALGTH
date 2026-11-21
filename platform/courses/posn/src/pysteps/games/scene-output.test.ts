// Regression: snippets presented as full programs must define their inputs and show all stdout.
// These three regressions execute CPython, not a hard-coded answer id.
import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { tentRounds } from './tent.ts';
import { workshopRounds } from './workshop.ts';

const stdout = (scene: unknown) => execFileSync('python', ['-I', '-c', String(scene)], {
  encoding: 'utf8', timeout: 2000, windowsHide: true,
}).replace(/\r\n/g, '\n').trimEnd();

describe('G4 standalone scene outputs', () => {
  it('defines both lists before demonstrating sort vs sorted', () => {
    const round = tentRounds('sorter', 'en', false)[0];
    expect(stdout(round.scene)).toBe(round.result);
  });
  it('defines the collections and reports their type names accurately', () => {
    const round = tentRounds('bundles', 'en', false)[0];
    expect(stdout(round.scene)).toBe(round.result);
  });
  it('shows both the function print and the final returned None', () => {
    const round = workshopRounds('recipes', 'en', false)[1];
    expect(stdout(round.scene)).toBe(round.result);
  });
});
