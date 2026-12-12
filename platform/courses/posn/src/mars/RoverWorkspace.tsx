// The Rover's program editor for Mars lessons: a real Blockly workspace (Scratch look, zelos) with the mission's palette
// and the Rover blocks in the lesson's language. It lives in the course package, which owns Blockly (the app does not
// depend on it). The parent reads the program with `save()` and gets a count of blocks under the green flag.
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as Blockly from 'blockly/core';
import * as BlocklyTh from 'blockly/msg/th';
import * as BlocklyEn from 'blockly/msg/en';
import { defineRoverBlocks, flagStacks, starterBlocks, type RoverBlock, type RoverStarter } from '../blocks/rover.ts';
import type { BlockProgram } from '../blocks/run.ts';
import { BLOCKLY_MEDIA } from '../blocks/BlockView.tsx';

export interface RoverWorkspaceHandle {
  save(): BlockProgram;
  /** Narrow screens (<=720px): the palette is an overlay drawer, closed by default. */
  setPalette(open: boolean): void;
}
export interface RoverWorkspaceProps {
  locale: 'en' | 'th';
  palette: readonly (RoverBlock | 'rover_exhibit' | 'rover_say')[];
  /** Project-only definitions and draft edits. Ordinary missions keep the original palette and save on Run. */
  configureProject?: (locale: 'en' | 'th') => void;
  onEdit?: (program: BlockProgram) => void;
  /** A saved program (Blockly's JSON save) or the mission's starter blocks under the flag. */
  program: BlockProgram | null;
  starter: readonly RoverStarter[];
  /** Blocks in the flag stack, after every change. */
  onCount?: (blocks: number) => void;
  /** The learner dragged a block from the palette (the first-time tutorial's "done"). */
  onDrag?: () => void;
  /** Narrow screens: the palette drawer opened or closed (a drop, a tap on the canvas or the parent's setPalette). */
  onPalette?: (open: boolean) => void;
  /** id for the toggle's aria-controls. */
  id?: string;
}

