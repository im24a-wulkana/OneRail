import { createHash, randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { SignJWT, createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose';
import { getSecret, isAuthConfigured, type SessionUser } from './auth';
import { getSql } from './db';
import { safeNext } from './safeNext';

/**
 * "Continue with Google": OpenID Connect authorization-code flow with PKCE.
 * Google only proves who someone is; the session afterwards is the same cookie
 * that password sign-in uses.
 */
const AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const REQUEST_TIMEOUT = 8000;

const FLOW_COOKIE = 'onerail_google_flow';
const LINK_COOKIE = 'onerail_google_link';
const COOKIE_MINUTES = 10;

export const isGoogleConfigured = Boolean(
  isAuthConfigured && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
);

type GoogleProfile = { googleId: string; email: string };

const random = () => randomBytes(32).toString('base64url');
const callbackUrl = (origin: string) => `${origin}/api/auth/google/callback`;

/**
 * Short-lived signed cookies. The audience is the cookie's own name and no
 * subject is set, so one can't stand in for the other or for a session.
 */
async function setSigned(name: string, payload: JWTPayload): Promise<void> {
  const secret = getSecret();
  if (!secret) throw new Error('AUTH_SECRET is not configured');
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setAudience(name)
    .setExpirationTime(`${COOKIE_MINUTES}m`)
    .sign(secret);
  (await cookies()).set(name, token, {
    httpOnly: true,
    // Lax, not strict: the browser has to send it on the way back from Google.
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: COOKIE_MINUTES * 60,
  });
}

async function readSigned(name: string): Promise<JWTPayload | null> {
  const secret = getSecret();
  const token = (await cookies()).get(name)?.value;
  if (!secret || !token) return null;
  try {
    return (await jwtVerify(token, secret, { audience: name })).payload;
  } catch {
    return null;
  }
}

/** Remembers this attempt in a cookie and returns the Google URL to visit. */
export async function startGoogleSignIn(origin: string, next: string | null = null): Promise<string> {
  const state = random();
  const nonce = random();
  const verifier = random();
  await setSigned(FLOW_COOKIE, { state, nonce, verifier, next });

  const url = new URL(AUTHORIZE_URL);
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: callbackUrl(origin),
    response_type: 'code',
    scope: 'openid email',
    state,
    nonce,
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  }).toString();
  return url.toString();
}

/** The page this attempt should end on. Read it before finishing, which uses the cookie up. */
export async function getGoogleReturn(): Promise<string | null> {
  return safeNext((await readSigned(FLOW_COOKIE))?.next);
}

/** Checks Google's answer. Throws unless it is genuine and for this attempt. */
export async function finishGoogleSignIn(
  origin: string,
  code: string | null,
  state: string | null,
): Promise<GoogleProfile> {
  const flow = await readSigned(FLOW_COOKIE);
  // Single use, whatever happens next.
  (await cookies()).delete(FLOW_COOKIE);
  if (!code || !state || !flow || flow.state !== state) throw new Error('state mismatch');

  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: callbackUrl(origin),
      grant_type: 'authorization_code',
      code_verifier: String(flow.verifier),
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(REQUEST_TIMEOUT),
  });
  if (!response.ok) throw new Error(`token exchange failed: ${response.status}`);

  const { id_token: idToken } = await response.json();
  const { payload } = await jwtVerify(String(idToken), JWKS, {
    issuer: ['https://accounts.google.com', 'accounts.google.com'],
    audience: process.env.GOOGLE_CLIENT_ID!,
    algorithms: ['RS256'],
  });
  if (payload.nonce !== flow.nonce) throw new Error('nonce mismatch');
  if (!payload.sub || typeof payload.email !== 'string' || payload.email_verified !== true) {
    throw new Error('no verified email');
  }
  return { googleId: payload.sub, email: payload.email.trim().toLowerCase() };
}

/**
 * Finds or creates the account for a Google profile.
 *
 * Returns null when the email belongs to an unconfirmed password account. Sign-up
 * never confirms email addresses, so that account may have been made by someone
 * else; joining them automatically would let its creator into this person's
 * account. They are linked only once the password or an email link is used.
 */
export async function findOrCreateGoogleUser(profile: GoogleProfile): Promise<SessionUser | null> {
  const sql = getSql();
  if (!sql) throw new Error('DATABASE_URL is not configured');

  const known = (await sql`
    select id, email from users where google_id = ${profile.googleId} limit 1
  `) as SessionUser[];
  if (known[0]) return known[0];

  const created = (await sql`
    insert into users (email, google_id, email_verified_at)
    values (${profile.email}, ${profile.googleId}, now())
    on conflict do nothing
    returning id, email
  `) as SessionUser[];
  if (created[0]) return created[0];

  // Google and an email link have both proved the address, so it's one person.
  const joined = (await sql`
    update users set google_id = ${profile.googleId}
    where lower(email) = ${profile.email}
      and email_verified_at is not null and google_id is null
    returning id, email
  `) as SessionUser[];
  return joined[0] ?? null;
}

/** Remembers a Google profile that is waiting for its account's password or email link. */
export const rememberPendingLink = (profile: GoogleProfile) => setSigned(LINK_COOKIE, { ...profile });

export async function getPendingLink(): Promise<GoogleProfile | null> {
  const pending = await readSigned(LINK_COOKIE);
  if (typeof pending?.googleId !== 'string' || typeof pending.email !== 'string') return null;
  return { googleId: pending.googleId, email: pending.email };
}

/** Called after a correct password or email link: connects the waiting Google profile. */
export async function linkPendingGoogle(user: SessionUser): Promise<void> {
  const pending = await getPendingLink();
  if (!pending || pending.email !== user.email.toLowerCase()) return;

  const sql = getSql();
  if (!sql) return;
  await sql`
    update users set google_id = ${pending.googleId},
      email_verified_at = coalesce(email_verified_at, now())
    where id = ${user.id} and google_id is null
  `;
  (await cookies()).delete(LINK_COOKIE);
}
