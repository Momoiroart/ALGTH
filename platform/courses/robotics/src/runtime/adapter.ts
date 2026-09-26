import type { LessonRuntime } from '@algorithmics/course-sdk';
import {runPython} from './python-client';
import type {RobotInputs,RobotRunResult} from '../types';
export const ROBOTICS_VERSION='robotics-2026-09-v1';
export const defaultRobotInputs:RobotInputs={distanceMm:3001,buttonA:false,buttonB:false,lineSensors:[0,0,0,0,0,0,0],cameraColor:null};
export function createRobotRuntime(inputs:RobotInputs):LessonRuntime<RobotRunResult>{
 let active:ReturnType<typeof runPython>|null=null;let disposed=false;
 return{async run(code,signal){if(disposed)throw new Error('Runtime disposed');active?.stop();const job=runPython(code,structuredClone(inputs));active=job;const stop=()=>job.stop();if(signal?.aborted)stop();else signal?.addEventListener('abort',stop,{once:true});try{return{result:await job.promise,checks:[],passed:false,contentVersion:ROBOTICS_VERSION};}finally{signal?.removeEventListener('abort',stop);if(active===job)active=null;}},dispose(){disposed=true;active?.stop();active=null;}};
}
