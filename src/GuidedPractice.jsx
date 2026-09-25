import { useEffect, useId, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Lightbulb, Plus, RotateCcw, Sparkles, X } from 'lucide-react';

const STORAGE_KEY = 'momoiro.practice.v1';
const isObject = value => value && typeof value === 'object' && !Array.isArray(value);
const sameOrder = (a, b) => a.length === b.length && a.every((id, index) => id === b[index]);
function readStore() {
  try { const value = JSON.parse(localStorage.getItem(STORAGE_KEY)); return isObject(value) ? value : {}; }
  catch { return {}; }
}
function initialDraft(lessonId, stepIndex, practice, preview, definitionKey) {
  const stored = preview ? null : readStore()[lessonId]?.[stepIndex];
  const source = isObject(stored) ? stored : {};
  const validIds = new Set(practice.blocks.map(block => block.id));
  const selected = Array.isArray(source.selected) ? [...new Set(source.selected.filter(id => validIds.has(id)))] : [];
  const count = value => Number.isInteger(value) && value >= 0 ? Math.min(value, 10000) : 0;
  return {
    selected,
    attempts: count(source.attempts),
    hintCount: Math.min(count(source.hintCount), practice.hints.length),
    revealed: source.revealed === true,
    checked: source.checked === true && source.definitionKey === definitionKey && sameOrder(selected, source.selected || []),
    definitionKey,
  };
}

