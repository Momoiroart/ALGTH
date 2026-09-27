import { familyEn } from '../../i18n/family.en';
import { familyTh } from '../../i18n/family.th';
import { useAuth } from '../auth/AuthProvider';

export function useFamilyCopy() { return useAuth().locale === 'en' ? familyEn : familyTh; }
