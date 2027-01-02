import Navbar from '@/components/Navbar';
import AuthForm from '@/components/AuthForm';
import { getPendingLink, isGoogleConfigured } from '@/lib/google';
import { isEmailLoginConfigured } from '@/lib/emailLogin';
import { safeNext } from '@/lib/safeNext';

export const metadata = { title: 'Sign in · OneRail' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ google?: string | string[]; next?: string | string[] }>;
}) {
  const [{ google, next }, pending] = await Promise.all([searchParams, getPendingLink()]);

  return (
    <>
      <Navbar />
      <main id="main" className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-16">
        <AuthForm
          mode="login"
          google={isGoogleConfigured}
          emailLink={isEmailLoginConfigured}
          googleFailed={google === 'failed'}
          linkEmail={pending?.email}
          next={safeNext(next)}
        />
      </main>
    </>
  );
}