export default function GuidedPractice({ practice, lessonId, stepIndex, preview }) {
  const practiceId = useId();
  const definitionKey = JSON.stringify([practice.blocks, practice.solution]);
  const [draft, setDraft] = useState(() => initialDraft(lessonId, stepIndex, practice, preview, definitionKey));
  const [saveError, setSaveError] = useState('');
  const bankButtons = useRef({});
  const isCode = practice.language !== 'plan';
  const matched = sameOrder(draft.selected, practice.solution);
  const blocksById = Object.fromEntries(practice.blocks.map(block => [block.id, block]));
  const firstMismatch = draft.selected.findIndex((id, index) => id !== practice.solution[index]);

  useEffect(() => {
    if (preview) return;
    try {
      const stored = readStore();
      const previousLesson = isObject(stored[lessonId]) ? stored[lessonId] : {};
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...stored, [lessonId]: { ...previousLesson, [stepIndex]: draft } }));
      setSaveError('');
    } catch { setSaveError('Your practice could not be saved. Keep this tab open to keep your arrangement.'); }
  }, [draft, lessonId, stepIndex, preview]);

  const edit = selected => setDraft(old => ({ ...old, selected, checked: false }));
  const move = (index, direction) => {
    const selected = [...draft.selected];
    [selected[index], selected[index + direction]] = [selected[index + direction], selected[index]];
    edit(selected);
  };
  const remove = id => {
    edit(draft.selected.filter(selected => selected !== id));
    requestAnimationFrame(() => bankButtons.current[id]?.focus());
  };

  return <section className="guided-practice" aria-label="Guided practice">
    <div className="activity-heading"><span><Sparkles size={22} aria-hidden="true" /></span><div><small>Build it. Check it. Improve it.</small><h3>{practice.title}</h3></div></div>
    <p className="practice-goal">{practice.prompt}</p>
    <p className="practice-boundary">Arrange the blocks to match this mission's order. This checks your sequence, not Python execution or a robot.</p>
    <div className="practice-columns">
      <div className="practice-bank"><h4>Choose your blocks</h4><p>Tap a block to add it. You may not need every block.</p><ul aria-label="Available blocks">
        {practice.blocks.map((block, index) => <li key={block.id}><button ref={node => { bankButtons.current[block.id] = node; }} data-block-id={block.id} aria-label={`Add block ${index + 1}`} aria-describedby={`${practiceId}-bank-${index}`} disabled={draft.selected.includes(block.id)} onClick={() => edit([...draft.selected, block.id])}><span className="block-marker">{draft.selected.includes(block.id) ? <Check size={17} aria-hidden="true" /> : <Plus size={17} aria-hidden="true" />}<span>{index + 1}</span></span><code id={`${practiceId}-bank-${index}`} className={isCode ? '' : 'plan-text'}>{block.text}</code></button></li>)}
      </ul></div>
      <div className="practice-sequence"><h4>{isCode ? 'Your program' : 'Your plan'}</h4><p>Use the arrows to change the order.</p>{draft.selected.length === 0 && <div className="practice-empty">Your first block goes here.</div>}<ol aria-label={isCode ? 'Your program' : 'Your plan'}>
        {draft.selected.map((id, index) => <li key={id} data-block-id={id}><span className="sequence-number">{index + 1}</span><code id={`${practiceId}-selected-${id}`} className={isCode ? '' : 'plan-text'}>{blocksById[id].text}</code><div className="block-controls"><button aria-label={`Move block ${index + 1} up`} aria-describedby={`${practiceId}-selected-${id}`} disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp size={17} aria-hidden="true" /></button><button aria-label={`Move block ${index + 1} down`} aria-describedby={`${practiceId}-selected-${id}`} disabled={index === draft.selected.length - 1} onClick={() => move(index, 1)}><ArrowDown size={17} aria-hidden="true" /></button><button aria-label={`Remove block ${index + 1}`} aria-describedby={`${practiceId}-selected-${id}`} onClick={() => remove(id)}><X size={17} aria-hidden="true" /></button></div></li>)}
      </ol></div>
    </div>
    <div className="practice-actions"><button className="primary" disabled={!draft.selected.length} onClick={() => setDraft(old => ({ ...old, checked: true, attempts: old.attempts + 1 }))}><Check size={18} aria-hidden="true" />Check my reasoning</button><button disabled={!draft.selected.length} onClick={() => edit([])}><RotateCcw size={17} aria-hidden="true" />Start over</button></div>
    {draft.checked && <div className={`practice-feedback ${matched ? 'matched' : 'retry'}`} role="status"><h4>{matched ? draft.revealed ? 'Matched with the worked solution' : 'Sequence matched' : 'Keep experimenting'}</h4><p>{matched ? practice.success : firstMismatch === -1 ? `Your start matches the goal. Add ${practice.solution.length - draft.selected.length} more ${practice.solution.length - draft.selected.length === 1 ? 'block' : 'blocks'} to finish it.` : `Revisit position ${firstMismatch + 1}. ${practice.retry}`}</p>{matched && <p>{practice.explanation}</p>}<small>{matched ? 'This result checks this exercise only. The quiz and your own creation are separate.' : 'Nothing is lost. Change a block, then check again.'}</small></div>}
    <div className="practice-support"><div className="practice-help-actions"><button disabled={draft.hintCount >= practice.hints.length} onClick={() => setDraft(old => ({ ...old, hintCount: old.hintCount + 1 }))}><Lightbulb size={18} aria-hidden="true" />Show a hint<span>{draft.hintCount}/{practice.hints.length}</span></button><button onClick={() => setDraft(old => ({ ...old, selected: [...practice.solution], revealed: true, checked: false }))}>Show worked solution</button></div>{draft.hintCount > 0 && <ol className="practice-hints">{practice.hints.slice(0, draft.hintCount).map((hint, index) => <li key={index}>{hint}</li>)}</ol>}{draft.revealed && <p className="solution-note">You have viewed the worked solution. Explain why it works, then try the new creation challenge.</p>}<small>{draft.attempts} {draft.attempts === 1 ? 'check' : 'checks'} made. {draft.hintCount} hints opened. {preview ? 'Teacher preview: practice is not saved.' : 'Your arrangement saves on this device.'} Starting over keeps your help history.</small></div>
    {saveError && <p className="notice" role="alert">{saveError}</p>}
  </section>;
}
