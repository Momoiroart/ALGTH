// payment-slip (DATA_RULES 39, 39i): signed in. All logic in _shared/payment-slip.mjs and _shared/slip-qr.mjs.
import { createClient } from 'npm:@supabase/supabase-js@2.117.2';
// Rule 39i QR reading, in memory: jsQR finds the QR in RGBA pixels; jpeg-js and pngjs turn the stored file into pixels.
// WebP is not decoded (no small pure-JS decoder), so WebP slips are "not checked".
import jsQR from 'npm:jsqr@1.4.0';
import jpeg from 'npm:jpeg-js@0.4.4';
import { PNG } from 'npm:pngjs@7.0.0';
import { Buffer } from 'node:buffer';
import { createPaymentSlipHandler } from '../_shared/payment-slip.mjs';
import { createEasySlipClient, createQrDecoder } from '../_shared/slip-qr.mjs';

declare const EdgeRuntime: { waitUntil(work: Promise<unknown>): void };

const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
// Both keys are the Owner's own secrets (rule 8, 39i g); with either one missing the QR check never runs.
const easySlipKey = Deno.env.get('EASYSLIP_API_KEY'), hashKey = Deno.env.get('SLIP_QR_HASH_KEY');
const qr = easySlipKey && hashKey ? {
  hashKey,
  verify: createEasySlipClient({ apiKey: easySlipKey }),
  decode: createQrDecoder({
    jsQR,
    decodeJpeg: (bytes: Uint8Array) => jpeg.decode(bytes, { useTArray: true, formatAsRGBA: true, maxMemoryUsageInMB: 160 }),
    decodePng: (bytes: Uint8Array) => PNG.sync.read(Buffer.from(bytes)),
  }),
} : undefined;
Deno.serve(createPaymentSlipHandler(client, {
  origins: Deno.env.get('ALLOWED_ORIGINS') || 'http://127.0.0.1:5175,http://127.0.0.1:4175,http://127.0.0.1:5176,http://localhost:5176',
  qr,
  waitUntil: (work: Promise<unknown>) => EdgeRuntime.waitUntil(work),
}));
