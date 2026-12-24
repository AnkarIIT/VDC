import { Suspense } from 'react';
import { AuthGuard } from '@/components/AuthGuard';
import { ProfilePage } from '@/components/pages/ProfilePage';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <AuthGuard>
        <ProfilePage />
      </AuthGuard>
    </Suspense>
  );
}
