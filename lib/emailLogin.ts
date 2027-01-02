import { createHash, createHmac, randomBytes } from 'node:crypto';
import { getSecret, isAuthConfigured, type SessionUser } from './auth';
import { getSql } from './db';
import { withNext } from './safeNext';

/**
 * Sign in with a link sent by email, through Brevo. The link is single use and
 * short-lived, and only its hash is stored, so the table can't be used to sign in.
 */
const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';
const REQUEST_TIMEOUT = 8000;
/** Kept in step with the `interval '15 minutes'` checks below. */
const LINK_MINUTES = 15;
const MAX_PER_EMAIL = 3;
const MAX_PER_IP = 10;

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isEmailLoginConfigured = Boolean(
  isAuthConfigured && process.env.BREVO_API_KEY && process.env.EMAIL_FROM,
);

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

/** Refuses posts from other sites, which could sign someone into the wrong account. */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  try {
    return Boolean(origin) && new URL(origin!).host === request.headers.get('host');
  } catch {
    return false;
  }
}

export type SendResult = 'sent' | 'limited' | 'failed';

export async function sendLoginLink(
  rawEmail: string,
  ip: string,
  origin: string,
  next: string | null = null,
): Promise<SendResult> {
  const sql = getSql();
  const secret = getSecret();
  if (!sql || !secret) return 'failed';

  const email = rawEmail.trim().toLowerCase();
  // Keyed, because plain hashes of IP addresses are easy to reverse.
  const ipHash = createHmac('sha256', secret).update(ip).digest('hex');

  await sql`delete from login_links where created_at < now() - interval '1 day'`;
  const [recent] = (await sql`
    select
      count(*) filter (where email = ${email} and created_at > now() - interval '15 minutes')::int as by_email,
      count(*) filter (where ip_hash = ${ipHash} and created_at > now() - interval '1 hour')::int as by_ip
    from login_links
  `) as { by_email: number; by_ip: number }[];
  if (recent.by_email >= MAX_PER_EMAIL || recent.by_ip >= MAX_PER_IP) return 'limited';

  const token = randomBytes(32).toString('base64url');
  await sql`
    insert into login_links (token_hash, email, ip_hash)
    values (${hashToken(token)}, ${email}, ${ipHash})
  `;

  // After the #, so the token never reaches server logs or analytics.
  const link = `${origin}${withNext('/login/email', next)}#${token}`;
  try {
    const response = await fetch(BREVO_URL, {
      method: 'POST',
      headers: { 'api-key': process.env.BREVO_API_KEY!, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sender: { name: 'OneRail', email: process.env.EMAIL_FROM },
        to: [{ email }],
        subject: 'Your OneRail sign-in link',
        textContent: `Sign in to OneRail:\n${link}\n\nThe link works once, for ${LINK_MINUTES} minutes. If you didn't ask for it, ignore this email.`,
        htmlContent: `<div style="font-family:sans-serif;font-size:16px;line-height:1.5;color:#111">
<p>Use this button to sign in to OneRail.</p>
<p><a href="${link}" style="display:inline-block;padding:12px 20px;border-radius:6px;background:#111;color:#fff;text-decoration:none">Sign in to OneRail</a></p>
<p style="font-size:14px;color:#555">It works once, for ${LINK_MINUTES} minutes. If you didn't ask for it, ignore this email.</p>
</div>`,
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT),
    });
    if (response.ok) return 'sent';
    console.error('Login email failed:', response.status, await response.text());
  } catch (error) {
    console.error('Login email failed:', error);
  }
  return 'failed';
}

/**
 * Looks at a link without using it up. Mail scanners open links on their own,
 * so signing in takes a button press on the page.
 */
export async function peekLoginLink(
  token: string,
): Promise<{ email: string; removesPassword: boolean } | null> {
  const sql = getSql();
  if (!sql) return null;
  const rows = (await sql`
    select l.email, (u.password_hash is not null and u.email_verified_at is null) as removes
    from login_links l left join users u on lower(u.email) = l.email
    where l.token_hash = ${hashToken(token)}
      and l.used_at is null and l.created_at > now() - interval '15 minutes'
  `) as { email: string; removes: boolean | null }[];
  return rows[0] ? { email: rows[0].email, removesPassword: Boolean(rows[0].removes) } : null;
}

/**
 * Uses up a link and returns its account, creating one if needed.
 *
 * The first link proves who owns the address. A password set before that may be
 * someone else's, since sign-up never confirms emails, so it is removed and
 * every older session ends.
 */
export async function redeemLoginLink(token: string): Promise<SessionUser | null> {
  const sql = getSql();
  if (!sql) return null;

  const [link] = (await sql`
    update login_links set used_at = now()
    where token_hash = ${hashToken(token)}
      and used_at is null and created_at > now() - interval '15 minutes'
    returning email
  `) as { email: string }[];
  if (!link) return null;

  const created = (await sql`
    insert into users (email, email_verified_at) values (${link.email}, now())
    on conflict do nothing
    returning id, email
  `) as SessionUser[];
  if (created[0]) return created[0];

  const existing = (await sql`
    update users set
      password_hash = case when email_verified_at is null then null else password_hash end,
      sessions_valid_from = case
        when email_verified_at is null then date_trunc('second', now())
        else sessions_valid_from
      end,
      email_verified_at = coalesce(email_verified_at, now())
    where lower(email) = ${link.email}
    returning id, email
  `) as SessionUser[];
  return existing[0] ?? null;
}
