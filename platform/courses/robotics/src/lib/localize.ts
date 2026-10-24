// Robotics in v2 (RB2): the Thai lesson text. data/lessons.th.json holds, per lesson, the English lesson's shape with only
// the words a learner reads (lessonText); code, ids, the quiz answer and the source stay in lessons.json, once.
import th from '../data/lessons.th.json';
import type {RobotLesson} from '../types';

const KEEP=new Set(['id','code','language','starter','type','solution','source']);
const thai=th as Record<string,unknown>;

/** The words of a lesson value: strings, minus the KEEP keys; numbers and flags drop out. */
export function lessonText(value:unknown):unknown{
 if(typeof value==='string')return value;
 if(Array.isArray(value))return value.map(lessonText);
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).filter(([key,item])=>!KEEP.has(key)&&(typeof item==='string'||typeof item==='object')).map(([key,item])=>[key,lessonText(item)]));
 return undefined;
}

const merge=(value:unknown,words:unknown,key=''):unknown=>{
 if(typeof value==='string')return !KEEP.has(key)&&typeof words==='string'?words:value;
 if(Array.isArray(value))return value.map((item,index)=>merge(item,Array.isArray(words)?words[index]:undefined,key));
 if(value&&typeof value==='object'&&!KEEP.has(key))return Object.fromEntries(Object.entries(value).map(([name,item])=>[name,merge(item,words&&typeof words==='object'?(words as Record<string,unknown>)[name]:undefined,name)]));
 return value;
};

/** The lesson in the learner's language: English as written, Thai with every learner-read string from lessons.th.json. */
export const localizeLesson=(lesson:RobotLesson,locale:'en'|'th'):RobotLesson=>locale==='en'?lesson:merge(lesson,thai[lesson.id]) as RobotLesson;
