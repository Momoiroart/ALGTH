import { useEffect, useRef, useState } from 'react';
import { ZoomViewer } from '@algorithmics/ui';
import { Minus, Plus, X, ZoomIn } from 'lucide-react';
import type { PyMedia } from '../pysteps/types.ts';
import type { Locale } from '../types.ts';

type Figure = { media: PyMedia; locale: Locale; onDismiss: () => void; option?: string };

// Some scanned listings occupy only the left of a very wide sheet. Allow the mobile
// preview to magnify ONLY if the remaining 70% is blank, row by row. Never resize
// the source or pass pixels to practice, storage or a network service.
export function blankTail(data: Uint8ClampedArray, width: number) {
  const stride = width * 4;
  for (let row = 0; row < data.length; row += stride) {
    const end = row + stride - 4;
    for (let i = row + Math.floor(width * 0.3) * 4; i <= end; i += 4) {
      if (data[i+3] !== 255) return false;
      for (let k = 0; k < 3; k++) {
        if (data[i+k] < 210 || Math.abs(data[i+k] - data[end+k]) > 2) return false;
      }
    }
  }
  return true;
}

function wideListing(image: HTMLImageElement) {
  const { naturalWidth: w, naturalHeight: h } = image;
  if (!image.src.startsWith('blob:') || !h || w < h * 4 || w * h > 1_000_000) return false;
  const canvas = document.createElement('canvas');
  try {
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    ctx.drawImage(image, 0, 0);
    return blankTail(ctx.getImageData(0, 0, w, h).data, w);
  } catch {
    return false;
  } finally { canvas.width = canvas.height = 0; }
}

function Enlarged({ media, locale, onDismiss }: Figure) {
  const [scale, setScale] = useState(1);
  const end = useRef(onDismiss);
  useEffect(() => () => end.current(), []);
  const en = locale === 'en';
  return <div className="hk-enlarged">
    <div>
      <button type="button" onClick={() => setScale(s => s - 0.5)} disabled={scale <= 0.5}
        aria-label={en ? 'Zoom out' : 'ย่อภาพ'}><Minus aria-hidden="true"/></button>
      <output>{Math.round(scale * 100)}%</output>
      <button type="button" onClick={() => setScale(s => s + 0.5)} disabled={scale >= 4}
        aria-label={en ? 'Zoom in' : 'ขยายภาพ'}><Plus aria-hidden="true"/></button>
    </div>
    <div className="hk-pan" role="region" tabIndex={0} aria-label={media.alt[locale]}>
      <img src={media.src} alt={media.alt[locale]} style={{ width: media.width * scale }}/>
    </div>
    <p>{media.description[locale]}</p>
  </div>;
}

export function ExamFigure(props: Figure) {
  const { media, locale, option } = props;
  const [wide, setWide] = useState(false);
  const en = locale === 'en';
  const label = option ? (en ? `Enlarge ${option}` : `ขยาย ${option}`) : (en ? 'Enlarge figure' : 'ขยายภาพโจทย์');
  return <div className={option ? 'hk-zoom-choice' : 'hk-figure'} data-listing={wide || undefined}>
    <ZoomViewer zoomLabel={label} closeLabel={en ? 'Close' : 'ปิด'} title={media.alt[locale]}
      zoomIcon={<ZoomIn size={21} aria-hidden="true"/>} closeIcon={<X aria-hidden="true"/>}
      zoomed={<Enlarged {...props}/>}>
      {option ? <span>{label}</span> : <img src={media.src} width={media.width} height={media.height}
        alt={media.alt[locale]} decoding="async" onLoad={e => setWide(wideListing(e.currentTarget))}/>}
    </ZoomViewer>
    <span className="hk-sr">{media.description[locale]}</span>
  </div>;
}
