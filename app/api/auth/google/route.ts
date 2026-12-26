import { NextResponse, type NextRequest } from 'next/server';
import { isGoogleConfigured, startGoogleSignIn } from '@/lib/google';

/** Sends the browser to Google's account picker. */
export async function GET(request: NextRequest) {
  const { origin } = request.nextUrl;
  if (!isGoogleConfigured) return NextResponse.redirect(new URL('/login?google=failed', origin));
  return NextResponse.redirect(await startGoogleSignIn(origin));
}
