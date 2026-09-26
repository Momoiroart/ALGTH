import data from './data/lessons.json';
import type {RobotLesson} from './types';
import {ROBOTICS_VERSION} from './runtime/adapter';
export const robotLessons=data as RobotLesson[];
export const roboticsCourse={id:'robotics' as const,contentVersion:ROBOTICS_VERSION,lessons:robotLessons};
export {RobotLessonPlayground} from './RobotLessonPlayground';
export type {RobotLessonPlaygroundProps,KnowledgeEvidence} from './RobotLessonPlayground';
export {createRobotRuntime,defaultRobotInputs,ROBOTICS_VERSION} from './runtime/adapter';
export type {RobotLesson,RobotInputs,RobotRunResult,RobotSimulation} from './types';
