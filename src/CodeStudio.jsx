import { useEffect, useId, useRef, useState } from 'react';
import { ArrowLeft, Cable, Check, Circle, Code2, Copy, Download, Heart, Lightbulb, Play, RotateCcw, Square, Terminal, Triangle, Upload, X } from 'lucide-react';
import PythonEditor from './PythonEditor';
import VisualMission from './VisualMission';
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

export default function CodeStudio({ lesson, lessons = [], preview, onSelect, onBack, embedded = false, activity, onOpenFull, focusRequest = 0, workspaceView = 'code', panel, onPanelChange, hasLessonPanel = false, lessonStep = 0, onLessonAdvance, onOpenGuide }) {
  const draftId = lesson?.id || 'free-code';
  const [focusPane, setFocusPane] = useState('code');
  const [hintRequest, setHintRequest] = useState(0);
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 700px)').matches);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 700px)');
    const change = () => setNarrow(query.matches);
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, []);

  const destinationId = useId();
  const [destination, setDestination] = useState('web');
  const isWeb = destination === 'web';
  const uploadGuide = useRef(null);
  const drawerId = useId();
  const [localPanel, setLocalPanel] = useState(null);
  const sidePanel = panel === undefined ? localPanel : panel;
  const setSidePanel = onPanelChange || setLocalPanel;
  const panelOpener = useRef(null);
  const closePanel = () => { setSidePanel(null); requestAnimationFrame(() => panelOpener.current?.focus()); };
  const togglePanel = (name, opener) => {
    panelOpener.current = opener;
    const opening = sidePanel !== name;
    setSidePanel(opening ? name : null);
    if (opening) requestAnimationFrame(() => {
      const target = document.getElementById(name === 'lesson' ? 'lesson-instructions' : drawerId);
      target?.querySelector('header button, .studio-drawer-heading button')?.focus();
    });
  };
  useEffect(() => {
    if (!sidePanel || sidePanel === 'lesson') return;
    const escape = event => {
      if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('dialog[open]')) return;
      event.preventDefault();
      setSidePanel(null);
      requestAnimationFrame(() => panelOpener.current?.focus());
    };
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [sidePanel, setSidePanel]);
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
  const handledFocusRequest = useRef(0);
  useEffect(() => { if (focusRequest) setFocusPane('code'); }, [focusRequest]);
  useEffect(() => {
    if (!focusRequest || focusPane !== 'code' || handledFocusRequest.current === focusRequest) return;
    const frame = requestAnimationFrame(() => {
      editor.current?.focusLine(1);
      handledFocusRequest.current = focusRequest;
      if (embedded && window.innerWidth < 1200) document.getElementById('lesson-code-workspace')?.scrollIntoView({ block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, [focusRequest, focusPane, embedded]);
  const invalidate = () => { runId.current++; pending.current?.stop(); pending.current = null; setResult(null); setPhase('idle'); setFileNotice(''); };
  const edit = value => { if (value.length > 50000) return; invalidate(); setCode(value); };
  const changeInput = patch => { invalidate(); setInputs(old => ({ ...old, ...patch })); };
  const chooseDestination = next => {
    if (next === destination) return;
    if (pending.current) invalidate();
    setFileNotice(''); setFileError('');
    setDestination(next);
  };
  const focusUploadGuide = () => { if (narrow) setFocusPane('robot'); requestAnimationFrame(() => uploadGuide.current?.focus()); };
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
    if (narrow && outcome.status === 'success' && outcome.simulation?.events?.length) setFocusPane('robot');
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
  const runControl = !isWeb ? <button className="studio-prepare" onClick={focusUploadGuide}><Upload size={17} aria-hidden="true" />Prepare for robot</button> : busy ? <button className="studio-stop" onClick={stop}><Square size={16} aria-hidden="true" />Stop</button> : <button className="studio-run" disabled={!code.trim()} onClick={run}><Play size={17} aria-hidden="true" />Run code</button>;
  const destinationControl = <fieldset className="studio-destination"><legend>Where will your code run?</legend><div className="studio-destination-options">
        {[['web', 'Web simulator', 'Try it on screen.'], ['robot', 'Real robot', 'Upload through Walnut.']].map(([value, title, hint]) => <label key={value} className={destination === value ? 'selected' : ''}>
          <input type="radio" name={`destination-${destinationId}`} value={value} checked={destination === value} onChange={() => chooseDestination(value)} aria-labelledby={`${destinationId}-${value}-title`} aria-describedby={`${destinationId}-${value}-hint`} />
          <b id={`${destinationId}-${value}-title`}>{title}</b><span id={`${destinationId}-${value}-hint`}>{hint}</span>
        </label>)}
      </div></fieldset>;
  const draftTools = <section className="studio-tools"><h3>Code tools</h3><div className="studio-file-actions"><button onClick={() => replace(starter, 'Restore the lesson example?')}><RotateCcw size={16} aria-hidden="true" />Reset draft</button><button onClick={() => fileInput.current?.click()}><Upload size={16} aria-hidden="true" />Import Python</button><button onClick={() => copyPython()}><Copy size={16} aria-hidden="true" />Copy Python</button><button onClick={() => download()}><Download size={16} aria-hidden="true" />Download Python</button><input ref={fileInput} type="file" accept=".py,text/x-python" hidden aria-label="Import Python file" onChange={importFile} /></div></section>;
  return <div className={`studio child-workbench${embedded ? ' studio-embedded minimal-workbench' : ''}${lesson ? ' has-visual-mission' : ''}`} data-focus-pane={focusPane}>
    {embedded ? <header className="embedded-studio-heading"><div><h2>Try your code</h2></div><button className="text-button" onClick={onOpenFull}>Open full studio<Code2 size={16} aria-hidden="true" /></button></header> : <>
    <button className="back-link" onClick={onBack}><ArrowLeft size={16} aria-hidden="true" />{lesson ? 'Back to learning' : preview ? 'Back to teaching studio' : 'Back to classroom'}</button>
    <div className="page-heading"><div><span className="eyebrow">Make. Run. Discover.{preview ? ' / Teacher preview' : ''}</span><h1>Code studio</h1><p>A place to try your ideas and see what changes.</p></div><span className="studio-mode"><Code2 size={18} aria-hidden="true" />{isWeb ? 'Python + Ultra practice' : 'Python + Walnut handoff'}</span></div>
    <div className="studio-project"><div><label htmlFor="studio-lesson">Your coding project</label><select id="studio-lesson" value={draftId} onChange={e => onSelect(e.target.value)}><option value="free-code">My own experiment</option>{lessons.filter(item => item.steps.some(step => step.walkthrough?.language === 'python')).map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></div><p>{lesson?.mission?.goal || 'Write a small program. Predict what it will do, then run it.'}<small>{preview ? 'Preview drafts stay in this visit only.' : 'Each project keeps its own draft on this device.'}</small></p></div>
    </>}
    {storageError && <p className="notice" role="alert">{storageError}</p>}
    {fileNotice && <p className="studio-file-notice" role="status">{fileNotice}</p>}
    {fileError && <p className="notice" role="alert">{fileError}</p>}
    {embedded && <div className="mission-strip"><div><small>{lessonStep + 1} / {lesson.steps.length + 1} / {activity?.phase || 'Quiz'}</small><strong>{lessonStep >= lesson.steps.length ? 'Ready for a quick check?' : activity?.challenge?.title || activity?.practice?.title || lesson?.mission?.goal || lesson?.title}</strong></div><button id="lesson-help-trigger" aria-expanded={sidePanel === 'help'} aria-controls={drawerId} onClick={event => togglePanel('help', event.currentTarget)}><Lightbulb size={18} aria-hidden="true" />Help &amp; tools</button></div>}
    <nav className="workbench-focus-tabs" aria-label="Workspace view">{['Code', 'Robot', ...(lesson ? [embedded ? 'Hints' : 'Mission'] : [])].map(name => <button key={name} aria-pressed={focusPane === (name === 'Hints' ? 'mission' : name.toLowerCase())} onClick={() => setFocusPane(name === 'Hints' ? 'mission' : name.toLowerCase())}>{name}</button>)}</nav>
    <div className={`studio-grid${isWeb ? '' : ' studio-grid-robot'}`}><section className="studio-editor-panel" aria-label="Python workspace">
      {!embedded && destinationControl}
      <div className="studio-editor-bar"><span><Code2 size={18} aria-hidden="true" />{draftId}.py</span><div>{embedded && <button className="editor-tools-toggle" aria-label="Code tools" aria-expanded={sidePanel === 'help'} aria-controls={drawerId} onClick={event => togglePanel('help', event.currentTarget)}>Tools</button>}{!embedded && runControl}</div></div>
      <PythonEditor footerAction={embedded ? runControl : undefined} ref={editor} value={code} onChange={edit} onRun={run} />
      <section className="studio-console" aria-label="Run output"><div className="console-heading"><h2><Terminal size={18} aria-hidden="true" />Output</h2><span role="status">{statusText}</span></div>
        {result?.error && <div className="studio-error" role="alert"><p>{result.error}</p>{result.line && <button onClick={() => editor.current?.focusLine(result.line)}>Go to line {result.line}</button>}</div>}
        <pre tabIndex={0} role="region" aria-label="Python output">{result?.output?.length ? result.output.join('\n') : busy ? 'Your output will appear here when this run finishes.' : result?.status === 'success' ? 'Done! Check your robot to see what changed.' : 'Your messages will appear here.'}</pre>
        {isWeb && result?.simulation && <button className="mobile-watch-result" onClick={() => setFocusPane('robot')}>See my robot <Play size={16} aria-hidden="true" /></button>}
        {result?.outputTruncated && <p className="output-note">Output shortened after 100 lines or 16,000 characters.</p>}
      </section>
    </section>
    <aside className="studio-lab" aria-label={isWeb ? 'Practice robot' : 'Robot upload guide'}>
      {isWeb ? <RobotPlayground simple={embedded} autoPlay defaultView={lesson && !['first-moves', 'design-your-mission'].includes(lesson.id) ? 'board' : 'mat'} resetKey={code} workspaceVisible={(!narrow || focusPane === 'robot') && (!embedded || workspaceView === 'code')} simulation={result?.simulation} inputs={inputs} busy={busy} runStatus={result?.status} onLoadDemo={() => replace(PLAYGROUND_DEMO, 'Load a moving demo?')} /> : <RobotUploadGuide ref={uploadGuide} hasCode={!!code.trim()} onCopy={() => copyPython(true)} onDownload={() => download(true)} />}
      {embedded && isWeb && <section className="studio-live-result" aria-label="Final robot result"><header><h2>Final result</h2><span>{!result ? 'Run to see changes' : result.status === 'success' ? 'After your code' : 'Before the program stopped'}</span></header><dl>
        <div><dt>Screen</dt><dd>{result?.simulation ? result.simulation.screen?.text || result.simulation.screen?.pattern || 'Blank' : '-'}</dd></div>
        <div><dt>Position</dt><dd>{result?.simulation ? `${result.simulation.pose.x.toFixed(1)}, ${result.simulation.pose.y.toFixed(1)} cm` : '-'}</dd></div>
        <div><dt>Lights</dt><dd>{result?.simulation ? `${Object.values(result.simulation.lights).filter(light => light.on).length} of 4 on` : '-'}</dd></div>
        <div><dt>Motors</dt><dd>{result?.simulation ? result.simulation.motors.mode === 'continuous' ? 'Motion requested' : 'Stopped' : '-'}</dd></div>
      </dl></section>}
    </aside>
    {lesson && <aside className="studio-mission-pane" aria-label="Your visual mission"><VisualMission hintRequest={hintRequest} lesson={lesson} activity={activity} step={lessonStep} onOpenGuide={onOpenGuide || (() => setSidePanel('hints'))} onAdvance={onLessonAdvance} isQuiz={lessonStep >= lesson.steps.length} onLoadChallenge={challengeStarter ? () => replace(challengeStarter, 'Use the challenge starter?') : undefined} /></aside>}
    {!embedded && <nav className="studio-side-rail" aria-label="Studio panels">
      {hasLessonPanel && <button id="lesson-panel-trigger" aria-expanded={sidePanel === 'lesson'} aria-controls="lesson-instructions" onClick={event => togglePanel('lesson', event.currentTarget)}>Lesson</button>}
      {['Hints', 'Tools', 'Inputs', 'Results'].map(name => <button key={name} aria-expanded={name === 'Hints' && lesson ? undefined : sidePanel === name.toLowerCase()} aria-controls={name === 'Hints' && lesson ? undefined : drawerId} onClick={event => { if (name === 'Hints' && lesson) { setSidePanel(null); setFocusPane('mission'); setHintRequest(value => value + 1); requestAnimationFrame(() => document.querySelector('.visual-hint-toggle')?.focus()); } else togglePanel(name.toLowerCase(), event.currentTarget); }}>{name === 'Hints' && <Lightbulb size={18} aria-hidden="true" />}<span>{name}</span></button>)}
    </nav>}
    <aside id={drawerId} className="studio-side-drawer" hidden={!sidePanel || sidePanel === 'lesson'} role="region" aria-labelledby={`${drawerId}-title`} onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closePanel(); } }}>
      <div className="studio-drawer-heading"><h2 id={`${drawerId}-title`}>{sidePanel === 'help' ? 'Help & tools' : sidePanel ? sidePanel[0].toUpperCase() + sidePanel.slice(1) : 'Studio panel'}</h2><button onClick={closePanel} aria-label="Close studio panel"><X size={18} aria-hidden="true" /></button></div>
      {embedded && <div className="all-lesson-help" hidden={sidePanel !== 'help'}>{destinationControl}</div>}
      <div className="studio-drawer-content" hidden={sidePanel !== 'hints'}>
      <section className="studio-reference"><h3><Lightbulb size={18} aria-hidden="true" />A few commands to try</h3><dl><dt>print("Hello")</dt><dd>Write to the output console.</dd><dt>print_data("Hello")</dt><dd>Write on the practice robot screen.</dd><dt>display("heart")</dt><dd>Choose a screen picture.</dd><dt>get_US_distance()</dt><dd>Read the selected obstacle distance.</dd><dt>is_pressed("A")</dt><dd>Read the selected Button A state.</dd></dl><p>Lesson examples use supported simulated commands. External hardware modules and package installation are not provided.</p></section>
        <section className="studio-editing-help"><h3>Editing help</h3><p id="studio-editor-help">{isWeb ? 'Tap Run code to try your program in the web simulator. Ctrl / Cmd + Enter also runs it.' : 'Edit the same draft here, then use the robot guide to take it to Walnut. Ctrl / Cmd + Enter opens the guide.'} The helper buttons add symbols, undo edits, or change indentation. Tab moves to the next control; Escape closes suggestions. Up to 50,000 characters.</p></section>
        <section className="studio-model-notes"><h3>About the practice model</h3><p>Python runs locally in a separate browser worker. Movement and wheel rotation are illustrations, not measured hardware behavior. Sensor readings stay fixed during each run. Running code does not award lesson stars.</p></section>
        <section className="studio-connection"><h3><Cable size={18} aria-hidden="true" />Use a real robot</h3><p>Choose Real robot to prepare this draft for Walnut Robotics. Connecting and uploading happens in Walnut on a PC or Mac; this website cannot upload directly yet.</p><button onClick={() => { closePanel(); prepareForRobot(); }}>Prepare for robot</button></section>
      </div>
      <div className="studio-drawer-content" hidden={sidePanel !== 'help' && sidePanel !== 'tools'}>{draftTools}{embedded && <button onClick={onOpenFull}>Open full studio<Code2 size={16} aria-hidden="true" /></button>}
        {embedded && <div className="embedded-starter-actions"><button onClick={() => replace(starter, 'Use the worked example?')}>Use worked example</button>{challengeStarter && <button onClick={() => replace(challengeStarter, 'Use the challenge starter?')}>Use challenge starter</button>}<small>{preview ? 'Teacher preview: your experiments stay in this visit.' : 'Your lesson draft saves here and in Code studio.'}</small></div>}
      </div>
      <div className="studio-drawer-content" hidden={sidePanel !== 'help' && sidePanel !== 'inputs'}><section className="studio-inputs"><h3>Change the practice world</h3><p>These are pretend sensor readings. Change them, then run again.</p><label htmlFor="sim-distance">Obstacle distance (mm)</label><select id="sim-distance" value={inputs.distanceMm} onChange={e => changeInput({ distanceMm: Number(e.target.value) })}>{[50,100,150,199,200,250,300,500,1000,3000].map(value => <option key={value} value={value}>{value} mm</option>)}<option value={3001}>Out of range (3001)</option></select><fieldset><legend>Buttons held down</legend>{['A','B'].map(key => <label key={key}><input type="checkbox" checked={inputs[`button${key}`]} onChange={e => changeInput({ [`button${key}`]: e.target.checked })} />Button {key}</label>)}</fieldset><label htmlFor="sim-camera">Camera color</label><select id="sim-camera" value={inputs.cameraColor || 'none'} onChange={e => changeInput({ cameraColor: e.target.value === 'none' ? null : e.target.value })}><option value="none">No color (None)</option>{['red','green','blue','yellow','black','white'].map(color => <option key={color}>{color}</option>)}</select><fieldset className="sim-line-sensors"><legend>Black line under each sensor</legend>{inputs.lineSensors.map((value, index) => <label key={index}><input type="checkbox" checked={!!value} onChange={e => changeInput({ lineSensors: inputs.lineSensors.map((previous, i) => i === index ? Number(e.target.checked) : previous) })} />{index}</label>)}</fieldset><small>Sensor numbering starts at 0. Readings stay the same during a run.</small></section></div>
      <div className="studio-drawer-content" hidden={sidePanel !== 'help' && sidePanel !== 'results'}><section className="studio-final-result"><h3>Final result</h3><RobotPreview simulation={result?.simulation} /></section>
        <section className="studio-events"><h3>Robot action log{result?.simulation ? ` (${result.simulation.events.length})` : ''}</h3>{result?.simulation?.events.length ? <ol>{result.simulation.events.map((event, index) => <li key={index}><b>{event.type}</b> {event.message}</li>)}</ol> : <p>Simulated robot actions appear here after a run.</p>}{!!result?.simulation?.eventsDropped && <p>{result.simulation.eventsDropped} additional events were omitted.</p>}</section>
      </div>
    </aside></div>
    <p className="studio-footnote">{isWeb ? 'Python runs locally in a separate browser worker. The practice robot is a teaching model; it does not validate real hardware behavior.' : 'This website is not connected to Walnut or your robot. A simulation result cannot confirm how your real robot will behave.'} Running code or preparing a robot upload does not award lesson stars.</p>
    <dialog ref={dialog} className="help-dialog" aria-labelledby="replace-code-title" onCancel={() => setReplacement(null)} onClose={() => setReplacement(null)}><h2 id="replace-code-title">{replacement?.title}</h2><p>This replaces the current editor text. Download your draft first if you want to keep a separate copy.</p><div className="dialog-actions"><button onClick={() => setReplacement(null)}>Keep my draft</button><button className="primary" onClick={() => { edit(replacement.value); setReplacement(null); }}>Replace draft</button></div></dialog>
  </div>;
}
