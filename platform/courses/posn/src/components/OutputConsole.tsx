// The output console (fastx phase 1): the child types every printed line; spaces count, and a preview shows them
// (· for a space, ↵ for a line end) the way the written-test answer box does. Checked on the server, line by line.
import { useState } from 'react';
import type { PyCopy } from '../pysteps/copy.ts';

export function OutputConsole({ id, value, onChange, t, disabled }: { id: string; value: string; onChange: (value: string) => void; t: PyCopy; disabled: boolean }) {
  const [spaces, setSpaces] = useState(false);
  const rows = Math.max(3, value.split('\n').length + 1);
  return (
    <div className="py-console">
      <label htmlFor={`${id}-console`}>{t.typeLines}</label>
      <textarea id={`${id}-console`} value={value} rows={rows} placeholder={t.answerPlaceholder} spellCheck={false} autoCapitalize="off" autoCorrect="off" translate="no" lang="en" dir="ltr"
        disabled={disabled} onChange={event => onChange(event.target.value)}/>
      <label className="py-console-spaces"><input type="checkbox" checked={spaces} onChange={event => setSpaces(event.target.checked)}/>{t.spaces}</label>
      {spaces && <pre className="py-console-preview" aria-hidden="true">{value.replace(/ /g, '·').replace(/\n/g, '↵\n')}</pre>}
    </div>
  );
}
