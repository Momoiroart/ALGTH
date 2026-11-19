// RL-V1-CAMEL. Private streaming only; no content, signed URLs or browser service key.
import { createClient } from 'npm:@supabase/supabase-js@2.117.2';
import { createRestrictedLessonHandler } from '../_shared/restricted-lesson.mjs';

const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
Deno.serve(createRestrictedLessonHandler(client, {
  // Hosted origins must be explicitly supplied by the Owner during deployment.
  origins: Deno.env.get('ALLOWED_ORIGINS') || 'http://127.0.0.1:5176',
}));
