import type { ComponentType } from 'react';
import type { RobotInputs,RobotSimulation } from './types';
export const PLAYGROUND_DEMO:string;
declare const RobotPlayground:ComponentType<{simulation:RobotSimulation|null|undefined;inputs:RobotInputs;onLoadDemo:()=>void;busy?:boolean;runStatus?:string;workspaceVisible?:boolean;resetKey?:string;compact?:boolean}>;
export default RobotPlayground;
