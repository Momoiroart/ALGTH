import { describe, expect, it } from 'vitest';
import { posnModules } from '../../modules.ts';
import { sceneFor } from './index.ts';
import { SlimeScene } from './SlimeScene.tsx';

describe('the game slot (the Owner, 9 Oct 21:50: a game per module)', () => {
  it('fills the loops module with the slimes, and any module without its own game yet with the same scene', () => {
    expect(sceneFor('posn-loops').Scene).toBe(SlimeScene);
    for (const module of posnModules) expect(sceneFor(module.slug).Scene, module.slug).toBeTypeOf('function');
    expect(sceneFor(undefined).Scene).toBe(SlimeScene);
  });
});
