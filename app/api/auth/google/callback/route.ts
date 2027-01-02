import { NextResponse, type NextRequest } from 'next/server';
import { createSession } from '@/lib/auth';
import {
  findOrCreateGoogleUser,
  finishGoogleSignIn,
  getGoogleReturn,
  isGoogleConfigured,
  rememberPendingLink,
} from '@/lib/google';
import { withNext } from '@/lib/safeNext';

/** Where Google sends the browser back to. */
export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  const go = (path: string) => NextResponse.redirect(new URL(path, origin));

  if (!isGoogleConfigured) return go('/login?google=failed');
  const next = await getGoogleReturn();
  // Pressing Cancel on Google's page is not an error worth showing.
  if (searchParams.get('error') === 'access_denied') return go(withNext('/login', next));

  try {
    const profile = await finishGoogleSignIn(
      origin,
      searchParams.get('code'),
      searchParams.get('state'),
    );
    const user = await findOrCreateGoogleUser(profile);
    if (!user) {
      await rememberPendingLink(profile);
      return go(withNext('/login', next));
    }
    await createSession(user);
    return go(next ?? '/for-you');
  } catch (error) {
    // Only the reason: the full error can hold the person's email address.
    console.error('Google sign-in error:', error instanceof Error ? error.message : 'unknown');
    return go(withNext('/login?google=failed', next));
  }
}
