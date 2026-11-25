type Copy = Readonly<{ en: string; th: string }>;
type Option = Readonly<{ id: string; label: Copy }>;

export interface WorksheetStep {
  readonly id: string;
  readonly kind: 'classify' | 'match-scene' | 'find-program' | 'sequence';
  readonly prompt: Copy;
  readonly hint: Copy;
  readonly options: readonly Option[];
  readonly answer: readonly string[];
}

export interface WorksheetLesson {
  readonly title: Copy;
  readonly steps: readonly WorksheetStep[];
}

const copy = (en: string, th: string): Copy => ({ en, th });
const option = (id: string, en: string, th: string): Option => ({ id, label: copy(en, th) });
const categories = [
  option('movement', 'Movement', 'การเคลื่อนไหว'),
  option('looks', 'Looks', 'รูปลักษณ์'),
  option('control', 'Control', 'การควบคุม'),
];

const hop = option('hop', 'Hop', 'Hop — กระโดด');
const left = option('left', 'Move Left', 'Move Left — เดินไปทางซ้าย');
const right = option('right', 'Move Right', 'Move Right — เดินไปทางขวา');
const grow = option('grow', 'Grow', 'Grow — ขยายตัว');
const shrink = option('shrink', 'Shrink', 'Shrink — ย่อตัวให้เล็กลง');
const show = option('show', 'Show', 'Show — แสดงตัว');
const repeat = option('repeat', 'Repeat', 'Repeat — ทำซ้ำ');
const wait = option('wait', 'Wait', 'Wait — รอ');
const speed = option('speed', 'Set Speed', 'Set Speed — ตั้งความเร็ว');
const start = option('start', 'Start on Green Flag', 'Start on Green Flag — เริ่มเมื่อกดธงเขียว');

function classify(command: Option, category: string, hint: Copy): WorksheetStep {
  return {
    id: command.id,
    kind: 'classify',
    prompt: copy(`Which group does ${command.label.en} belong to?`, `บล็อก ${command.label.th} อยู่ในกลุ่มไหน?`),
    hint,
    options: categories,
    answer: [category],
  };
}

function scene(id: string, prompt: Copy, hint: Copy, command: Option): WorksheetStep {
  return { id, kind: 'match-scene', prompt, hint, options: [wait, grow, show, right], answer: [command.id] };
}

