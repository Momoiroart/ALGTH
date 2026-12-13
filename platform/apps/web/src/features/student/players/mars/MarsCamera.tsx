import { useEffect, useState } from 'react';
import { Grid2X2, MountainSnow } from 'lucide-react';

export type CameraView = 'story' | 'birdseye';

export function useMarsCamera(locale: 'th' | 'en') {
  const [cameraView, setCameraView] = useState<CameraView>('story');
  const overhead = cameraView === 'birdseye';
  const toggle = () => setCameraView(old => old === 'story' ? 'birdseye' : 'story');
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (event.repeat || event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey ||
          (event.code !== 'KeyV' && event.key.toLowerCase() !== 'v')) return;
      if (event.target instanceof HTMLElement && (event.target.isContentEditable ||
          event.target.closest('input,textarea,select,[role="textbox"],.blocklyHtmlInput'))) return;
      if (document.querySelector('[aria-modal="true"],dialog[open],.intro-cutscene,.blocklyWidgetDiv input')) return;
      event.preventDefault();
      toggle();
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);
  const th = locale === 'th';
  const action = overhead ? (th ? 'กลับมุมเรื่องราว' : 'Back to Story') :
    (th ? 'มองจากด้านบนเพื่อนับช่อง' : "Count tiles from a bird’s-eye view");
  const button = <button type="button" className="mars-camera" data-camera-view={cameraView}
    aria-label={th ? 'สลับมุมเรื่องราวและมุมสูง' : "Switch Story and Bird’s-Eye views"}
    title={action + ' (V)'} aria-pressed={overhead} aria-keyshortcuts="V" onClick={toggle}>
    {overhead ? <Grid2X2 size={25} aria-hidden/> : <MountainSnow size={27} aria-hidden/>}
  </button>;
  return { cameraView, button };
}
