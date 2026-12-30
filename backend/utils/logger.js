const REDACT_KEYS = new Set([
  'password',
  'passwordHash',
  'token',
  'refreshToken',
  'accessToken',
  'authorization',
  'cookie',
  'apiKey',
  'MONGODB_URI',
]);

function sanitizeMeta(meta) {
  if (!meta || typeof meta !== 'object') return meta;
  const copy = {};
  for (const [k, v] of Object.entries(meta)) {
    copy[k] = REDACT_KEYS.has(k) ? '[REDACTED]' : v;
  }
  return copy;
}

function log(level, message, meta) {
  if (process.env.NODE_ENV === 'test' && level === 'info') return;
  const ts = new Date().toISOString();
  const payload = meta ? ` ${JSON.stringify(sanitizeMeta(meta))}` : '';
  const line = `[${ts}] [${level.toUpperCase()}] ${message}${payload}`;
  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export const logger = {
  info: (msg, meta) => log('info', msg, meta),
  warn: (msg, meta) => log('warn', msg, meta),
  error: (msg, meta) => log('error', msg, meta),
};
