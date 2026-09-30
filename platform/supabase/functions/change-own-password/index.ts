// change-own-password (C4, K20): see _shared/own-password.mjs. Claude's function; Relief reviews.
import { createClient } from 'npm:@supabase/supabase-js@2.117.2';
import { createOwnPasswordHandler } from '../_shared/own-password.mjs';

const url = Deno.env.get('SUPABASE_URL')!;
// No session is ever kept or refreshed by these clients.
const options = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
const service = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, options);
const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
Deno.serve(createOwnPasswordHandler(service, {
  origins: Deno.env.get('ALLOWED_ORIGINS') || 'http://127.0.0.1:5175,http://127.0.0.1:4175,http://127.0.0.1:5176,http://localhost:5176',
  // A new anon client for every password check: the sign-in session lives only inside one check.
  verifier: () => createClient(url, anonKey, options),
}));
