import { NextResponse } from 'next/server';
import { isSameOrigin, peekLoginLink } from '@/lib/emailLogin';

/** Tells the sign-in page whose link this is, without using it up. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  try {
    const { token } = await request.json();
    const link = typeof token === 'string' ? await peekLoginLink(token) : null;
    return NextResponse.json({ link });
  } catch (error) {
    console.error('Email link error:', error);
    return NextResponse.json({ error: 'Something went wrong. Try again.' }, { status: 500 });
  }
}
