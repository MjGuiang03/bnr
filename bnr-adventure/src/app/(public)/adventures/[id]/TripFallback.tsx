'use client';

// A trip that is closed for booking or deleted. The server page cannot tell who is looking (it is
// cached for everyone), so the browser asks the RPC with the viewer's session: staff get the trip and
// preview it like an open one, everyone else sees "Expedition not found", as before.
import { AdventureDetailSkeleton } from '@/frontend/components/skeletons/PublicSkeletons';
import { useRpc } from '@/frontend/data/hooks';
import TripDetails, { TripNotFound } from './TripDetails';

export default function TripFallback({ id }: { id: string }) {
  const trip = useRpc('getAdventureById', [id]);
  const videos = useRpc(trip.data ? 'getAllVideos' : null, [
    { placement: 'adventure', adventureId: id, activeOnly: true },
  ]);

  if (trip.isLoading) return <AdventureDetailSkeleton />;
  if (!trip.data) return <TripNotFound />;
  return <TripDetails adventure={trip.data} videos={videos.data ?? []} />;
}
