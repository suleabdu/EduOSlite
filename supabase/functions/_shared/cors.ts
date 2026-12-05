const configuredOrigins = (Deno.env.get('APP_ALLOWED_ORIGINS') ?? '')
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean);

export function corsHeaders(req: Request): HeadersInit {
  const origin = req.headers.get('Origin') ?? '';
  const localDevelopmentOrigin = /^http:\/\/localhost(?::\d+)?$/.test(origin)
    || /^http:\/\/127\.0\.0\.1(?::\d+)?$/.test(origin);
  const allowed = configuredOrigins.length > 0
    ? configuredOrigins.includes(origin)
    : localDevelopmentOrigin;

  return {
    ...(allowed ? { 'Access-Control-Allow-Origin': origin } : {}),
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}
