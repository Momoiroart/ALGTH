import { createClient } from 'npm:@supabase/supabase-js@2.117.2';
import { createHandler } from './handler.mjs';
export function serveAccountFunction(action: string) {
 const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: {persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
 });
 Deno.serve(createHandler(action,client,{
  origins:Deno.env.get('ALLOWED_ORIGINS') || 'http://127.0.0.1:5175,http://127.0.0.1:4175,http://127.0.0.1:5176,http://localhost:5176',
  directParentLinks:Deno.env.get('SETUP_CLASS_DIRECT_PARENT_LINKS') === 'true',
  parentConsentVersion:Deno.env.get('PARENT_LINK_CONSENT_VERSION') || '',
  studentDomain:Deno.env.get('STUDENT_LOGIN_DOMAIN') || 'students.algorithmics.invalid',
 }));
}
