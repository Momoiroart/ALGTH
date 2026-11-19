import type { Locale } from '../types.ts';
import type { PyMedia } from '../pysteps/types.ts';
import { pyCopy } from '../pysteps/copy.ts';
import './question-media.css';

/** Source evidence only. Never starts a runner or supplies an answer to grading. */
export function QuestionMedia({ media, locale }: { media: PyMedia; locale: Locale }) {
  const t = pyCopy[locale];
  return <figure className="py-question-media">
    <figcaption>{t.staticReference}</figcaption>
    <img src={media.src} width={media.width} height={media.height} alt={media.alt[locale]} decoding="async"/>
    <details><summary>{t.mediaDetails}</summary><p>{media.description[locale]}</p></details>
  </figure>;
}
