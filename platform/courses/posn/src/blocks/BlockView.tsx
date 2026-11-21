// A block program as a read-only picture (H0): the real Blockly blocks in the Blockly look (geras) or the
// Scratch-style look (zelos, no Scratch branding). The picture is sized to the blocks and shrinks to fit a phone; it
// cannot be dragged or edited. Screen readers get the same program as text lines (blockText) instead of the picture.
import { useEffect, useMemo, useRef } from 'react';
import { Maximize2, X } from 'lucide-react';
import { ZoomViewer } from '@algorithmics/ui';
import * as Blockly from 'blockly/core';
import { blockText, type BlockProgram } from './run.ts';
import { useScrollStop } from '../components/scrollStop.ts';
// The sprite blocks a Scratch-look program uses must be defined before it loads.
import './sprite.ts';
import './blocks.css';

export type BlockLook = 'blockly' | 'scratch';
const PAD = 12;
/** Blockly's pictures and cursors, served by the app (apps/web/public/blockly-media, a copy of blockly/media): the site's
 * content security policy refuses Blockly's default, which loads them from Blockly's own website. */
export const BLOCKLY_MEDIA = '/blockly-media/';

type ZoomProps =
  /** G2 fix round 2 (Relief 15:09): zoom adds the kit's separate Zoom button under the blocks (ZoomViewer trigger="button"),
   *  as CodeBlock and CodeView do; its words come from the caller, never an English fallback. The zoomed copy may grow to
   *  twice its size to fill the dialog. */
  { zoom?: false; zoomLabels?: undefined } | { zoom: true; zoomLabels: { zoom: string; close: string } };

export function BlockView({ program, look = 'blockly', label, zoom, zoomLabels }: { program: BlockProgram; look?: BlockLook; label: string } & ZoomProps) {
  const picture = <BlockPicture program={program} look={look} label={label}/>;
  if (!zoom) return picture;
  return <ZoomViewer trigger="button" zoomLabel={zoomLabels.zoom} closeLabel={zoomLabels.close} title={label}
    zoomIcon={<Maximize2 size={16} strokeWidth={2.25} aria-hidden="true"/>}
    closeIcon={<X size={20} strokeWidth={2.25} aria-hidden="true"/>}
    zoomed={<BlockPicture program={program} look={look} label={label} most={2}/>}>
    {picture}
  </ZoomViewer>;
}

function BlockPicture({ program, look, label, most = 1 }: { program: BlockProgram; look: BlockLook; label: string; most?: number }) {
  const host = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLElement>(null);
  const scrolls = useScrollStop(frame, program);
  const lines = useMemo(() => blockText(program), [program]);
  useEffect(() => {
    const box = host.current;
    if (!box) return;
    const workspace = Blockly.inject(box, {
      readOnly: true, renderer: look === 'scratch' ? 'zelos' : 'geras', media: BLOCKLY_MEDIA, sounds: false, trashcan: false,
      move: { scrollbars: false, drag: false, wheel: false }, zoom: { controls: false, wheel: false, pinch: false },
    });
    Blockly.serialization.workspaces.load(program, workspace);
    // REWORK (Relief 31 Oct 07:02, must 8): the block words are never under 20 px from 1024, 16 px on a phone; blocks wider
    // than their column then scroll sideways in their own box (lesson-rework.css) instead of shrinking past that.
    // P1: the lesson flow keeps the same floor (its mark is set after this effect, so it is read when the blocks are fitted).
    const floor = () => ['rework', 'flow'].includes(document.documentElement.dataset.lessonLayout ?? '');
    const least = () => floor()
      ? (window.innerWidth >= 1024 ? 20 : 16) / ((workspace.getRenderer().getConstants().FIELD_TEXT_FONTSIZE || 11) * 4 / 3) : 0;
    const fit = () => {
      workspace.setScale(1);
      const blocks = workspace.getBlocksBoundingBox();
      const width = blocks.right - blocks.left; const height = blocks.bottom - blocks.top;
      const scale = Math.max(least(), Math.min(most, (box.clientWidth - 2 * PAD) / width));
      workspace.setScale(scale);
      if (floor()) box.style.minWidth = `${Math.ceil(width * scale + 2 * PAD)}px`;
      box.style.height = `${Math.ceil(height * scale + 2 * PAD)}px`;
      Blockly.svgResize(workspace);
      workspace.translate(PAD - blocks.left * scale, PAD - blocks.top * scale);
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(box);
    return () => { watch.disconnect(); workspace.dispose(); };
  }, [program, look, most]);
  return (
    // Relief r3 H6 (axe aria-hidden-focus): Blockly makes its workspace a tab stop; the picture is read out as text in the
    // caption, so it is inert (no stop, no pointer). Blocks wider than a phone scroll sideways in the figure, which is then
    // the one tab stop (scrollable-region-focusable), named by its caption.
    <figure ref={frame} className="block-view" data-look={look} translate="no" lang="en" dir="ltr" tabIndex={scrolls ? 0 : undefined}>
      <div ref={host} className="block-view-picture" aria-hidden="true" inert/>
      <figcaption className="trace-sr">{label}: {lines.join('; ')}</figcaption>
    </figure>
  );
}
