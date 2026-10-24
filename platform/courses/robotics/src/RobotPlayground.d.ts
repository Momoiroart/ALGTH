import type { ComponentType } from 'react';
import type { RobotInputs,RobotSimulation } from './types';
export const PLAYGROUND_DEMO:string;
declare const RobotPlayground:ComponentType<{simulation:RobotSimulation|null|undefined;inputs:RobotInputs;/** Without it (the v2 frame), no moving demo is offered. */onLoadDemo?:()=>void;busy?:boolean;runStatus?:string;workspaceVisible?:boolean;resetKey?:string;compact?:boolean}>;
export default RobotPlayground;
