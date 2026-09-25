import { useEffect, useId, useState } from 'react';
import { ArrowRight, ArrowUp, BookOpen, Camera, Check, Circle, Code2, Eye, Flag, Heart, Lightbulb, ListOrdered, Monitor, MousePointer2, Radar, RotateCw, Route, Search, ShieldCheck, SlidersHorizontal, Square, Volume2, X } from 'lucide-react';
import './visual-mission.css';

const ICONS = { heart: Heart, sound: Volume2, screen: Monitor, clear: Square, light: Lightbulb, sense: Radar, decide: Route, button: MousePointer2, forward: ArrowUp, turn: RotateCw, list: ListOrdered, camera: Camera, check: Check, stop: ShieldCheck, search: Search, flag: Flag, code: Code2, eye: Eye };

// These are authored predictions of the lesson examples, never execution results.
export const missionCues = {
  'hello-robot': {
    goal: 'Give Buggy a welcome. End with Ready.',
    cards: [['heart', 'Show a heart', 'display("heart")'], ['sound', 'Play happy', 'play_sound("happy")'], ['clear', 'Clear it', 'clear()'], ['screen', 'Say Ready', 'print_data("Ready")']],
    question: 'What stays on the screen at the end?', choices: ['Ready', 'The heart'], answer: 0,
    why: 'clear() removes the heart. The last line writes Ready.',
    tips: [['code', 'Calls need brackets', 'display("heart") has a name, parentheses, and a quoted picture.'], ['sound', 'One action at a time', 'On the robot, play_sound finishes before the next line.'], ['screen', 'Last screen wins', 'A new screen message replaces the earlier screen.']],
  },
  'light-up-your-code': {
    goal: 'Make a green ready signal.',
    cards: [['clear', 'Clear', 'clear()'], ['light', 'Front: green, 30', 'light_on("front", color="green", luminance=30)'], ['screen', 'Say Ready', 'print_data("Ready")']],
    question: 'Which brightness can you use?', choices: ['130', '30'], answer: 1,
    why: 'Brightness goes from 0 to 100. 30 is inside that range.',
    tips: [['light', 'Choose the group', '"front" means the two front lights.'], ['code', 'Name each setting', 'color chooses the color. luminance chooses brightness.'], ['sliders', 'Keep it in range', 'Use a whole number from 0 to 100 for brightness.']],
  },
  'meet-your-buggy': {
    goal: 'Help Buggy notice a box and warn you.', plan: true,
    cards: [['sense', 'Sense', 'Distance sensor'], ['decide', 'Decide', 'Is the box near?'], ['screen', 'Act', 'Show a warning']],
    question: 'Which part notices how far away a box is?', choices: ['Screen', 'Distance sensor'], answer: 1,
    why: 'The ultrasonic sensor measures distance. The screen shows an output.',
    tips: [['sense', 'Information in', 'Sensors tell a program about the world.'], ['decide', 'Make a choice', 'A condition chooses a response.'], ['screen', 'A response out', 'A screen, light, or sound can tell a person what happened.']],
  },
  'ready-to-code': {
    goal: 'Find your robot with your teacher.', plan: true,
    cards: [['check', 'Check the model', 'Trainer AlphaPi'], ['button', 'A + power on', 'With your teacher'], ['eye', 'Read its ID', 'Bluetooth ID'], ['search', 'Match the ID', 'Robotics app']],
    question: 'Two robots are nearby. What helps you pick yours?', choices: ['Its Bluetooth ID', 'Any name in the list'], answer: 0,
    why: 'Match the ID shown by your robot. These setup steps are for the trainer AlphaPi.',
    tips: [['check', 'Model first', 'Trainer AlphaPi setup and Ultra Python APIs are different references.'], ['code', 'Use a creative workspace', 'A TASK lesson may run hidden checking code.'], ['stop', 'Ask your teacher', 'This website cannot connect to or upload to your robot.']],
  },
  'first-moves': {
    goal: 'Travel two sides. Say Delivered.',
    cards: [['forward', 'Forward 20 cm', 'move("forward", 20, speed=15)'], ['turn', 'Turn 90 degrees', 'turn(angle=90, speed=20)'], ['forward', 'Forward 20 cm', 'move("forward", 20, speed=15)'], ['flag', 'Delivered', 'print_data("Delivered")']],
    question: 'Does the second move face the same way as the first?', choices: ['Yes, turns change nothing', 'No, Buggy has turned'], answer: 1,
    why: 'The turn changes Buggy\'s heading before the second forward move.',
    tips: [['route', 'Draw an L', 'Trace forward, turn right, then forward on paper.'], ['code', 'Distance is not speed', '20 is centimeters. speed=15 is the speed setting.'], ['stop', 'move ends by stopping', 'run is continuous. It needs stop_moving() when you want to stop.']],
  },
  'buttons-and-decisions': {
    goal: 'Let Button A choose a picture.',
    cards: [['button', 'Read A once', 'is_pressed("A")'], ['decide', 'Pressed?', 'if pressed:'], ['check', 'Yes: tick', 'display("tick")'], ['screen', 'No: circle', 'display("circle")']],
    branch: true, question: 'A is released when the code reads it. Which picture?', choices: ['Circle', 'Tick'], answer: 0,
    why: 'Released means False, so the else branch shows the circle.',
    tips: [['button', 'Choose an input', 'Set Button A in Inputs before running.'], ['decide', 'Only one branch', 'True takes if. False takes else. Both pictures do not run in order.'], ['code', 'Indent the choice', 'Indented lines belong to the branch above them.']],
  },
  'sense-the-distance': {
    goal: 'Tell nearby from out of range.',
    cards: [['sense', 'Read once', 'get_US_distance()'], ['decide', '3001?', 'Out of range'], ['sense', 'Under 200?', 'Nearby'], ['screen', 'Otherwise', 'Reading recorded']],
    branch: true, question: 'The reading is 3001. Is that an exact distance?', choices: ['Yes: 3001 mm', 'No: out of range'], answer: 1,
    why: '3001 is a special signal for out of range, not a measured distance.',
    tips: [['decide', 'Check 3001 first', 'Handle the special value before comparing distances.'], ['sense', 'Use millimeters', 'Valid readings are 50 to 3000 mm. 200 mm is 20 cm.'], ['screen', 'Try three cases', 'Use 150, 250, then 3001 in Inputs. Predict each message.']],
  },
  'read-the-line': {
    goal: 'Use sensor 3 to spot a black line.',
    cards: [['list', 'Get seven clues', 'read_LTS()'], ['search', 'Pick index 3', 'readings[3]'], ['check', '1: tick', 'Black line'], ['clear', '0: cross', 'White / no line']],
    branch: true, question: 'Which item is readings[3]?', choices: ['The fourth item', 'The third item'], answer: 0,
    why: 'Python counts indexes from 0: 0, 1, 2, 3. Index 3 is the fourth item.',
    tips: [['list', 'Seven Ultra sensors', 'Indexes: 0  1  2  [3]  4  5  6'], ['check', 'Read the key', '1 = black line. 0 = white or no line.'], ['code', 'An ID can be text', 'is_on_line("3") uses a quoted sensor ID. This example reads a list instead.']],
  },
  'robot-vision': {
    goal: 'Name a color, or ask for a card.',
    cards: [['camera', 'Camera on', 'camera_on()'], ['eye', 'Read a color', 'detect_color()'], ['decide', 'None or a color?', 'Try a card / color name'], ['camera', 'Camera off', 'camera_off()']],
    question: 'No color is detected. What should Buggy say?', choices: ['Always red', 'Try a card'], answer: 1,
    why: 'None takes the first branch and asks for a card.',
    tips: [['camera', 'Turn it on first', 'Read the color after camera_on().'], ['decide', 'None has no quotes', 'Use color is None. It means no color was detected.'], ['eye', 'Try both paths', 'Set Camera to none, then blue in Inputs. Run again for each.']],
  },
  'count-your-discoveries': {
    goal: 'Count readings below 200. Skip 3001.',
    cards: [['list', 'Five readings', '150, 3001, 250, 180, 100'], ['code', 'Start at zero', 'near_readings = 0'], ['decide', 'Check each one', '!= 3001 and < 200'], ['screen', 'Show the count', 'print_data(near_readings)']],
    question: 'Which readings count as nearby?', choices: ['150, 180, 100', 'Every reading'], answer: 0,
    why: 'Three readings count. 3001 is out of range; 250 is not below 200.',
    tips: [['list', 'One reading per turn', 'A for loop checks each item in the saved list.'], ['code', 'Keep the count', 'Set the counter to 0 before the loop, not inside it.'], ['sense', 'Readings are not objects', 'Three near readings do not prove there were three separate boxes.']],
  },
  'design-your-mission': {
    goal: 'Plan a delivery you can explain.', plan: true,
    cards: [['flag', 'Pick a goal', 'Reach a marked station'], ['route', 'Draw a route', 'Two moves + one turn'], ['screen', 'Choose a signal', 'Show Delivered'], ['eye', 'Compare', 'Expected / observed']],
    question: 'What helps you understand a test?', choices: ['Only say it worked', 'Compare prediction and result'], answer: 1,
    why: 'A prediction gives you something specific to compare with the result.',
    tips: [['route', 'Small steps first', 'Trace the route and test the signal separately.'], ['eye', 'Keep two columns', 'Expected: your prediction. Observed: what actually happened.'], ['stop', 'Robot trial = teacher time', 'Plan on paper here. Physical trials need your teacher and robot.']],
  },
  'care-and-next-steps': {
    goal: 'Stop, tidy the outputs, and say goodbye.',
    cards: [['stop', 'Stop motors', 'stop_moving()'], ['light', 'Lights off', 'light_off()'], ['clear', 'Clear screen', 'clear()'], ['screen', 'Leave a message', 'print_data("Session finished")']],
    question: 'Does clearing the screen also stop the wheels?', choices: ['No, stop the motors too', 'Yes, clear stops everything'], answer: 0,
    why: 'Each call controls a different output. stop_moving() stops the motors.',
    tips: [['stop', 'Stop is its own call', 'Use stop_moving(), even if you also clear the screen.'], ['light', 'Tidy the lights', 'light_off() turns off the chassis lights.'], ['flag', 'Help the next team', 'Save your code and note one thing to try next.']],
  },
};
ICONS.sliders = SlidersHorizontal;
ICONS.route = Route;

