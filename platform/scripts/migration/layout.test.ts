import { describe, expect, it } from 'vitest';
import { checkLayout, LAYOUT } from './layout.ts';

// Relief, 5 Oct 2026: the kept Class database export numbers its branch title "20.Full-BranchName", like its
// numbered neighbours. The alias is accepted for that one column only; every other title there is still refused.
const classdbHeader = (branchTitle: string) => Array.from({ length: LAYOUT.classdb.width }, (_, index) =>
  index === 19 ? branchTitle : LAYOUT.classdb.headers[index] ?? `Synthetic column ${index}`);
const refusal = (fn: () => void) => { try { fn(); return null; } catch (error) { const e = error as { code?: string; row?: number; column?: number }; return { code: e.code, row: e.row, column: e.column }; } };

describe('Class database branch title (column 20)', () => {
  it.each(['Full-BranchName', '20.Full-BranchName', ' 20.full-branchname '])('accepts %j', title => {
    expect(() => checkLayout('classdb', [classdbHeader(title)])).not.toThrow();
  });
  it.each(['21.Full-BranchName', 'Branch', '20.Full-BranchName extra', ''])('refuses %j at column 20', title => {
    expect(refusal(() => checkLayout('classdb', [classdbHeader(title)]))).toEqual({ code: 'layout_mismatch', row: 1, column: 20 });
  });
  it('accepts the alias only in column 20', () => {
    const header = classdbHeader('Full-BranchName');
    header[17] = '20.Full-BranchName';
    expect(() => checkLayout('classdb', [header])).toThrow();
  });
});
