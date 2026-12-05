import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

const json = (req: Request, status: number, body: unknown) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders(req), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
});

async function hashClientAddress(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) });
  if (req.method !== 'POST') return json(req, 405, { error: 'Method not allowed.' });

  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) return json(req, 500, { error: 'Result service is not configured.' });

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json(req, 400, { error: 'Enter your student ID, PIN and class.' }); }
  const studentId = String(body.student_id ?? '').trim().toUpperCase();
  const pin = String(body.pin ?? '').trim();
  const className = String(body.class_name ?? '').trim();
  if (studentId.length < 3 || studentId.length > 64 || pin.length < 4 || pin.length > 32 || className.length < 1 || className.length > 100) {
    return json(req, 400, { error: 'Unable to verify these details or no result has been published.' });
  }

  // Supabase's gateway supplies the forwarding headers. Store only a one-way hash,
  // never the visitor's raw address. Configure and verify these headers at deployment.
  const forwarded = req.headers.get('cf-connecting-ip')
    ?? req.headers.get('x-real-ip')
    ?? req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (!forwarded) return json(req, 503, { error: 'Secure result verification is temporarily unavailable. Please contact the school.' });
  const clientKey = await hashClientAddress(forwarded.slice(0, 128));

  const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data, error } = await admin.rpc('lookup_student_results', {
    p_student_id: studentId,
    p_pin: pin,
    p_class_name: className,
    p_client_key: clientKey,
  });
  if (error || !data) return json(req, 500, { error: 'The result service could not complete this request. Please try again later.' });
  return json(req, 200, data);
});
