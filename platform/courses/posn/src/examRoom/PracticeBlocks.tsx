import { useEffect, useRef, type ComponentProps } from 'react';
import { LocateFixed, Maximize2, Minimize2, Minus, Plus } from 'lucide-react';
import * as Blockly from 'blockly/core';
import { Workspace, WorkspaceSvg } from 'blockly/core';
import { BlockEditor } from '../blocks/engine.tsx';

type Props = ComponentProps<typeof BlockEditor> & {
  fullscreen?: boolean;
  onToggleFullscreen?: () => void;
};

// Replace the small SVG zoom controls inside this playground and keep Blockly resized across drawer/fullscreen transitions.
export default function PracticeBlocks({ fullscreen = false, onToggleFullscreen, ...props }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const en = props.locale === 'en';

  function findSpace() {
    return Workspace.getAll().find((ws): ws is WorkspaceSvg =>
      ws instanceof WorkspaceSvg && !ws.isFlyout && !!host.current?.contains(ws.getInjectionDiv()));
  }

  function zoom(delta: number) {
    const space = findSpace();
    if (!space) return;
    if (delta) space.zoomCenter(delta);
    else {
      space.zoomToFit();
      if (space.scale > 1.05) space.setScale(1.05);
      space.scrollCenter();
    }
  }

  useEffect(() => {
    const resize = () => {
      const space = findSpace();
      if (space) {
        Blockly.svgResize(space);
        if (!fullscreen && space.scale > 1.05) space.setScale(0.95);
        space.scrollCenter();
      }
      window.dispatchEvent(new Event('resize'));
    };
    const raf = requestAnimationFrame(resize);
    const timer = setTimeout(resize, 220);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [fullscreen]);

  const fsLabel = fullscreen
    ? (en ? 'Exit fullscreen' : 'ย่อกลับแถบข้าง')
    : (en ? 'Expand fullscreen' : 'ขยายเต็มจอ');

  return <div className="hk-blocks-wrap" ref={host}>
    <BlockEditor {...props}/>
    <div className="hk-block-actions">
      <button type="button" onClick={() => zoom(-1)} aria-label={en ? 'Zoom blocks out' : 'ย่อบล็อก'} title={en ? 'Zoom blocks out' : 'ย่อบล็อก'}>
        <Minus aria-hidden="true"/>
      </button>
      <button type="button" onClick={() => zoom(0)} aria-label={en ? 'Fit all blocks' : 'จัดกึ่งกลางบล็อก'} title={en ? 'Fit all blocks' : 'จัดกึ่งกลางบล็อก'}>
        <LocateFixed aria-hidden="true"/>
      </button>
      <button type="button" onClick={() => zoom(1)} aria-label={en ? 'Zoom blocks in' : 'ขยายบล็อก'} title={en ? 'Zoom blocks in' : 'ขยายบล็อก'}>
        <Plus aria-hidden="true"/>
      </button>
      {onToggleFullscreen && (
        <button type="button" className="hk-fs-btn" data-action="fullscreen" aria-pressed={fullscreen}
          onClick={onToggleFullscreen} aria-label={fsLabel} title={fsLabel}>
          {fullscreen ? <Minimize2 aria-hidden="true"/> : <Maximize2 aria-hidden="true"/>}
        </button>
      )}
    </div>
  </div>;
}
