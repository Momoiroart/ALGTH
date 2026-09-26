import { studentEn } from '../../i18n/student.en';
import { studentTh } from '../../i18n/student.th';
import { useAuth } from '../auth/AuthProvider';

export function useStudentCopy() { return useAuth().locale === 'en' ? studentEn : studentTh; }
