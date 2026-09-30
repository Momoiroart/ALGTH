// reset-staff-password (C4, K20): see _shared/staff-reset.mjs. Claude's function; Relief reviews.
import { createClient } from 'npm:@supabase/supabase-js@2.117.2';
import { createStaffResetHandler } from '../_shared/staff-reset.mjs';

// No session is ever kept or refreshed by this client.
const service = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
// No cardPassword here: the handler takes auth-core's cardPassword() for every card.
Deno.serve(createStaffResetHandler(service, {
  origins: Deno.env.get('ALLOWED_ORIGINS') || 'http://127.0.0.1:5175,http://127.0.0.1:4175,http://127.0.0.1:5176,http://localhost:5176',
}));
