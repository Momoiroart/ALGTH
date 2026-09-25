import { useEffect, useId, useRef, useState } from 'react';
import { ArrowLeft, Cable, Check, Circle, Code2, Copy, Download, Heart, Lightbulb, Play, RotateCcw, Square, Terminal, Triangle, Upload, X } from 'lucide-react';
import PythonEditor from './PythonEditor';
import RobotUploadGuide from './RobotUploadGuide';
import RobotPlayground, { PLAYGROUND_DEMO } from './RobotPlayground';
import { runPython } from './runtime/python-client';

const DRAFT_KEY = 'momoiro.code.v1';
const INPUTS = { distanceMm: 3001, buttonA: false, buttonB: false, lineSensors: [0, 0, 0, 0, 0, 0, 0], cameraColor: null };
const FREE_CODE = '# Try a greeting, then change it.\ndisplay("heart")\nplay_sound("happy")\nprint_data("Hello, explorer!")\n';
function readDrafts() { try { const data = JSON.parse(localStorage.getItem(DRAFT_KEY)); return data && typeof data === 'object' && !Array.isArray(data) ? data : {}; } catch { return {}; } }
function chooseStarter(lesson) { return lesson?.steps.find(step => step.walkthrough?.language === 'python')?.code || FREE_CODE; }
function RobotPreview({ simulation }) {
  const screen = simulation?.screen;
  const pattern = screen?.pattern;
  const Pattern = { heart: Heart, tick: Check, cross: X, circle: Circle, square: Square, triangle: Triangle }[pattern];
  return <section className="robot-preview" aria-label="Practice robot result">
    <div className="preview-caption"><span className="practice-dot" />Practice robot<span>Final result</span></div>
    <div className="robot-display" style={{ color: screen?.fontColor || 'white', backgroundColor: screen?.bgColor || '#171b2b' }} role="img" aria-label={screen ? `Simulated screen: ${screen.text || pattern || 'blank'}` : 'Practice screen: ready to run'}>
      {Pattern ? <Pattern size={52} strokeWidth={2.5} aria-hidden="true" /> : <span>{screen?.text || pattern || (simulation ? 'Screen cleared' : 'Ready for your code')}</span>}
    </div>
    <div className="robot-light-row">{['FL','FR','RL','RR'].map(key => { const light = simulation?.lights?.[key]; const fill = light?.on ? `rgb(${light.rgb.join(',')})` : 'var(--line)'; return <div key={key}><span style={{ background: fill }} aria-hidden="true" /><small>{key}: {light?.on ? 'on' : 'off'}</small></div>; })}</div>
    <div className="robot-readouts"><div><b>Position</b><span>{simulation ? `${simulation.pose.x.toFixed(1)}, ${simulation.pose.y.toFixed(1)} cm` : '0, 0 cm'}</span></div><div><b>Direction</b><span>{simulation?.pose.heading ?? 0}&deg;</span></div><div><b>Camera</b><span>{simulation?.cameraOn ? 'On' : 'Off'}</span></div><div><b>Motors</b><span>{simulation?.motors.mode === 'continuous' ? 'Continuous request' : 'Stopped'}</span></div></div>
    <p>Idealized results from your Python code. Real movement, sound timing, and camera recognition need a robot.</p>
  </section>;
}

