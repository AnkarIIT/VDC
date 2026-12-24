import { Suspense } from 'react';
import { AuthGuard } from '@/components/AuthGuard';
import { EventDetailPage } from '@/components/pages/EventDetailPage';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let eventId = id;
  try {
    eventId = decodeURIComponent(id);
  } catch {
    // Keep the raw segment when it is not valid percent-encoding.
  }
  return (
    <Suspense fallback={null}>
      <AuthGuard>
        <EventDetailPage eventId={eventId} />
      </AuthGuard>
    </Suspense>
  );
}
