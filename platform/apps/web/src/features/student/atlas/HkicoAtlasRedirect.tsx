import { suppliedScratchSlugs } from '@algorithmics/posn/catalog';
import { Navigate, useSearchParams } from 'react-router';
import { mapLink } from '../courseMapModel';
import { PAPERS_COURSE } from './expansion';

export function hkicoAtlasLink(classId = '', stop = '') {
  // A supplied class may not offer the nine-paper course. Keep its scope
  // for the lanterns without filtering the painted Atlas out of StudentHome.
  const supplied = suppliedScratchSlugs.has(stop);
  const entry = mapLink(supplied ? '' : classId, '', PAPERS_COURSE) + '&view=atlas';
  const scope = supplied && classId ? '&scratchClass=' + encodeURIComponent(classId) : '';
  return entry + (stop ? '&stop=' + encodeURIComponent(stop) : '') + scope;
}

// Old bookmarks keep the selected class. The Atlas only selects a stop from the learner's available papers.
export function HkicoAtlasRedirect() {
  const [params] = useSearchParams();
  return <Navigate replace to={hkicoAtlasLink(params.get('class') ?? '', params.get('stop') ?? '')}/>;
}
