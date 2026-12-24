const previewOrigin = 'https://8328-iwztnvmj0kyxpi1bovi06-d10df235.us5.manus.computer';
const configuredUrl = String(process.env.BETTER_AUTH_URL || '').trim();
const authBaseUrl = configuredUrl || previewOrigin;
let parsedBaseUrl;
try {
  parsedBaseUrl = new URL(authBaseUrl);
} catch {
  throw new Error('BETTER_AUTH_URL must be an absolute HTTP(S) origin.');
}
if (!['http:', 'https:'].includes(parsedBaseUrl.protocol) || parsedBaseUrl.username || parsedBaseUrl.password) {
  throw new Error('BETTER_AUTH_URL must be an absolute HTTP(S) origin without credentials.');
}

const allowedHostEntries = (process.env.BETTER_AUTH_ALLOWED_HOSTS || '')
  .split(',')
  .map((host) => host.trim())
  .filter(Boolean);
if (allowedHostEntries.includes('*')) {
  throw new Error('BETTER_AUTH_ALLOWED_HOSTS cannot contain a global wildcard.');
}

export const authBaseURL = parsedBaseUrl.origin;
export const authBaseOrigin = parsedBaseUrl.origin;
export const secureAuthCookies = parsedBaseUrl.protocol === 'https:';
export const authAllowedHosts = [...new Set([
  parsedBaseUrl.host,
  new URL(previewOrigin).host,
  'localhost:*',
  '127.0.0.1:*',
  ...allowedHostEntries
])];
