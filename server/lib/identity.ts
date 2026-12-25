import {env} from 'cloudflare:workers';
import {createRemoteJWKSet, jwtVerify} from 'jose';

// All four options are public Auth0 SPA values. No application secret goes
// through this interface or into the browser. Never derive the issuer or
// expected audience from the request Host, browser or an unverified token.
type Settings = {
  AUTH0_DOMAIN?: string;
  AUTH0_CLIENT_ID?: string;
  AUTH0_AUDIENCE?: string;
  AUTH0_CONNECTION?: string;
};
export function identitySettings() {
  const config = env as Cloudflare.Env & Settings;
  const domain = config.AUTH0_DOMAIN?.trim().toLowerCase().replace(/^https:\/\//, '').replace(/\/$/, '');
  const clientId = config.AUTH0_CLIENT_ID?.trim();
  const audience = config.AUTH0_AUDIENCE?.trim();
  const connection = config.AUTH0_CONNECTION?.trim() || 'Username-Password-Authentication';
  if (!domain || !clientId || !audience ||
      !/^(?:[a-z0-9][a-z0-9-]{0,62}\.)+[a-z]{2,63}$/.test(domain) ||
      !/^[a-zA-Z0-9_-]{8,128}$/.test(clientId) ||
      audience === clientId || audience === 'https://' + domain + '/userinfo') return null;
  return {domain, clientId, audience, connection};
}

export class JournalAuthError extends Error {
  status: number;
  constructor(message = '邮箱登录已失效，请重新登录。', status = 401) {
    super(message);
    this.status = status;
  }
}

type User = { userId: string; displayName: string };
let keys: { issuer: string; get: ReturnType<typeof createRemoteJWKSet> } | undefined;

export async function getJournalUser(request: Request): Promise<User | null> {
  const auth = request.headers.get('Authorization');
  if (auth === null) return null;
  const config = identitySettings();
  if (!config || auth.length > 16384 || !/^Bearer [^\s]+$/i.test(auth)) throw new JournalAuthError();
  const issuer = 'https://' + config.domain + '/';
  if (!keys || keys.issuer !== issuer) {
    keys = {issuer, get: createRemoteJWKSet(new URL('.well-known/jwks.json', issuer),{timeoutDuration:5000})};
  }
  const verified = await jwtVerify(auth.slice(7), keys.get, {
    algorithms: ['RS256'], issuer, audience: config.audience,
    requiredClaims: ['sub','exp','iat','scope'],
  }).catch(() => {throw new JournalAuthError()});
  const p = verified.payload;
  // Auth0's default JWT format uses azp. The RFC 9068 profile uses client_id.
  const scopes = typeof p.scope === 'string' ? p.scope.split(' ') : [];
  if ((p.azp ?? p.client_id) !== config.clientId ||
      typeof p.sub !== 'string' || !p.sub.startsWith('auth0|') || p.sub.length > 255 ||
      !scopes.includes('openid') || !scopes.includes('email')) throw new JournalAuthError();

  // Email status may change after registration. Recheck it server-side so
  // verification works without a new token and the client cannot assert it.
  const unavailable = () => new JournalAuthError('邮箱验证服务暂时不可用，请稍后再试。', 503);
  const response = await fetch(issuer + 'userinfo', {
    headers: {Authorization: auth, Accept: 'application/json'},
    redirect: 'error', signal: AbortSignal.timeout(6000)
  }).catch(() => {throw unavailable()});
  if (response.status === 401 || response.status === 403) throw new JournalAuthError();
  if (!response.ok) throw unavailable();
  const user = await response.json<{sub?:string; email?:string; email_verified?:boolean}>()
    .catch(() => {throw unavailable()});
  if (!user || user.sub !== p.sub || typeof user.email !== 'string' || !user.email) throw new JournalAuthError();
  if (user.email_verified !== true)
    throw new JournalAuthError('请打开验证邮件，确认邮箱后回到这里刷新。', 403);
  // Do not link on email. Keep legacy records intact in a separate identity namespace.
  return {userId: 'auth0:' + config.domain + ':' + p.sub, displayName: user.email};
}