export default function CodeStudio({ lesson, lessons = [], preview, onSelect, onBack, embedded = false, activity, onOpenFull, focusRequest = 0, workspaceView = 'code' }) {
  const draftId = lesson?.id || 'free-code';
  const destinationId = useId();
  const [destination, setDestination] = useState('web');
  const isWeb = destination === 'web';
  const uploadGuide = useRef(null);
  const starter = chooseStarter(lesson);
  const challengeStarter = activity?.language === 'python' ? activity.challenge?.starter : null;
  const [code, setCode] = useState(() => { const saved = preview ? null : readDrafts()[draftId]?.code; return typeof saved === 'string' && saved.length <= 50000 ? saved : starter; });
  const [inputs, setInputs] = useState(INPUTS);
  const [phase, setPhase] = useState('idle');
  const [result, setResult] = useState(null);
  const [storageError, setStorageError] = useState('');
  const [fileError, setFileError] = useState('');
  const [fileNotice, setFileNotice] = useState('');
  const [replacement, setReplacement] = useState(null);
  const editor = useRef(null);
  const fileInput = useRef(null);
  const dialog = useRef(null);
  const pending = useRef(null);
  const runId = useRef(0);
  const busy = phase === 'loading' || phase === 'running';

  useEffect(() => { if (preview) return; try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...readDrafts(), [draftId]: { code, updatedAt: new Date().toISOString() } })); setStorageError(''); } catch { setStorageError('Your draft could not be saved. Download your Python file to keep it.'); } }, [code, draftId, preview]);
  useEffect(() => () => { runId.current++; pending.current?.stop(); pending.current = null; }, []);
  useEffect(() => { if (replacement) dialog.current?.showModal(); else dialog.current?.close(); }, [replacement]);
  useEffect(() => { if (!focusRequest) return; const frame = requestAnimationFrame(() => { editor.current?.focusLine(1); if (embedded && window.innerWidth < 1200) document.getElementById('lesson-code-workspace')?.scrollIntoView({ block: 'start' }); }); return () => cancelAnimationFrame(frame); }, [focusRequest, embedded]);
  const invalidate = () => { runId.current++; pending.current?.stop(); pending.current = null; setResult(null); setPhase('idle'); setFileNotice(''); };
  const edit = value => { if (value.length > 50000) return; invalidate(); setCode(value); };
  const changeInput = patch => { invalidate(); setInputs(old => ({ ...old, ...patch })); };
  const chooseDestination = next => {
    if (next === destination) return;
    if (pending.current) invalidate();
    setFileNotice(''); setFileError('');
    setDestination(next);
  };
  const focusUploadGuide = () => uploadGuide.current?.focus();
  const prepareForRobot = () => { chooseDestination('robot'); requestAnimationFrame(focusUploadGuide); };
  const run = async () => {
    if (!isWeb) { focusUploadGuide(); return; }
    if (pending.current || !code.trim()) return;
    const id = ++runId.current;
    setPhase('loading'); setResult(null); setFileError('');
    const job = runPython(code, inputs, () => { if (id === runId.current) setPhase('running'); });
    pending.current = job;
    const outcome = await job.promise;
    if (id !== runId.current) return;
    pending.current = null;
    setResult(outcome); setPhase(outcome.status);
  };
  const stop = () => pending.current?.stop();
  const replace = (value, title) => { if (value === code) return; setReplacement({ value, title }); };
  const download = (forRobot = false) => {
    const url = URL.createObjectURL(new Blob([code], { type: 'text/x-python;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = `${draftId}.py`; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    if (forRobot) { setFileError(''); setFileNotice('Python file prepared for download. Open it on the computer with Walnut. Nothing has been uploaded to a robot.'); }
  };
  const copyPython = async (forRobot = false) => {
    try { await navigator.clipboard.writeText(code); setFileError(''); setFileNotice(forRobot ? 'Python copied for Walnut. Paste it into the matching robot workspace with your teacher. Nothing has been uploaded to a robot.' : 'Python copied. Paste it into the matching robot workspace in Walnut Robotics with your teacher.'); }
    catch { setFileNotice(''); setFileError('Copy is unavailable. Download your Python file or select and copy the code manually.'); }
  };
  const importFile = async event => {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.py') || file.size > 100000) { setFileError('Choose a .py file smaller than 100 KB.'); return; }
    try { const text = await file.text(); if (text.length > 50000) { setFileError('This file is too long. Use up to 50,000 characters.'); return; } setFileError(''); replace(text, `Use ${file.name}?`); }
    catch { setFileError('That file could not be read. Try another Python file.'); }
  };
  const statusText = { idle: 'Ready when you are', loading: 'Starting Python...', running: 'Running your simulation...', success: 'Run finished', error: 'Something to fix', timeout: 'Run timed out', stopped: 'Run stopped' }[phase];
  const draftTools = <><details className="studio-tools"><summary>Code tools</summary><div className="studio-file-actions"><button onClick={() => replace(starter, 'Restore the lesson example?')}><RotateCcw size={16} aria-hidden="true" />Reset draft</button><button onClick={() => fileInput.current?.click()}><Upload size={16} aria-hidden="true" />Import Python</button><button onClick={() => copyPython()}><Copy size={16} aria-hidden="true" />Copy Python</button><button onClick={() => download()}><Download size={16} aria-hidden="true" />Download Python</button><input ref={fileInput} type="file" accept=".py,text/x-python" hidden aria-label="Import Python file" onChange={importFile} /></div></details>
      <details className="studio-editing-help"><summary>Editing help</summary><p id="studio-editor-help">{isWeb ? 'Tap Run code to try your program in the web simulator. Ctrl / Cmd + Enter also runs it.' : 'Edit the same draft here, then use the guide below to take it to Walnut. Ctrl / Cmd + Enter opens the guide.'} The helper buttons add symbols, undo edits, or change indentation. Tab moves to the next control; Escape closes suggestions. Up to 50,000 characters.</p></details></>;
  return <div className={`studio${embedded ? ' studio-embedded' : ''}`}>
    {embedded ? <header className="embedded-studio-heading"><div><h2>Try your code</h2></div><button className="text-button" onClick={onOpenFull}>Open full studio<Code2 size={16} aria-hidden="true" /></button></header> : <>
    <button className="back-link" onClick={onBack}><ArrowLeft size={16} aria-hidden="true" />{lesson ? 'Back to learning' : preview ? 'Back to teaching studio' : 'Back to classroom'}</button>
    <div className="page-heading"><div><span className="eyebrow">Make. Run. Discover.{preview ? ' / Teacher preview' : ''}</span><h1>Code studio</h1><p>A place to try your ideas and see what changes.</p></div><span className="studio-mode"><Code2 size={18} aria-hidden="true" />{isWeb ? 'Python + Ultra practice' : 'Python + Walnut handoff'}</span></div>
    <div className="studio-project"><div><label htmlFor="studio-lesson">Your coding project</label><select id="studio-lesson" value={draftId} onChange={e => onSelect(e.target.value)}><option value="free-code">My own experiment</option>{lessons.filter(item => item.steps.some(step => step.walkthrough?.language === 'python')).map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></div><p>{lesson?.mission?.goal || 'Write a small program. Predict what it will do, then run it.'}<small>{preview ? 'Preview drafts stay in this visit only.' : 'Each project keeps its own draft on this device.'}</small></p></div>
    </>}
    {embedded && <div className="embedded-starter-actions"><button onClick={() => replace(starter, 'Use the worked example?')}>Use worked example</button>{challengeStarter && <button onClick={() => replace(challengeStarter, 'Use the challenge starter?')}>Use challenge starter</button>}<small>{preview ? 'Teacher preview: your experiments stay in this visit.' : 'Your lesson draft saves here and in Code studio.'}</small></div>}
    {storageError && <p className="notice" role="alert">{storageError}</p>}
    {fileNotice && <p className="studio-file-notice" role="status">{fileNotice}</p>}
    {fileError && <p className="notice" role="alert">{fileError}</p>}
    <div className={`studio-grid${isWeb ? '' : ' studio-grid-robot'}`}><section className="studio-editor-panel" aria-label="Python workspace">
      <fieldset className="studio-destination"><legend>Where will your code run?</legend><div className="studio-destination-options">
        {[['web', 'Web simulator', 'Try it on screen.'], ['robot', 'Real robot', 'Upload through Walnut.']].map(([value, title, hint]) => <label key={value} className={destination === value ? 'selected' : ''}>
          <input type="radio" name={`destination-${destinationId}`} value={value} checked={destination === value} onChange={() => chooseDestination(value)} aria-labelledby={`${destinationId}-${value}-title`} aria-describedby={`${destinationId}-${value}-hint`} />
          <b id={`${destinationId}-${value}-title`}>{title}</b><span id={`${destinationId}-${value}-hint`}>{hint}</span>
        </label>)}
      </div></fieldset>
      <div className="studio-editor-bar"><span><Code2 size={18} aria-hidden="true" />{draftId}.py</span><div>{!isWeb ? <button className="studio-prepare" onClick={focusUploadGuide}><Upload size={17} aria-hidden="true" />Prepare for robot</button> : busy ? <button className="studio-stop" onClick={stop}><Square size={16} aria-hidden="true" />Stop</button> : <button className="studio-run" disabled={!code.trim()} onClick={run}><Play size={17} aria-hidden="true" />Run code</button>}</div></div>
      <PythonEditor ref={editor} value={code} onChange={edit} onRun={run} />
      {!isWeb && <RobotUploadGuide ref={uploadGuide} hasCode={!!code.trim()} onCopy={() => copyPython(true)} onDownload={() => download(true)} />}
    </section>{isWeb && <aside className="studio-lab" aria-label="Practice robot and inputs"><RobotPlayground resetKey={code} workspaceVisible={!embedded || workspaceView === 'code'} simulation={result?.simulation} inputs={inputs} busy={busy} runStatus={result?.status} onLoadDemo={() => replace(PLAYGROUND_DEMO, 'Load a moving demo?')} />      <section className="studio-console" aria-label="Run output"><div className="console-heading"><h2><Terminal size={18} aria-hidden="true" />Output</h2><span role="status">{statusText}</span></div>
        {result?.error && <div className="studio-error" role="alert"><p>{result.error}</p>{result.line && <button onClick={() => editor.current?.focusLine(result.line)}>Go to line {result.line}</button>}</div>}
        <pre tabIndex={0} role="region" aria-label="Python output">{result?.output?.length ? result.output.join('\n') : busy ? 'Your output will appear here when this run finishes.' : result?.status === 'success' ? 'No console text. Use print(...) to write here; print_data(...) writes on the practice robot screen.' : 'Run your code to see print output here.'}</pre>
        {result?.outputTruncated && <p className="output-note">Output shortened after 100 lines or 16,000 characters.</p>}
        <details className="studio-events"><summary>Robot action log{result?.simulation ? ` (${result.simulation.events.length})` : ''}</summary>{result?.simulation?.events.length ? <ol>{result.simulation.events.map((event, index) => <li key={index}><b>{event.type}</b> {event.message}</li>)}</ol> : <p>Simulated robot actions appear here after a run.</p>}{!!result?.simulation?.eventsDropped && <p>{result.simulation.eventsDropped} additional events were omitted.</p>}</details>
      </section>      {draftTools}
<details className="studio-final-result"><summary>Final result</summary><RobotPreview simulation={result?.simulation} /></details><details className="studio-inputs"><summary>Change the practice world</summary><p>These are pretend sensor readings. Change them, then run again.</p><label htmlFor="sim-distance">Obstacle distance (mm)</label><select id="sim-distance" value={inputs.distanceMm} onChange={e => changeInput({ distanceMm: Number(e.target.value) })}>{[50,100,150,199,200,250,300,500,1000,3000].map(value => <option key={value} value={value}>{value} mm</option>)}<option value={3001}>Out of range (3001)</option></select><fieldset><legend>Buttons held down</legend>{['A','B'].map(key => <label key={key}><input type="checkbox" checked={inputs[`button${key}`]} onChange={e => changeInput({ [`button${key}`]: e.target.checked })} />Button {key}</label>)}</fieldset><label htmlFor="sim-camera">Camera color</label><select id="sim-camera" value={inputs.cameraColor || 'none'} onChange={e => changeInput({ cameraColor: e.target.value === 'none' ? null : e.target.value })}><option value="none">No color (None)</option>{['red','green','blue','yellow','black','white'].map(color => <option key={color}>{color}</option>)}</select><fieldset className="sim-line-sensors"><legend>Black line under each sensor</legend>{inputs.lineSensors.map((value, index) => <label key={index}><input type="checkbox" checked={!!value} onChange={e => changeInput({ lineSensors: inputs.lineSensors.map((previous, i) => i === index ? Number(e.target.checked) : previous) })} />{index}</label>)}</fieldset><small>Sensor numbering starts at 0. Readings stay the same during a run.</small></details>
      <details className="studio-reference"><summary><Lightbulb size={18} aria-hidden="true" />A few commands to try</summary><dl><dt>print("Hello")</dt><dd>Write to the output console.</dd><dt>print_data("Hello")</dt><dd>Write on the practice robot screen.</dd><dt>display("heart")</dt><dd>Choose a screen picture.</dd><dt>get_US_distance()</dt><dd>Read the selected obstacle distance.</dd><dt>is_pressed("A")</dt><dd>Read the selected Button A state.</dd></dl><p>Lesson examples use supported simulated commands. External hardware modules and package installation are not provided.</p></details>
      <details className="studio-connection"><summary><Cable size={18} aria-hidden="true" />Use a real robot</summary><p>Choose Real robot to prepare this draft for Walnut Robotics. Connecting and uploading happens in Walnut on a PC or Mac; this website cannot upload directly yet.</p><button onClick={prepareForRobot}>Prepare for robot</button></details>
    </aside>}{!isWeb && <aside className="studio-lab" aria-label="Draft tools">      {draftTools}
</aside>}</div>
    <p className="studio-footnote">{isWeb ? 'Python runs locally in a separate browser worker. The practice robot is a teaching model; it does not validate real hardware behavior.' : 'This website is not connected to Walnut or your robot. A simulation result cannot confirm how your real robot will behave.'} Running code or preparing a robot upload does not award lesson stars.</p>
    <dialog ref={dialog} className="help-dialog" aria-labelledby="replace-code-title" onCancel={() => setReplacement(null)} onClose={() => setReplacement(null)}><h2 id="replace-code-title">{replacement?.title}</h2><p>This replaces the current editor text. Download your draft first if you want to keep a separate copy.</p><div className="dialog-actions"><button onClick={() => setReplacement(null)}>Keep my draft</button><button className="primary" onClick={() => { edit(replacement.value); setReplacement(null); }}>Replace draft</button></div></dialog>
  </div>;
}
