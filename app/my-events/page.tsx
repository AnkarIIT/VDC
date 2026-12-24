import { Suspense } from 'react';
import { AuthGuard } from '@/components/AuthGuard';
import { MyEventsPage } from '@/components/pages/MyEventsPage';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <AuthGuard>
        <MyEventsPage />
      </AuthGuard>
    </Suspense>
  );
}
