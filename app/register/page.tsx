import { Suspense } from 'react';
import { GuestGuard } from '@/components/AuthGuard';
import { LoginPage } from '@/components/pages/LoginPage';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <GuestGuard>
        <LoginPage initialMode="signup" />
      </GuestGuard>
    </Suspense>
  );
}
