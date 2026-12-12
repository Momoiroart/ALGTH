import { tourMemory } from '../../shell/pageTourModel';
import { ROAD_TOUR_KEYS, type RoadTourModule } from '../scholarsRoad/roadCutscene';
import { LearnerLink } from '../LearnerLink';
import { hkicoAtlasLink } from '../atlas/HkicoAtlasRedirect';
import { restrictedTests } from './restrictedTests';

function studentStorage() {
  try { return window.localStorage; } catch { return null; }
}
const memory = tourMemory(studentStorage());

export const examMap = hkicoAtlasLink;

// A link only selects a stop. The Atlas still decides which papers are available.
export function journeyFor(actor: string, classId: string) {
  const mark = (part: RoadTourModule) => memory.mark(actor, ROAD_TOUR_KEYS[part]);
  return {
    seen: (part: RoadTourModule) => memory.seen(actor, ROAD_TOUR_KEYS[part]),
    mark,
    firstStop(language: 'scratch' | 'blockly' | 'python', locale: 'en' | 'th') {
      const paper = restrictedTests.find(test => test.language === language && test.set === 4);
      return paper && <LearnerLink to={examMap(classId, paper.id)} onClick={() => mark('course')}>
        {paper.title[locale]}
      </LearnerLink>;
    },
  };
}
