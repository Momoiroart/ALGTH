import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as registry from './assetRegistry';
import { moduleLook } from '../chart/islandLooks';
import { moduleNarrativeKey, moduleStoryKey, lessonWaypointArt, courseCoverArt } from '../chart/storyArt';
import { studentEn } from '../../../i18n/student.en';
import { studentTh } from '../../../i18n/student.th';

const ids = [1, 2, 3].map(n => `e1900000-0000-4000-8000-00000000000${n}`);

describe('student asset registry', () => {
  it('resolves canonical worlds by UUID, not the position in a filtered or reordered map', () => {
    for (const [index, model] of ['knight', 'beacon', 'meadow'].entries()) {
      expect(moduleLook('knight', ids[index]!, 0).models).toEqual([model]);
      expect(moduleLook('knight', ids[index]!, 8).models).toEqual([model]);
      expect(registry.knightWorld(ids[index]!)?.island.models).toEqual([model]);
    }
  });
  it('resolves lesson ranges and preserves narrative and art keys', () => {
    for (let n = 1; n <= 12; n++) {
      const world = n <= 5 ? 0 : n <= 8 ? 1 : 2;
      expect(registry.knightWorld('', [`ck-l${n}`])?.moduleId).toBe(ids[world]);
      expect(moduleNarrativeKey('', [`ck-l${n}`])).toBe(['knight', 'knightFrost', 'knightWorksheets'][world]);
      expect(moduleStoryKey('', [`ck-l${n}`])).toBe(`module-knight-${world + 1}`);
    }
    expect(registry.knightWorld(ids[1]!, ['ck-l1'])?.moduleId).toBe(ids[1]);
    expect(registry.knightWorld('', ['ck-l99'])).toBeUndefined();
    expect(registry.knightWorld('', ['ck-l6', 'unrelated'])).toBeUndefined();
  });
  it('takes world titles from existing translated narrative copy', () => {
    expect(studentEn.knightWorldTitles).toEqual({
      knight: 'World 1 · Linear Algorithms (Lantern Isles)',
      knightFrost: 'World 2 · Loops (Frost Peak & Dragon Tower)',
      knightWorksheets: 'World 3 · ScratchJr Adventure',
    });
    expect(studentTh.knightWorldTitles).toEqual({
      knight: 'โลกที่ 1 · อัลกอริทึมแบบลำดับ (หมู่เกาะโคมไฟ)',
      knightFrost: 'โลกที่ 2 · ลูป (ยอดเขาหิมะและหอคอยมังกร)',
      knightWorksheets: 'โลกที่ 3 · ผจญภัย ScratchJr',
    });
    for (const copy of [studentEn, studentTh]) {
      for (const id of ids) {
        const world = registry.knightWorld(id)!;
        expect(registry.knightWorldTitle(id, [], copy)).toBe(copy.knightWorldTitles[world.narrativeKey]);
        expect(copy.moduleStories[world.narrativeKey].title).not.toBe(copy.knightWorldTitles[world.narrativeKey]);
      }
    }
  });
  it.each(['hkico-python', 'hkico-blockly', 'hkico-scratch', 'posn-python', 'posn', 'posn-practical', 'luau', 'coding-knight'])('%s has an existing family cover', slug => {
    const cover = courseCoverArt(slug)!;
    expect(cover).toBeTruthy();
    expect(cover).toMatch(slug.startsWith('hkico-') ? /desert-map-r1/ : /course-(posn|luau|knight)/);
  });
  it('unknown courses get an existing safe fallback', () => {
    expect(courseCoverArt('unknown')).toMatch(/island-meadow/);
  });
  it('frost metadata is alpha pending without changing the rendered props', () => {
    expect(registry.FROST_WAYPOINTS.map(entry => entry.slug)).toEqual(['ck-l6', 'ck-l7', 'ck-l8']);
    registry.FROST_WAYPOINTS.forEach(entry => {
      expect(entry.alphaPending).toBe(true);
      expect(lessonWaypointArt(entry.slug)).toBe(entry.art);
      expect(existsSync(fileURLToPath(new URL(entry.art, import.meta.url)))).toBe(true);
    });
  });
  it('catalogues archive candidates only as unverified, pending-license metadata', () => {
    expect(registry.ARCHIVE_CATALOGUE.map(entry => entry.id)).toEqual(['desert', 'kingdom', 'kit', 'dao', 'chest']);
    registry.ARCHIVE_CATALOGUE.forEach(entry => {
      expect(entry.license).toBe('pending-license');
      expect(entry.availability).toBe('unverified');
      expect(entry).not.toHaveProperty('art');
      expect(entry).not.toHaveProperty('path');
    });
  });
});
