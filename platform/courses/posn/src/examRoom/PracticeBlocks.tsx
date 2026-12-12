import { useRef, type ComponentProps } from 'react';
import { Minus, Plus, Scan } from 'lucide-react';
import { Workspace, WorkspaceSvg } from 'blockly/core';
import { BlockEditor } from '../blocks/engine.tsx';

// Replace the small SVG zoom controls inside this drawer only.
export default function PracticeBlocks(props: ComponentProps<typeof BlockEditor>) {
  const host = useRef<HTMLDivElement>(null);
  const en = props.locale === 'en';
  function zoom(delta: number) {
    const space = Workspace.getAll().find((ws): ws is WorkspaceSvg =>
      ws instanceof WorkspaceSvg && !ws.isFlyout && !!host.current?.contains(ws.getInjectionDiv()));
    if (!space) return;
    if (delta) space.zoomCenter(delta);
    else { space.zoomToFit(); space.scrollCenter(); }
  }
  return <div ref={host}>
    <BlockEditor {...props}/>
    <div className="hk-block-actions">
      <button type="button" onClick={() => zoom(-1)} aria-label={en ? 'Zoom blocks out' : 'ย่อบล็อก'}><Minus/></button>
      <button type="button" onClick={() => zoom(0)} aria-label={en ? 'Fit all blocks' : 'ดูบล็อกทั้งหมด'}><Scan/></button>
      <button type="button" onClick={() => zoom(1)} aria-label={en ? 'Zoom blocks in' : 'ขยายบล็อก'}><Plus/></button>
    </div>
  </div>;
}
