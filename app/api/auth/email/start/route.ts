import { NextResponse, type NextRequest } from 'next/server';
import { EMAIL_RE, isEmailLoginConfigured, isSameOrigin, sendLoginLink } from '@/lib/emailLogin';
import { safeNext } from '@/lib/safeNext';

/** Emails a sign-in link. The answer is the same whether or not an account exists. */
export async function POST(request: NextRequest) {
  if (!isEmailLoginConfigured) {
    return NextResponse.json({ error: 'Email links are not configured.' }, { status: 503 });
  }
  if (!isSameOrigin(request)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  try {
    const body = await request.json();
    const email = typeof body?.email === 'string' ? body.email.trim() : '';
    if (!EMAIL_RE.test(email) || email.length > 254) {
      return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
    }

    const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
    const result = await sendLoginLink(email, ip, request.nextUrl.origin, safeNext(body?.next));
    if (result === 'limited') {
      return NextResponse.json(
        { error: 'Too many links requested. Check your inbox, or try again later.' },
        { status: 429 },
      );
    }
    if (result === 'failed') {
      return NextResponse.json({ error: 'The email could not be sent. Try again.' }, { status: 502 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Email link error:', error);
    return NextResponse.json({ error: 'Something went wrong. Try again.' }, { status: 500 });
  }
}
