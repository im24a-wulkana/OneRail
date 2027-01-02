import { NextResponse, type NextRequest } from 'next/server';
import { isGoogleConfigured, startGoogleSignIn } from '@/lib/google';
import { safeNext, withNext } from '@/lib/safeNext';

/** Sends the browser to Google's account picker. */
export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  const next = safeNext(searchParams.get('next'));
  if (!isGoogleConfigured) return NextResponse.redirect(new URL(withNext('/login?google=failed', next), origin));
  return NextResponse.redirect(await startGoogleSignIn(origin, next));
}
