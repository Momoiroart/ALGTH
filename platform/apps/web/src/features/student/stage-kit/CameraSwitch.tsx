import { useEffect, useRef } from 'react';
import type { CameraView } from './stageScene';

export function CameraSwitch({ thai, view, onChange }: {
  thai: boolean; view: CameraView; onChange: (view: CameraView) => void;
}) {
  const button = useRef<HTMLButtonElement>(null);
  const overhead = view === 'birdseye';
  const action = overhead ? (thai ? 'กลับมุมเรื่องราว' : 'Return to Story') : (thai ? 'ดูเส้นทางจากมุมสูง' : "See the path from a bird's-eye view");
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.isComposing || event.altKey || event.ctrlKey || event.metaKey ||
        (event.code !== 'KeyV' && event.key.toLowerCase() !== 'v')) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable ||
        target.closest('input, textarea, select, [role="textbox"], [contenteditable]:not([contenteditable="false"])'))) return;
      if (document.querySelector('.intro-cutscene, dialog[open], [aria-modal="true"], .ck-mission details[open]')) return;
      event.preventDefault();
      button.current?.click();
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);

  return <button ref={button} type="button" className="ck-camera" data-camera-view={view}
    aria-label={thai ? 'สลับมุมมอง: มุมเรื่องราว / มุมสูง' : "Switch view: Story / Bird's-eye"}
    aria-pressed={overhead} aria-keyshortcuts="V" title={action + ' (V)'}
    onClick={() => onChange(overhead ? 'story' : 'birdseye')}>
    <svg aria-hidden="true" width="26" height="26" viewBox="0 0 26 26" fill="currentColor">
      {overhead ? <>
        <rect x="3" y="3" width="8.5" height="8.5" rx="2"/>
        <rect x="14.5" y="3" width="8.5" height="8.5" rx="2" fill="#ffcb65"/>
        <rect x="3" y="14.5" width="8.5" height="8.5" rx="2"/>
        <rect x="14.5" y="14.5" width="8.5" height="8.5" rx="2"/>
      </> : <>
        <polygon points="2,21 10,7 15,15 18,11 24,21"/>
        <polygon points="7,17 10,12 13,17 10,16" fill="#253354"/>
        <circle cx="19" cy="6" r="3.5" fill="#ffcb65"/>
      </>}
    </svg>
  </button>;
}
