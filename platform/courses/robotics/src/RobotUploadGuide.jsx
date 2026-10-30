import { forwardRef } from 'react';
import { Cable, Copy, Download, ExternalLink } from 'lucide-react';
import { uploadCopy } from './copy';

export default forwardRef(function RobotUploadGuide({ hasCode, onCopy, onDownload, locale = 'en' }, ref) {
  const t = uploadCopy[locale];
  return <section ref={ref} tabIndex={-1} className="robot-upload-guide" aria-label={t.label}>
    <div className="robot-upload-heading"><Cable size={24} aria-hidden="true" /><h2>{t.heading}</h2><span className="robot-upload-status">{t.status}</span></div>
    <p>{t.intro}</p>
    <ol className="robot-upload-steps">
      {t.steps.map(([title, body]) => <li key={title}><b>{title}</b><p>{body}</p></li>)}
    </ol>
    <div className="robot-upload-actions"><button type="button" disabled={!hasCode} onClick={onCopy}><Copy size={17} aria-hidden="true" />{t.copy}</button><button type="button" disabled={!hasCode} onClick={onDownload}><Download size={17} aria-hidden="true" />{t.download}</button></div>
    <p className="robot-upload-mobile">{t.mobile}</p>
    <a href="https://www.walnutedutech.com/download-robotics-app" target="_blank" rel="noreferrer">{t.get} <ExternalLink size={15} aria-hidden="true" /><span className="robot-sr">{t.newTab}</span></a>
    <p className="robot-upload-note">{t.note}</p>
  </section>;
});
