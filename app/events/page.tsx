import { Suspense } from 'react';
import { AuthGuard } from '@/components/AuthGuard';
import { EventsPage } from '@/components/pages/EventsPage';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <AuthGuard>
        <EventsPage />
      </AuthGuard>
    </Suspense>
  );
}
