import { NextResponse } from 'next/server';
import { createSession } from '@/lib/auth';
import { isSameOrigin, redeemLoginLink } from '@/lib/emailLogin';
import { linkPendingGoogle } from '@/lib/google';

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  try {
    const { token } = await request.json();
    const user = typeof token === 'string' ? await redeemLoginLink(token) : null;
    if (!user) {
      return NextResponse.json({ error: 'This link has expired or was already used.' }, { status: 401 });
    }
    await linkPendingGoogle(user);
    await createSession(user);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Email link error:', error);
    return NextResponse.json({ error: 'Something went wrong. Try again.' }, { status: 500 });
  }
}
