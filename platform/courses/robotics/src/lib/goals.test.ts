// Each Try goal against a passing and a failing program (passes: the failing program's expected checks), run on the real buggy simulator (CPython, as
// tests/simulator_test.py does) and read back through the browser's normalizeSimulation.
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {describe,expect,it} from 'vitest';
import {normalizeSimulation} from '../runtime/simulation-result.js';
import {defaultRobotInputs} from '../runtime/adapter';
import {robotLessons} from '../index';
import type {RobotRunResult} from '../types';
import {goalCheckIds,isPlanLesson,judgeGoal,robotGoals} from './goals';

const harness=String.raw`
import json,sys
source=open(sys.argv[1],encoding='utf-8').read()
out=[]
for job in json.load(sys.stdin):
    env={}
    exec(compile(source,'buggy_simulator.py','exec'),env)
    env['__sim_setup'](json.dumps(job['inputs']))
    try:
        exec(job['code'],env)
        out.append({'status':'success','simulation':json.loads(env['__sim_result_json']())})
    except Exception as error:
        out.append({'status':'error','error':str(error)})
print(json.dumps(out))`;
const simulator=new URL('../runtime/buggy_simulator.py',import.meta.url);

function runAll(jobs:{code:string;inputs:object}[]):RobotRunResult[]{
 const done=spawnSync('python',['-c',harness,fileURLToPath(simulator)],{input:JSON.stringify(jobs),encoding:'utf8'});
 if(done.status!==0)throw new Error(done.stderr);
 return (JSON.parse(done.stdout) as {status:'success'|'error';simulation?:unknown;error?:string}[]).map(run=>({status:run.status,output:[],simulation:run.status==='success'?normalizeSimulation(run.simulation):null,error:run.error??null}));
}
function judge(slug:string,code:string){
 const runs=runAll(robotGoals[slug].cases.map(inputs=>({code,inputs:{...defaultRobotInputs,...inputs}})));
 return judgeGoal(slug,runs,code).map(check=>check.passed);
}

const programs:Record<string,{pass:string;fail:string;passes:boolean[]}>={
 'hello-robot':{pass:'display("square")\nclear()\nprint_data("Team Owl")',fail:'display("square")\nplay_sound("happy")\nprint_data("Team Owl")',passes:[true,false,false]},
 'light-up-your-code':{pass:'clear()\nlight_on("rear", color="blue", luminance=25)\nprint_data("Waiting")',fail:'light_on("rear", color="blue", luminance=30)\nprint_data("Waiting")',passes:[false,false,false]},
 'first-moves':{pass:'move("forward", 20, speed=15)\nturn(angle=90, speed=20)\nmove("forward", 35, speed=15)\nprint_data("Station 2")',fail:'move("forward", 20, speed=15)\nturn(angle=90)\nmove("forward", 20, speed=15)\nprint_data("Station 2")',passes:[false,false,true]},
 'buttons-and-decisions':{pass:'pressed = is_pressed("A")\nif pressed:\n    display("square")\nelse:\n    display("triangle")',fail:'if is_pressed("A"):\n    display("square")\nelif is_pressed("A") == False:\n    display("triangle")',passes:[false,true,true]},
 'sense-the-distance':{pass:'distance = get_US_distance()\nif distance == 3001:\n    print_data("No reading")\nelif distance < 300:\n    print_data("Close")\nelse:\n    print_data("Far")',fail:'distance = get_US_distance()\nif distance == 3001:\n    print_data("No reading")\nelif distance <= 300:\n    print_data("Close")\nelse:\n    print_data("Far")',passes:[true,false,true]},
 'read-the-line':{pass:'readings = read_LTS()\nif readings[5] == 1:\n    display("square")\nelse:\n    display("circle")',fail:'readings = read_LTS()\nif readings[3] == 1:\n    display("square")\nelse:\n    display("circle")',passes:[true,false,false]},
 'robot-vision':{pass:'camera_on()\ncolor = detect_color()\nif color is None:\n    print_data("Show a card")\nelif color == "red":\n    display("heart")\nelse:\n    print_data(color)\ncamera_off()',fail:'camera_on()\ncolor = detect_color()\nif color is None:\n    print_data("Show a card")\nelif color == "red":\n    display("heart")\n    camera_off()\nelse:\n    print_data(color)',passes:[true,true,true,false]},
 'count-your-discoveries':{pass:'readings = [120, 3001, 300, 250, 400]\nnear_readings = 0\nfor distance in readings:\n    if distance != 3001 and distance < 300:\n        near_readings = near_readings + 1\nprint_data(near_readings)',fail:'readings = [120, 3001, 310, 250, 280]\nnear_readings = 0\nfor distance in readings:\n    if distance != 3001 and distance < 300:\n        near_readings = near_readings + 1\nprint_data(near_readings)',passes:[false,false,false]},
 'care-and-next-steps':{pass:'stop_moving()\nlight_off()\nclear()\nprint_data("Packed away")',fail:'stop_moving()\nclear()\nprint_data("Session finished")',passes:[true,false,false]},
};

describe('robotics Try goals',()=>{
 it('covers every Python lesson, and only those',()=>{
  expect(Object.keys(programs).sort()).toEqual(Object.keys(robotGoals).sort());
  expect(robotLessons.filter(isPlanLesson).map(lesson=>lesson.id)).toEqual(['meet-your-buggy','ready-to-code','design-your-mission']);
  for(const lesson of robotLessons.filter(item=>!isPlanLesson(item)))expect(lesson.steps.some(step=>step.challenge&&step.language==='python')).toBe(true);
 });
 for(const [slug,program] of Object.entries(programs))it(`${slug}: a passing program meets every check, a failing one does not`,()=>{
  expect(judge(slug,program.pass)).toEqual(robotGoals[slug].checks.map(()=>true));
  expect(judge(slug,program.fail)).toEqual(program.passes);
 });
 it('fails every check when a run errors or a case is missing',()=>{
  expect(judge('hello-robot','display("square")\nclear()\nprint_data("Team")\nboom()')).toEqual([false,false,false]);
  expect(judgeGoal('robot-vision',[],'').every(check=>!check.passed)).toBe(true);
 });
 it("the starter alone meets no lesson's goal",()=>{
  for(const lesson of robotLessons.filter(item=>!isPlanLesson(item))){const starter=lesson.steps.find(step=>step.challenge)!.challenge!.starter;expect(judge(lesson.id,starter).every(Boolean),lesson.id).toBe(false);}
 });
 it("seed 20's lessons.check_ids match the goals",()=>{
  const seed=readFileSync(new URL('../../../../supabase/seed/20_learning.sql',import.meta.url),'utf8');
  for(const lesson of robotLessons)expect(seed,lesson.id).toContain(`'${JSON.stringify(goalCheckIds(lesson.id))}'`);
 });
});
