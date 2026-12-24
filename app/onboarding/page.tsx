import { Suspense } from 'react';
import { AuthGuard } from '@/components/AuthGuard';
import { OnboardingPage } from '@/components/pages/OnboardingPage';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <AuthGuard shell={false}>
        <OnboardingPage />
      </AuthGuard>
    </Suspense>
  );
}
