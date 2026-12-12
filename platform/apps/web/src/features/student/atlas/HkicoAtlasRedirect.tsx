import { Navigate, useSearchParams } from 'react-router';
import { mapLink } from '../courseMapModel';
import { PAPERS_COURSE } from './expansion';

export function hkicoAtlasLink(classId = '', stop = '') {
  return mapLink(classId, '', PAPERS_COURSE) + '&view=atlas' + (stop ? '&stop=' + encodeURIComponent(stop) : '');
}

// Old bookmarks keep the selected class. The Atlas only selects a stop from the learner's available papers.
export function HkicoAtlasRedirect() {
  const [params] = useSearchParams();
  return <Navigate replace to={hkicoAtlasLink(params.get('class') ?? '', params.get('stop') ?? '')}/>;
}
