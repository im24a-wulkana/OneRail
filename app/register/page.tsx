import Navbar from '@/components/Navbar';
import AuthForm from '@/components/AuthForm';
import { isGoogleConfigured } from '@/lib/google';
import { isEmailLoginConfigured } from '@/lib/emailLogin';
import { safeNext } from '@/lib/safeNext';

export const metadata = { title: 'Create account · OneRail' };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;

  return (
    <>
      <Navbar />
      <main id="main" className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-16">
        <AuthForm
          mode="register"
          google={isGoogleConfigured}
          emailLink={isEmailLoginConfigured}
          next={safeNext(next)}
        />
      </main>
    </>
  );
}
