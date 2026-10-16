import type { RobotInputs, RobotRunResult } from '../types';
export function runPython(code:string,inputs:RobotInputs,onPhase?:(phase:'running')=>void):{promise:Promise<RobotRunResult>;stop:()=>void};
export const PYODIDE_VERSION: string;