const buildGoals = {
  'hello-robot': 'Clear, say Welcome, play happy, then show a tick.',
  'light-up-your-code': 'Orange lights at 20, Working, lights off, then Finished.',
  'meet-your-buggy': 'Choose the distance input, read it, decide, then warn.',
  'ready-to-code': 'Confirm model, record ID, match ID, then open creative workspace.',
  'first-moves': 'Forward 10 cm, turn -90 degrees, forward 30 cm, then Arrived.',
  'buttons-and-decisions': 'Read B once. Heart if pressed; cross otherwise. Then play correct.',
  'sense-the-distance': 'Read once. Handle 3001, then below 100, then the remaining readings.',
  'read-the-line': 'Read sensor "2". Tick or cross, then say Check finished.',
  'robot-vision': 'Camera on, read once, handle None or a color, then camera off.',
  'count-your-discoveries': 'Set the list and counter. Count valid readings below 100. Print once.',
  'design-your-mission': 'Define success, draw, check the parts, then compare.',
  'care-and-next-steps': 'Stop motors, lights off, clear, then Ready for next team.',
};

function MissionPanel({ lesson, activity, step, onOpenGuide, onLoadChallenge, onAdvance, isQuiz = false, hintRequest = 0 }) {
  const hintId = useId();
  const [hintsOpen, setHintsOpen] = useState(false);
  const [choice, setChoice] = useState(null);
  useEffect(() => { if (hintRequest > 0) setHintsOpen(true); }, [hintRequest]);
  const cue = missionCues[lesson?.id];
  const current = activity || lesson?.steps?.[step] || lesson?.steps?.[0];
  const phase = isQuiz ? 'Quiz' : current?.phase || 'Predict';
  const isBuild = phase === 'Build', isCreate = phase === 'Create';
  const relevantHints = [...new Set((isQuiz ? [lesson?.quiz?.hint] : [current?.hint, ...(current?.practice?.hints || [])]).filter(Boolean))];
  if (!cue) return <aside className="visual-mission" aria-label="Visual mission"><div className="visual-mission-heading"><Flag size={21} aria-hidden="true" /><h2>Your experiment</h2></div><p>Change one thing. Predict it. Run and look.</p><ol className="visual-mission-fallback"><li>Write a small program.</li><li>Watch the practice robot.</li><li>Compare with your prediction.</li></ol>{onOpenGuide && <button onClick={onOpenGuide}>Open full guide</button>}</aside>;
  return <aside className="visual-mission" aria-label="Visual mission">
    <div className="visual-mission-heading"><Flag size={21} aria-hidden="true" /><span>Your mission</span><small>{isQuiz ? 'Quiz' : `${step + 1} / ${lesson?.steps?.length || 4} / ${current?.phase || 'Try it'}`}</small></div>
    <h2 tabIndex={-1}>{isQuiz ? 'Ready for a quick check?' : isCreate ? current?.challenge?.title : isBuild ? current?.practice?.title?.replace(/^Build: /, '') : cue.goal}</h2>

    {!isQuiz && !isBuild && !isCreate && <ol className={`visual-command-map${cue.branch ? ' has-branches' : ''}`} aria-label={cue.plan ? 'Lesson plan' : 'Worked example command map'}>
      {cue.cards.map(([icon, title, code], index) => { const Symbol = ICONS[icon] || Code2; return <li key={`${title}-${index}`}><span className="visual-command-icon"><Symbol size={22} aria-hidden="true" /></span><div><b>{title}</b><code hidden={!hintsOpen}>{code}</code></div>{!cue.branch && <span className="visual-command-number" aria-label={`Step ${index + 1}`}>{index + 1}</span>}</li>; })}
    </ol>}
    <section className="visual-mission-hints" aria-label="Hints">
    {onOpenGuide && <button className="visual-guide-open" onClick={onOpenGuide}><BookOpen size={17} aria-hidden="true" />Full lesson guide</button>}
    <button className="visual-hint-toggle" aria-expanded={hintsOpen} aria-controls={hintId} onClick={() => setHintsOpen(value => !value)}><Lightbulb size={19} aria-hidden="true" />{hintsOpen ? 'Hide visual hints' : 'Visual hints'}<span>{hintsOpen ? <X size={16} aria-hidden="true" /> : <ArrowRight size={16} aria-hidden="true" />}</span></button>
    <div id={hintId} className="visual-hint-panel" hidden={!hintsOpen}>
      {!isQuiz && !isBuild && !isCreate && cue.tips.map(([icon, title, text]) => { const Symbol = ICONS[icon] || Code2; return <section key={title}><Symbol size={20} aria-hidden="true" /><div><h3>{title}</h3><p>{text}</p></div></section>; })}
      {isCreate && <section><Flag size={20} aria-hidden="true" /><div><h3>Your new task</h3><p>{current?.challenge?.prompt}</p></div></section>}
      {relevantHints.length > 0 && <div className="visual-current-hints"><h3>This step's clues</h3><ul>{relevantHints.map(hint => <li key={hint}>{hint}</li>)}</ul></div>}
    </div>
    </section>
    <section className="visual-mission-practice" aria-label="Practice"><h3>Practice</h3>
    {isBuild && <div className="visual-phase-task"><ListOrdered size={28} aria-hidden="true" /><p>{buildGoals[lesson?.id] || current?.practice?.prompt}</p><small>Choose and order the blocks in the lesson puzzle.</small></div>}
    {isCreate && <ul className="visual-create-goals" aria-label="Challenge goals">{current?.challenge?.criteria.map((criterion, index) => { const Symbol = [Flag, Code2, Eye][index % 3]; return <li key={criterion}><Symbol size={22} aria-hidden="true" /><span>{criterion}</span></li>; })}</ul>}
    {phase === 'Predict' && <fieldset className="visual-prediction"><legend>{cue.question}</legend><div>{cue.choices.map((option, index) => <button key={option} aria-pressed={choice === index} onClick={() => setChoice(index)}>{choice === index ? <Check size={16} aria-hidden="true" /> : <Circle size={16} aria-hidden="true" />}{option}</button>)}</div>{choice !== null && <p role="status"><b>{choice === cue.answer ? 'That fits the example.' : 'Take another look.'}</b> {cue.why} This prediction does not grade your program.</p>}</fieldset>}
    {onOpenGuide && (phase === 'Explore' || isBuild || isQuiz) && <button className="visual-phase-open" onClick={onOpenGuide}><BookOpen size={17} aria-hidden="true" />{isQuiz ? 'Open quiz' : isBuild ? 'Open puzzle' : 'Trace the example'}</button>}

    {((isCreate && (onLoadChallenge || onOpenGuide)) || (onOpenGuide && !onAdvance)) && <div className="visual-mission-actions">{isCreate && (onLoadChallenge || onOpenGuide) && <button onClick={onLoadChallenge || onOpenGuide}><Code2 size={16} aria-hidden="true" />Try the challenge</button>}{onOpenGuide && !onAdvance && <button onClick={onOpenGuide}><BookOpen size={16} aria-hidden="true" />Open full guide</button>}</div>}
    </section>
    {onAdvance && !isQuiz && <button className="primary visual-mission-next" onClick={onAdvance}>{step >= (lesson?.steps?.length || 4) - 1 ? 'Open quiz' : 'Next step'}<ArrowRight size={16} aria-hidden="true" /></button>}
  </aside>;
}
export default function VisualMission(props) {
  return <MissionPanel key={`${props.lesson?.id || 'free'}:${props.step || 0}`} {...props} step={props.step || 0} />;
}
