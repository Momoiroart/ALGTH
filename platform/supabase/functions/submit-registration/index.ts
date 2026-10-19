// submit-registration (DATA_RULES 38): public, no sign-in. All logic in _shared/registration.mjs.
import { createClient } from 'npm:@supabase/supabase-js@2.117.2';
import { createRegistrationHandler } from '../_shared/registration.mjs';

const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
const names = ['REGISTRATION_OPEN', 'REGISTRATION_ORG_ID', 'TURNSTILE_SECRET_KEY', 'TURNSTILE_SITE_KEY', 'REGISTRATION_HASH_KEY'];
Deno.serve(createRegistrationHandler(client, {
  origins: Deno.env.get('ALLOWED_ORIGINS') || 'http://127.0.0.1:5175,http://127.0.0.1:4175,http://127.0.0.1:5176,http://localhost:5176',
  env: Object.fromEntries(names.map(name => [name, Deno.env.get(name)])),
}));
