import { parentInviteEn } from '../../i18n/parent-invite.en';
import { parentInviteTh } from '../../i18n/parent-invite.th';
import { useAuth } from '../auth/AuthProvider';

/** The parent invite words in the account's language (Thai first, as every other copy hook). */
export function useParentInviteCopy() { return useAuth().locale === 'en' ? parentInviteEn : parentInviteTh; }
