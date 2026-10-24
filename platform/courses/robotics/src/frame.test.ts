// RobotFrame (RB1): which step opens, what each step shows, and that nothing on the page gives the quiz's answer away.
import {readFileSync} from 'node:fs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it,vi} from 'vitest';
import {frameCopy,robotCopy,uploadCopy} from './copy';
import {robotLessons} from './index';
import {robotGoals} from './lib/goals';
import {localizeLesson} from './lib/localize';
import {RobotFrame,type RobotFrameProps} from './RobotFrame';

// RobotPlayground reads the viewport width while rendering; the server render has no window.
vi.stubGlobal('window',{matchMedia:()=>({matches:false,addEventListener(){},removeEventListener(){}})});
const esc=(text:string)=>text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const lesson=(id:string)=>robotLessons.find(item=>item.id===id)!;
const render=(props:Partial<RobotFrameProps>&{lesson:RobotFrameProps['lesson']})=>renderToStaticMarkup(createElement(RobotFrame,{locale:'en',...props}));

describe('RobotFrame',()=>{
 it('opens on Read for a first visit, with the map and Start Try',()=>{
  const html=render({lesson:lesson('hello-robot')});
  expect(html).toContain('aria-current="step"><span class="robot-map-mark" aria-hidden="true">1</span>Read');
  expect(html).toContain(frameCopy.en.startTry);
  expect(html).toContain('class="robot-scene"');
 });
 it('opens on Try once the learner has run, with every goal unchecked',()=>{
  const html=render({lesson:lesson('sense-the-distance'),initialAttempts:2,locale:'th'});
  for(const check of robotGoals['sense-the-distance'].checks)expect(html).toContain(check.label.th);
  expect(html.split(frameCopy.th.goalNone).length-1).toBe(3);
  expect(html).toContain(frameCopy.th.world.replace('{n}','3'));
 });
 it('a plan lesson has the block sequence and no simulator, restoring the saved order',()=>{
  const plan=lesson('meet-your-buggy');const practice=plan.steps.find(step=>step.practice)!.practice!;const first=practice.blocks.find(block=>block.id===practice.solution[0])!;
  const html=render({lesson:plan,initialAttempts:1,initialCode:first.text});
  expect(html).toContain('data-plan=""');
  expect(html).not.toContain('class="robot-scene"');
  expect(html).toContain(`<ol class="robot-order"><li><code>${esc(first.text)}</code></li></ol>`);
 });
 it('in Thai shows the Thai lesson, with no "still in English" note, and restores an order saved in English',()=>{
  const plan=lesson('meet-your-buggy');const practice=plan.steps.find(step=>step.practice)!.practice!;const first=practice.blocks.find(block=>block.id===practice.solution[0])!;
  const local=localizeLesson(plan,'th');const localFirst=local.steps.find(step=>step.practice)!.practice!.blocks.find(block=>block.id===first.id)!;
  const html=render({lesson:plan,locale:'th',initialAttempts:1,initialCode:first.text});
  expect(html).toContain(esc(local.title));
  expect(html).not.toContain(robotCopy.th.language);
  expect(html).toContain(`<ol class="robot-order"><li><code>${esc(localFirst.text)}</code></li></ol>`);
 });
 it('opens a passed lesson on Check without marking any option',()=>{
  const quizLesson=lesson('first-moves');const html=render({lesson:quizLesson,initialCompleted:true});
  expect(html).toContain(frameCopy.en.done);
  for(const option of quizLesson.quiz.options)expect(html).toContain(esc(option));
  expect(html).not.toMatch(/<input[^>]*checked/);
 });
 it('the full task of a code lesson has the Walnut upload guide in the page language; a plan lesson has none',()=>{
  const html=render({lesson:lesson('hello-robot'),locale:'th'});
  for(const text of [uploadCopy.th.heading,uploadCopy.th.copy,uploadCopy.th.download,uploadCopy.th.note])expect(html).toContain(esc(text));
  expect(html).not.toContain(uploadCopy.en.heading);
  expect(render({lesson:lesson('meet-your-buggy')})).not.toContain('robot-upload-guide');
 });
 it('adds no focus ring of its own (the app ring is pinned) and its Thai uses no address word',()=>{
  expect(readFileSync(new URL('./frame.css',import.meta.url),'utf8')).not.toContain('focus-visible');
  expect(JSON.stringify([frameCopy.th,uploadCopy.th])).not.toMatch(/คุณ|หนู|เธอ|น้อง/);
 });
});
