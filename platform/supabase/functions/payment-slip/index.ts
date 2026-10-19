// payment-slip (DATA_RULES 39): signed in. All logic in _shared/payment-slip.mjs.
import { createClient } from 'npm:@supabase/supabase-js@2.117.2';
import { createPaymentSlipHandler } from '../_shared/payment-slip.mjs';

const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
Deno.serve(createPaymentSlipHandler(client, {
  origins: Deno.env.get('ALLOWED_ORIGINS') || 'http://127.0.0.1:5175,http://127.0.0.1:4175,http://127.0.0.1:5176,http://localhost:5176',
}));
