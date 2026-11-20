import type { Locale } from '../types.ts';
import type { PyMedia } from '../pysteps/types.ts';
import { pyCopy } from '../pysteps/copy.ts';
import { ZoomViewer } from '@algorithmics/ui';
import { Maximize2, X } from 'lucide-react';
import './question-media.css';

/** Source evidence only. Never starts a runner or supplies an answer to grading.
 * C2 T5 (Owner 20 Nov): tapping the picture opens a full-screen zoom viewer; Esc or Close returns focus. */
export function QuestionMedia({ media, locale }: { media: PyMedia; locale: Locale }) {
  const t = pyCopy[locale];
  return <figure className="py-question-media">
    <figcaption>{t.staticReference}</figcaption>
    <ZoomViewer zoomLabel={t.flow.zoom} closeLabel={t.flow.zoomClose} title={t.staticReference}
      zoomIcon={<Maximize2 size={16} strokeWidth={2.25} aria-hidden="true"/>}
      closeIcon={<X size={20} strokeWidth={2.25} aria-hidden="true"/>}>
      <img src={media.src} width={media.width} height={media.height} alt={media.alt[locale]} decoding="async"/>
    </ZoomViewer>
    <details><summary>{t.mediaDetails}</summary><p>{media.description[locale]}</p></details>
  </figure>;
}
