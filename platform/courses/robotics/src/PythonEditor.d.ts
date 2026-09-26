import type { ForwardRefExoticComponent, RefAttributes } from 'react';
export interface PythonEditorHandle {focusLine(line:number):void}
declare const PythonEditor:ForwardRefExoticComponent<{value:string;onChange:(code:string)=>void;onRun:()=>void;onReset?:()=>void}&RefAttributes<PythonEditorHandle>>;
export default PythonEditor;