/** The palette becomes an overlay drawer at the same width as the app's phone layout (mars.css @media max-width 720px). */
const NARROW = '(max-width: 720px)';
const narrowQuery = () => (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(NARROW) : null);
/** True on the drawer layout; follows a rotation or resize across 720px, so the drawer and its toggle stay in step with mars.css. */
export function useNarrowPalette() {
  const [narrow, setNarrow] = useState(() => narrowQuery()?.matches ?? false);
  useEffect(() => {
    const query = narrowQuery(); if (!query) return;
    const change = () => setNarrow(query.matches);
    change(); query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, []);
  return narrow;
}

const stack = (types: readonly RoverStarter[]) => starterBlocks(types).blocks.blocks;

export const RoverWorkspace = forwardRef<RoverWorkspaceHandle, RoverWorkspaceProps>(function RoverWorkspace({ locale, palette, program, starter, onCount, onDrag, onPalette, id, configureProject, onEdit }, ref) {
  const host = useRef<HTMLDivElement>(null);
  const workspace = useRef<Blockly.WorkspaceSvg | null>(null);
  const handlers = useRef({ onCount, onDrag, onPalette, onEdit }); handlers.current = { onCount, onDrag, onPalette, onEdit };
  const toolbox = useRef<Blockly.utils.toolbox.FlyoutItemInfoArray>([]);
  const narrow = useNarrowPalette();
  // Crossing 720px rebuilds the workspace in the other layout; the learner's unsaved blocks carry over.
  const kept = useRef<unknown[] | null>(null);
  useImperativeHandle(ref, () => ({
    save: () => (workspace.current ? Blockly.serialization.workspaces.save(workspace.current) : { blocks: { languageVersion: 0, blocks: [] } }) as BlockProgram,
    setPalette: open => {
      const fly = workspace.current?.getFlyout() as Blockly.Flyout | null | undefined;
      if (!fly || !fly.autoClose) return;
      if (open) fly.show(toolbox.current); else fly.hide();
    },
  }), []);

  useEffect(() => {
    if (!host.current) return;
    Blockly.setLocale((locale === 'th' ? BlocklyTh : BlocklyEn) as unknown as Record<string, string>);
    defineRoverBlocks(locale);
    configureProject?.(locale);
    const theme = Blockly.Theme.defineTheme(`mars-${locale}`, {
      name: `mars-${locale}`, base: Blockly.Themes.Zelos,
      fontStyle: { family: 'Nunito, Sarabun, sans-serif', weight: '800', size: 13 },
      componentStyles: { workspaceBackgroundColour: '#fbf6ef', toolboxBackgroundColour: '#f3e9dd', flyoutBackgroundColour: '#f3e9dd', flyoutOpacity: .97, scrollbarColour: '#d9c6b4' },
    });
    // A fresh workspace starts with the drawer closed; tell the parent so its toggle's aria-expanded agrees.
    handlers.current.onPalette?.(false);
    toolbox.current = palette.map(type => ({ kind: 'block' as const, type }));
    const ws = Blockly.inject(host.current, {
      renderer: 'zelos', theme, media: BLOCKLY_MEDIA, trashcan: false, sounds: false,
      // Narrow: the drawer overlays the canvas, so the program has the panel's full width and needs no sideways bar
      // (the bar sat on the last block's label at 390px in CP2 9bbe7edd).
      move: { scrollbars: narrow ? { horizontal: false, vertical: true } : true, drag: true, wheel: false },
      zoom: { controls: false, startScale: configureProject ? 1 : narrow ? .78 : .92 },
      toolbox: { kind: 'flyoutToolbox', contents: toolbox.current },
    });
    workspace.current = ws;
    // Narrow: auto-close flyout (Blockly then hides it on a drag-out or a tap on the canvas, and does not reserve its width).
    const fly = narrow ? ws.getFlyout() as Blockly.Flyout | null : null;
    let open = false;
    const tellPalette = () => { if (fly && fly.isVisible() !== open) { open = fly.isVisible(); handlers.current.onPalette?.(open); } };
    if (fly) {
      // Blockly hides an auto-close flyout itself (a drag-out, a tap on the canvas) without a workspace event,
      // so report every visibility change from the one place they all pass through. Focus stays where the learner is.
      const setVisible = fly.setVisible.bind(fly);
      fly.setVisible = visible => { setVisible(visible); tellPalette(); };
      fly.setAutoClose(true); fly.hide();
    }
    const saved = (program as { blocks?: { blocks?: unknown[] } } | null)?.blocks?.blocks;
    const blocks = kept.current ?? saved ?? stack(starter); kept.current = null;
    // Loading the saved or starter program is not the learner dragging a block: without this, its BLOCK_CREATE events
    // reached the listener below and finished the first-time "drag a block" tutorial before it was shown (step 2, 11 Dec).
    Blockly.Events.disable();
    try { Blockly.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks } }, ws); } finally { Blockly.Events.enable(); }
    const report = (edited: boolean) => {
      const { onCount, onEdit } = handlers.current;
      if (!onCount && !(edited && onEdit)) return;
      const savedProgram = Blockly.serialization.workspaces.save(ws) as BlockProgram;
      onCount?.(flagStacks(savedProgram).blocks);
      if (edited) onEdit?.(savedProgram);
    };
    report(false);
    ws.addChangeListener(event => {
      if (event.type === Blockly.Events.BLOCK_CREATE && !event.isUiEvent) {
        handlers.current.onDrag?.();
        // A block taken from the drawer: close it so the drop lands on the program, not under the drawer.
        if (fly?.isVisible()) fly.hide();
      }
      if (event.type === Blockly.Events.BLOCK_CREATE || event.type === Blockly.Events.BLOCK_DELETE || event.type === Blockly.Events.BLOCK_MOVE || event.type === Blockly.Events.BLOCK_CHANGE) {
        report(true);
      }
    });
    // Escape is handled by the parent (MarsPlayer), which also puts focus back on its toggle.
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => Blockly.svgResize(ws)) : null;
    observer?.observe(host.current);
    const layout = narrow;
    return () => {
      // Only a layout switch (rotation across 720px) keeps the blocks on screen; a new mission or language loads as before.
      if (narrowQuery()?.matches !== layout) kept.current = (Blockly.serialization.workspaces.save(ws) as { blocks?: { blocks?: unknown[] } }).blocks?.blocks ?? [];
      observer?.disconnect(); ws.dispose(); workspace.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one workspace per mission (palette/starter), language and layout
  }, [locale, palette, starter, narrow, configureProject]);

  return <div ref={host} id={id} className="mars-blockly"/>;
});
