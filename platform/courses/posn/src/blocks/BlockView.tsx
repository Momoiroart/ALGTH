// A block program as a read-only picture (H0): the real Blockly blocks in the Blockly look (geras) or the
// Scratch-style look (zelos, no Scratch branding). The picture is sized to the blocks and shrinks to fit a phone; it
// cannot be dragged or edited. Screen readers get the same program as text lines (blockText) instead of the picture.
import { useEffect, useMemo, useRef } from 'react';
import * as Blockly from 'blockly/core';
import { blockText, type BlockProgram } from './run.ts';
// The sprite blocks a Scratch-look program uses must be defined before it loads.
import './sprite.ts';
import './blocks.css';

export type BlockLook = 'blockly' | 'scratch';
const PAD = 12;

export function BlockView({ program, look = 'blockly', label }: { program: BlockProgram; look?: BlockLook; label: string }) {
  const host = useRef<HTMLDivElement>(null);
  const lines = useMemo(() => blockText(program), [program]);
  useEffect(() => {
    const box = host.current;
    if (!box) return;
    const workspace = Blockly.inject(box, {
      readOnly: true, renderer: look === 'scratch' ? 'zelos' : 'geras', sounds: false, trashcan: false,
      move: { scrollbars: false, drag: false, wheel: false }, zoom: { controls: false, wheel: false, pinch: false },
    });
    Blockly.serialization.workspaces.load(program, workspace);
    const fit = () => {
      workspace.setScale(1);
      const blocks = workspace.getBlocksBoundingBox();
      const width = blocks.right - blocks.left; const height = blocks.bottom - blocks.top;
      const scale = Math.min(1, (box.clientWidth - 2 * PAD) / width);
      workspace.setScale(scale);
      box.style.height = `${Math.ceil(height * scale + 2 * PAD)}px`;
      Blockly.svgResize(workspace);
      workspace.translate(PAD - blocks.left * scale, PAD - blocks.top * scale);
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(box);
    return () => { watch.disconnect(); workspace.dispose(); };
  }, [program, look]);
  return (
    <figure className="block-view" data-look={look} translate="no" lang="en" dir="ltr">
      <div ref={host} className="block-view-picture" aria-hidden="true"/>
      <figcaption className="trace-sr">{label}: {lines.join('; ')}</figcaption>
    </figure>
  );
}
