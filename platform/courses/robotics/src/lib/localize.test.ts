// RB2: the Thai lesson text covers every learner-read English string, keeps the code, and never addresses the child.
import {describe,expect,it} from 'vitest';
import {thaiAddressWords} from '../../../../packages/course-sdk/src/thai-address.ts';
import th from '../data/lessons.th.json';
import {robotLessons} from '../index';
import {lessonText,localizeLesson} from './localize';

const strings=(value:unknown,path:string):[string,string][]=>typeof value==='string'?[[path,value]]
 :Array.isArray(value)?value.flatMap((item,index)=>strings(item,`${path}[${index}]`))
 :value&&typeof value==='object'?Object.entries(value).flatMap(([key,item])=>strings(item,`${path}.${key}`)):[];
// A string left as is must be code or a measurement: one word, "15 mm", or every line a Python call, assignment, comparison or if/elif/else.
const looksCode=(text:string)=>!/\s/.test(text)||/^\d[\d.]* (?:mm|cm)$/.test(text)||text.split('\n').every(line=>/^\s*(?:(?:if|elif|while|for)\b.*:|else:|[\w.]+ *(?:[=<>!+-]?=|[<>]) *.+|[\w.]+\(.*\))$/.test(line));
const thai=th as Record<string,unknown>;

describe('Robotics Thai lesson text',()=>{
 it('has exactly the English learner text shape for all 12 lessons, nothing extra',()=>{
  expect(Object.keys(thai).sort()).toEqual(robotLessons.map(lesson=>lesson.id).sort());
  for(const lesson of robotLessons){
   const shape=(value:unknown):unknown=>typeof value==='string'?'':Array.isArray(value)?value.map(shape):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).map(([key,item])=>[key,shape(item)])):value;
   expect(shape(thai[lesson.id]),lesson.id).toEqual(shape(lessonText(lesson)));
  }
 });
 it('every string is Thai (or code copied as is), keeps each code call and uses no address word',()=>{
  for(const lesson of robotLessons){
   const english=new Map(strings(lessonText(lesson),lesson.id));
   for(const [path,text] of strings(thai[lesson.id],lesson.id)){
    const source=english.get(path)!;
    if(text===source)expect(looksCode(source),`${path} is still English`).toBe(true);
    else expect(text,path).toMatch(/[฀-๿]/);
    expect(thaiAddressWords(text),path).toEqual([]);
    expect(text,path).not.toMatch(/หนู|น้อง/);
    for(const call of source.match(/[A-Za-z_][\w.]*\(/g)??[])expect(text,path).toContain(call);
   }
  }
 });
 it('the Thai lesson keeps the code, ids, quiz answer and source; English is returned as is',()=>{
  for(const lesson of robotLessons){
   const local=localizeLesson(lesson,'th');
   expect(localizeLesson(lesson,'en')).toBe(lesson);
   expect(local.title).not.toBe(lesson.title);
   expect([local.id,local.quiz.answer,local.quiz.options.length,local.source]).toEqual([lesson.id,lesson.quiz.answer,lesson.quiz.options.length,lesson.source]);
   local.steps.forEach((step,index)=>{
    const from=lesson.steps[index];
    expect([step.code,step.challenge?.starter,step.practice?.solution,step.practice?.blocks.map(block=>block.id),step.walkthrough?.lines.map(line=>line.code)]).toEqual([from.code,from.challenge?.starter,from.practice?.solution,from.practice?.blocks.map(block=>block.id),from.walkthrough?.lines.map(line=>line.code)]);
   });
  }
 });
});
