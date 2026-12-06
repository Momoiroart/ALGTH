// The Rover's program editor for Mars lessons: a real Blockly workspace (Scratch look, zelos) with the mission's palette
// and the Rover blocks in the lesson's language. It lives in the course package, which owns Blockly (the app does not
// depend on it). The parent reads the program with `save()` and gets a count of blocks under the green flag.
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as Blockly from 'blockly/core';
import * as BlocklyTh from 'blockly/msg/th';
import * as BlocklyEn from 'blockly/msg/en';
import { defineRoverBlocks, flagStacks, type RoverBlock } from '../blocks/rover.ts';
import type { BlockProgram } from '../blocks/run.ts';
import { BLOCKLY_MEDIA } from '../blocks/BlockView.tsx';

export interface RoverWorkspaceHandle { save(): BlockProgram }
export interface RoverWorkspaceProps {
  locale: 'en' | 'th';
  palette: readonly RoverBlock[];
  /** A saved program (Blockly's JSON save) or the mission's starter blocks under the flag. */
  program: BlockProgram | null;
  starter: readonly RoverBlock[];
  /** Blocks in the flag stack, after every change. */
  onCount: (blocks: number) => void;
  /** The learner dragged a block from the palette (the first-time tutorial's "done"). */
  onDrag?: () => void;
}

const stack = (types: readonly RoverBlock[]) => {
  const chain = (rest: readonly RoverBlock[]): Record<string, unknown> | undefined =>
    rest.length ? { type: rest[0]!, ...(rest.length > 1 ? { next: { block: chain(rest.slice(1))! } } : {}) } : undefined;
  return types.length ? [{ ...chain(types)!, x: 24, y: 24 }] : [];
};

export const RoverWorkspace = forwardRef<RoverWorkspaceHandle, RoverWorkspaceProps>(function RoverWorkspace({ locale, palette, program, starter, onCount, onDrag }, ref) {
  const host = useRef<HTMLDivElement>(null);
  const workspace = useRef<Blockly.WorkspaceSvg | null>(null);
  const handlers = useRef({ onCount, onDrag }); handlers.current = { onCount, onDrag };
  useImperativeHandle(ref, () => ({ save: () => (workspace.current ? Blockly.serialization.workspaces.save(workspace.current) : { blocks: { languageVersion: 0, blocks: [] } }) as BlockProgram }), []);

  useEffect(() => {
    if (!host.current) return;
    Blockly.setLocale((locale === 'th' ? BlocklyTh : BlocklyEn) as unknown as Record<string, string>);
    defineRoverBlocks(locale);
    const theme = Blockly.Theme.defineTheme(`mars-${locale}`, {
      name: `mars-${locale}`, base: Blockly.Themes.Zelos,
      fontStyle: { family: 'Nunito, Sarabun, sans-serif', weight: '800', size: 13 },
      componentStyles: { workspaceBackgroundColour: '#fbf6ef', toolboxBackgroundColour: '#f3e9dd', flyoutBackgroundColour: '#f3e9dd', flyoutOpacity: .97, scrollbarColour: '#d9c6b4' },
    });
    const ws = Blockly.inject(host.current, {
      renderer: 'zelos', theme, media: BLOCKLY_MEDIA, trashcan: false, sounds: false,
      move: { scrollbars: true, drag: true, wheel: false }, zoom: { controls: false, startScale: window.innerWidth < 720 ? .78 : .92 },
      // The flyout scrollbar sits over the palette blocks (Director #11954); the palette fits without it.
      flyout: { scrollbars: false },
      toolbox: { kind: 'flyoutToolbox', contents: palette.map(type => ({ kind: 'block', type })) },
    });
    workspace.current = ws;
    const saved = (program as { blocks?: { blocks?: unknown[] } } | null)?.blocks?.blocks;
    Blockly.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks: saved ?? stack(starter) } }, ws);
    const count = () => handlers.current.onCount(flagStacks(Blockly.serialization.workspaces.save(ws) as BlockProgram).blocks);
    count();
    ws.addChangeListener(event => {
      if (event.type === Blockly.Events.BLOCK_CREATE && !event.isUiEvent) handlers.current.onDrag?.();
      if (event.type === Blockly.Events.BLOCK_CREATE || event.type === Blockly.Events.BLOCK_DELETE || event.type === Blockly.Events.BLOCK_MOVE || event.type === Blockly.Events.BLOCK_CHANGE) count();
    });
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => Blockly.svgResize(ws)) : null;
    observer?.observe(host.current);
    return () => { observer?.disconnect(); ws.dispose(); workspace.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one workspace per mission (palette/starter) and language
  }, [locale, palette, starter]);

  return <div ref={host} className="mars-blockly"/>;
});
