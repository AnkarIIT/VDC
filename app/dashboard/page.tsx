import { Suspense } from 'react';
import { AuthGuard } from '@/components/AuthGuard';
import { DashboardPage } from '@/components/pages/DashboardPage';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <AuthGuard>
        <DashboardPage />
      </AuthGuard>
    </Suspense>
  );
}