export const worksheetLessons = {
  'ck-l9': {
    title: copy('Sort the command blocks', 'แยกกลุ่มบล็อกคำสั่ง'),
    steps: [
      classify(hop, 'movement', copy('Watch what Kit does with both feet.', 'ลองนึกภาพว่าเท้าทั้งสองข้างของอัศวินคิดทำอะไร')),
      classify(left, 'movement', copy('Imagine where Kit stands after one step left.', 'ลองนึกภาพว่าอัศวินคิดจะไปอยู่ตรงไหนเมื่อเดินไปทางซ้ายหนึ่งก้าว')),
      classify(right, 'movement', copy('Think about what changes when Kit takes a step right.', 'ลองคิดว่าอะไรเปลี่ยนไปเมื่ออัศวินคิดเดินไปทางขวาหนึ่งก้าว')),
      classify(grow, 'looks', copy('Kit stays in the same spot but gets bigger.', 'อัศวินคิดยังอยู่ที่เดิม แต่ตัวใหญ่ขึ้น')),
      classify(shrink, 'looks', copy('Kit gets smaller without taking a step.', 'อัศวินคิดตัวเล็กลงโดยไม่ต้องเดิน')),
      classify(show, 'looks', copy('Kit was hidden. Now you can see Kit again.', 'ตอนแรกมองไม่เห็นอัศวินคิด ตอนนี้เห็นแล้ว')),
      classify(repeat, 'control', copy('Think about which block tells other blocks how many times to run.', 'ลองคิดว่าบล็อกไหนบอกให้บล็อกอื่นทำงานกี่รอบ')),
      classify(wait, 'control', copy('The next block starts a little later.', 'บล็อกถัดไปจะยังไม่เริ่มทำงานทันที')),
      classify(speed, 'control', copy('The route stays the same, but Kit can follow it faster or slower.', 'เส้นทางยังเหมือนเดิม แต่อัศวินคิดเดินเร็วขึ้นหรือช้าลงได้')),
    ],
  },
  'ck-l10': {
    title: copy('Match the four story scenes', 'จับคู่คำสั่งกับฉากทั้งสี่'),
    steps: [
      scene('curtain', copy('Scene 1: The curtain opens. Kit was hidden and now needs to appear. Which block fits?', 'ฉาก 1: ม่านเปิดแล้ว ตอนแรกมองไม่เห็นอัศวินคิด ควรใช้บล็อกไหนให้ปรากฏตัว?'), copy('Kit does not need to walk or change size.', 'อัศวินคิดไม่ต้องเดินหรือเปลี่ยนขนาดตัว'), show),
      scene('bridge', copy('Scene 2: The bridge is to Kit’s right. Which block takes Kit toward it?', 'ฉาก 2: สะพานอยู่ทางขวาของอัศวินคิด บล็อกไหนพาไปทางสะพานได้?'), copy('Look at the direction Kit needs to go.', 'สังเกตว่าอัศวินคิดต้องไปทางไหน'), right),
      scene('bell', copy('Scene 3: Kit pauses before the bell rings. Which block gives the bell time to ring?', 'ฉาก 3: อัศวินคิดหยุดพักก่อนระฆังดัง บล็อกไหนช่วยเว้นจังหวะ?'), copy('The next action should begin later, not right away.', 'คำสั่งถัดไปควรเริ่มทีหลัง ไม่ใช่เริ่มทันที'), wait),
      scene('spotlight', copy('Scene 4: Kit stays under the spotlight but needs to look bigger. Which block fits?', 'ฉาก 4: อัศวินคิดยืนที่เดิมใต้ไฟ แต่ต้องตัวใหญ่ขึ้น ใช้บล็อกไหนดี?'), copy('Change Kit’s size, not the spot where Kit stands.', 'เปลี่ยนขนาดตัวของอัศวินคิด แต่ไม่ต้องย้ายที่'), grow),
    ],
  },
  'ck-l11': {
    title: copy('Find the matching program', 'หาโปรแกรมที่ตรงกับเรื่อง'),
    steps: [
      {
        id: 'hop-loop', kind: 'find-program',
        prompt: copy('Kit hops once on each of three drumbeats. Pick the Repeat block that makes this happen.', 'กลองดังสามจังหวะ อัศวินคิดกระโดดหนึ่งครั้งต่อจังหวะ เลือกบล็อก Repeat ที่ตรงกับเรื่อง'),
        hint: copy('Count the hops. Nothing else goes inside this loop.', 'นับจำนวนครั้งที่กระโดด ในลูปนี้ไม่มีคำสั่งอื่น'),
        options: [option('hop-twice', 'Repeat 2 [Hop]', 'Repeat 2 [Hop] — กระโดด 2 ครั้ง'), option('hop-thrice', 'Repeat 3 [Hop]', 'Repeat 3 [Hop] — กระโดด 3 ครั้ง'), option('walk-thrice', 'Repeat 3 [Move Right]', 'Repeat 3 [Move Right] — เดินขวา 3 ครั้ง')],
        answer: ['hop-thrice'],
      },
      {
        id: 'pause-after-loop', kind: 'find-program',
        prompt: copy('Kit takes two steps right without stopping, then pauses once. Which program matches?', 'อัศวินคิดเดินขวาสองก้าวติดกัน แล้วหยุดพักหนึ่งครั้ง โปรแกรมไหนตรงกับเรื่อง?'),
        hint: copy('A block inside Repeat runs every round. A block after Repeat runs when the loop is over.', 'บล็อกใน Repeat ทำงานทุกรอบ ส่วนบล็อกที่ต่อท้ายจะทำงานเมื่อวนครบแล้ว'),
        options: [option('pause-each-time', 'Repeat 2 [Move Right → Wait]', 'Repeat 2 [Move Right → Wait] — เดินขวาแล้วรอในทุกรอบ'), option('pause-first', 'Wait → Repeat 2 [Move Right]', 'Wait → Repeat 2 [Move Right] — รอก่อน แล้วเดินขวา 2 ก้าว'), option('right-twice-then-wait', 'Repeat 2 [Move Right] → Wait', 'Repeat 2 [Move Right] → Wait — เดินขวา 2 ก้าว แล้วรอ')],
        answer: ['right-twice-then-wait'],
      },
    ],
  },
  'ck-l12': {
    title: copy('Put Kit’s finale in order', 'เรียงคำสั่งฉากสุดท้ายของอัศวินคิด'),
    steps: [{
      id: 'finale', kind: 'sequence',
      prompt: copy('Put the five blocks in story order. The green flag starts the show. Kit appears, walks right into the spotlight, pauses for a beat, and then grows.', 'เรียงบล็อกทั้งห้าตามเรื่อง เมื่อกดธงเขียว การแสดงก็เริ่มขึ้น อัศวินคิดปรากฏตัว เดินไปทางขวาเข้าใต้ไฟ หยุดหนึ่งจังหวะ แล้วตัวใหญ่ขึ้น'),
      hint: copy('Find the block that starts the show first. Read your blocks in order and picture what Kit does.', 'หาบล็อกที่เริ่มการแสดงก่อน แล้วอ่านบล็อกตามลำดับ ลองนึกภาพว่าอัศวินคิดทำอะไรทีละอย่าง'),
      options: [grow, right, start, wait, show],
      answer: ['start', 'show', 'right', 'wait', 'grow'],
    }],
  },
} satisfies Record<`ck-l${9 | 10 | 11 | 12}`, WorksheetLesson>;

export function isWorksheetComplete(
  lesson: WorksheetLesson,
  responses: Readonly<Partial<Record<string, readonly string[]>>>,
): boolean {
  return lesson.steps.length > 0 && lesson.steps.every(({ id, answer }) => {
    const response = responses[id];
    return response?.length === answer.length && answer.every((item, index) => response[index] === item);
  });
}
