import Navbar from '@/components/Navbar';
import EmailLinkConfirm from '@/components/EmailLinkConfirm';

export const metadata = { title: 'Sign in · OneRail', robots: { index: false } };

export default function EmailLinkPage() {
  return (
    <>
      <Navbar />
      <main id="main" className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-16">
        <EmailLinkConfirm />
      </main>
    </>
  );
}
