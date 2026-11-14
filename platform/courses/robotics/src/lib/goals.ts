// Robotics in v2 (RB1, the Owner's pick 3a): each Python lesson's Try goal, taken from its Create criteria and judged on
// the simulator's result. A goal lists the practice worlds to run (cases) and its checks; check i is `${slug}:i`, which
// seed 20 stores as lessons.check_ids, so complete_lesson accepts only a run where every check passed.
import type {RobotEvent,RobotInputs,RobotLesson,RobotRunResult} from '../types';

type Text={en:string;th:string};
type Check={label:Text;pass:(runs:RobotRunResult[],code:string)=>boolean};
export interface RobotGoal{cases:Partial<RobotInputs>[];checks:Check[]}

const events=(run:RobotRunResult):RobotEvent[]=>run.simulation?.events??[];
const screen=(run:RobotRunResult)=>run.simulation?.screen;
const text=(run:RobotRunResult)=>screen(run)?.text.trim()??'';
const pattern=(run:RobotRunResult)=>screen(run)?.pattern??null;
const shows=(run:RobotRunResult)=>text(run)||pattern(run)||'';
const reads=(run:RobotRunResult,prefix:string)=>events(run).filter(event=>event.type==='input'&&event.message.startsWith(prefix)).length;
const quiet=(runs:RobotRunResult[])=>runs.every(run=>!events(run).some(event=>event.type==='sound'));
const lastIndex=(all:RobotEvent[],test:(event:RobotEvent)=>boolean)=>{for(let index=all.length-1;index>=0;index--)if(test(all[index]))return index;return -1;};
const once=(prefix:string)=>(runs:RobotRunResult[])=>runs.every(run=>reads(run,prefix)===1);
// Code checks read the program without its comments; a # inside a string is rare enough in these lessons.
const source=(code:string)=>code.split('\n').map(line=>line.replace(/#.*/,'')).join('\n');
const rearBlue=(event:RobotEvent)=>['RL','RR'].every(key=>{const lamp=event.state?.lights[key];return lamp?.on&&lamp.color==='blue'&&lamp.luminance===25;});
const listed=(code:string)=>{const found=/^\s*readings\s*=\s*\[([^\]]*)\]/m.exec(source(code));return found?found[1].split(',').map(value=>value.trim()).filter(Boolean).map(Number):[];};

export const robotGoals:Readonly<Record<string,RobotGoal>>={
 'hello-robot':{cases:[{}],checks:[
  {label:{en:'Show the square picture',th:'แสดงรูปสี่เหลี่ยม'},pass:([run])=>events(run).some(event=>event.type==='display'&&event.state?.screen.pattern==='square')},
  {label:{en:'Clear it, then finish with your team name',th:'ล้างจอ แล้วจบด้วยชื่อทีม'},pass:([run])=>{const all=events(run);const square=all.findIndex(event=>event.type==='display'&&event.state?.screen.pattern==='square');return square>=0&&all.some((event,index)=>index>square&&event.message==='Clear screen')&&text(run)!=='';}},
  {label:{en:'No sound',th:'ไม่มีเสียง'},pass:quiet}]},
 'light-up-your-code':{cases:[{}],checks:[
  {label:{en:'Clear the old text first',th:'ล้างข้อความเก่าก่อน'},pass:([run])=>events(run)[0]?.message==='Clear screen'},
  {label:{en:'Rear lights blue at brightness 25',th:'ไฟหลังสีน้ำเงิน ความสว่าง 25'},pass:([run])=>events(run).some(rearBlue)},
  {label:{en:'A waiting message while they are blue',th:'มีข้อความรอขณะไฟหลังเป็นสีน้ำเงิน'},pass:([run])=>events(run).some(event=>rearBlue(event)&&event.state.screen.text.trim()!=='')}]},
 'first-moves':{cases:[{}],checks:[
  {label:{en:'Two moves of different lengths',th:'เคลื่อนที่ 2 ครั้ง ระยะไม่เท่ากัน'},pass:([run])=>{const moves=events(run).filter(event=>event.type==='move');return moves.length>=2&&moves.every(event=>(event.motion?.distanceCm??0)>0&&(event.motion?.speed??0)>0)&&moves[0].motion?.distanceCm!==moves[1].motion?.distanceCm;}},
  {label:{en:'A 90° turn between them, with speeds written',th:'เลี้ยว 90° ระหว่างนั้น และเขียน speed ทุกคำสั่ง'},pass:([run],code)=>{const all=events(run);const moves=all.flatMap((event,index)=>event.type==='move'?[index]:[]);const calls=[...source(code).matchAll(/\b(?:move|turn)\s*\(([^)]*)\)/g)];return moves.length>=2&&all.some((event,index)=>index>moves[0]&&index<moves[1]&&event.type==='turn'&&event.motion?.angleDegrees===90&&event.motion.speed>0)&&calls.length>0&&calls.every(call=>/\bspeed\s*=/.test(call[1]));}},
  {label:{en:'A station message at the end',th:'จบด้วยข้อความที่สถานี'},pass:([run])=>{const all=events(run);const lastMove=lastIndex(all,event=>event.type==='move');return lastMove>=0&&lastIndex(all,event=>event.message.startsWith('Print '))>lastMove&&text(run)!=='';}}]},
 'buttons-and-decisions':{cases:[{buttonA:true},{buttonA:false}],checks:[
  {label:{en:'Read Button A once',th:'อ่านปุ่ม A ครั้งเดียว'},pass:once('Button A:')},
  {label:{en:'Square when pressed, triangle when not',th:'กดแล้วเป็นสี่เหลี่ยม ไม่กดเป็นสามเหลี่ยม'},pass:([pressed,free])=>pattern(pressed)==='square'&&pattern(free)==='triangle'},
  {label:{en:'No sound',th:'ไม่มีเสียง'},pass:quiet}]},
 'sense-the-distance':{cases:[{distanceMm:250},{distanceMm:300},{distanceMm:3001}],checks:[
  {label:{en:'Read the distance once',th:'อ่านระยะทางครั้งเดียว'},pass:once('Distance:')},
  {label:{en:'250 and exactly 300 show different messages',th:'250 กับ 300 พอดี แสดงข้อความต่างกัน'},pass:([near,edge])=>shows(near)!==''&&shows(edge)!==''&&shows(near)!==shows(edge)},
  {label:{en:'3001 gets its own message',th:'3001 มีข้อความของตัวเอง'},pass:([near,edge,missing])=>shows(missing)!==''&&shows(missing)!==shows(near)&&shows(missing)!==shows(edge)}]},
 'read-the-line':{cases:[{lineSensors:[0,0,0,0,0,1,0]},{lineSensors:[1,1,1,1,1,0,1]}],checks:[
  {label:{en:'Read the sensors once',th:'อ่านเซนเซอร์ครั้งเดียว'},pass:once('Line sensors:')},
  {label:{en:'Square when sensor 5 sees the line',th:'เซนเซอร์ 5 เจอเส้นแล้วเป็นสี่เหลี่ยม'},pass:([line])=>pattern(line)==='square'},
  {label:{en:'Circle when it does not',th:'ไม่เจอเส้นเป็นวงกลม'},pass:([,floor])=>pattern(floor)==='circle'}]},
 'robot-vision':{cases:[{cameraColor:null},{cameraColor:'red'},{cameraColor:'blue'}],checks:[
  {label:{en:'A helpful message when no colour is seen',th:'มีข้อความช่วยเมื่อไม่เห็นสี'},pass:([none])=>text(none)!==''},
  {label:{en:'Heart only for red',th:'รูปหัวใจเฉพาะสีแดง'},pass:([none,red,blue])=>pattern(red)==='heart'&&pattern(none)!=='heart'&&pattern(blue)!=='heart'},
  {label:{en:'Blue is shown as text',th:'สีน้ำเงินแสดงเป็นข้อความ'},pass:([,,blue])=>text(blue).toLowerCase().includes('blue')},
  {label:{en:'Camera off after every branch',th:'ปิดกล้องหลังทุกทางเลือก'},pass:runs=>runs.every(run=>reads(run,'Camera color:')===1&&run.simulation?.cameraOn===false)}]},
 'count-your-discoveries':{cases:[{}],checks:[
  {label:{en:'Five readings, including 3001 and 300',th:'ค่าที่อ่านได้ 5 ค่า มี 3001 และ 300'},pass:(_runs,code)=>{const values=listed(code);return values.length===5&&values.every(Number.isInteger)&&values.includes(3001)&&values.includes(300);}},
  {label:{en:'Exactly two valid readings below 300',th:'ค่าที่ใช้ได้และต่ำกว่า 300 มี 2 ค่าพอดี'},pass:(_runs,code)=>listed(code).filter(value=>value<300).length===2},
  {label:{en:'A loop counts them, then the screen shows 2',th:'ใช้ลูปนับ แล้วจอแสดง 2'},pass:([run],code)=>/\bfor\s+\w+\s+in\s+readings\b/.test(source(code))&&text(run)==='2'}]},
 'care-and-next-steps':{cases:[{}],checks:[
  {label:{en:'Stop the motors',th:'หยุดมอเตอร์'},pass:([run])=>events(run).some(event=>event.message==='Stop all motors')&&run.simulation?.motors.mode==='stopped'},
  {label:{en:'Lights off',th:'ปิดไฟ'},pass:([run])=>events(run).some(event=>event.message==='All chassis lights off')&&Object.values(run.simulation?.lights??{}).every(lamp=>!lamp.on)},
  {label:{en:'Your own ending message',th:'ข้อความจบที่คิดเอง'},pass:([run])=>text(run)!==''&&text(run)!=='Session finished'}]},
};

/** The plan lessons (no program to run): Try is the lesson's Build sequence, one check. */
export const planCheckLabel:Text={en:'Build the sequence in order',th:'เรียงลำดับคำสั่งให้ถูก'};
export const isPlanLesson=(lesson:RobotLesson)=>!robotGoals[lesson.id];
export const buildStep=(lesson:RobotLesson)=>lesson.steps.find(step=>step.practice)?.practice;

/** The check ids complete_lesson expects for a lesson (lessons.check_ids in seed 20). */
export function goalCheckIds(slug:string){const goal=robotGoals[slug];return goal?goal.checks.map((_,index)=>`${slug}:${index}`):[`${slug}:0`];}

/** One check per goal check; none passes unless every case ran to the end. */
export function judgeGoal(slug:string,runs:RobotRunResult[],code:string){
 const goal=robotGoals[slug];const finished=runs.length===goal.cases.length&&runs.every(run=>run.status==='success'&&!!run.simulation);
 return goal.checks.map((check,index)=>({id:`${slug}:${index}`,label:check.label,passed:finished&&check.pass(runs,code)}));
}
