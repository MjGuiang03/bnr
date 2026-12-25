import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getBookableDepartures, getPublicTrips, getTripPage, getTripVideos } from '@/backend/data/publicPages';
import TripDetails from './TripDetails';
import TripFallback from './TripFallback';

// A trip's page, rendered on the server and cached (ISR, ADR-035): the trip, its videos and its
// departures are in the first HTML. Open trips are made at build time; one added later is made on its
// first visit. Each is made again at most every 5 minutes, and at once after staff change the trip, a
// video or a departure (cached.invalidate drops the 'adventures', 'videos' or 'departures' tag).
export const revalidate = 300;

type Props = { params: Promise<{ id: string }> };

/** Trip ids have this shape (v.id in src/shared/validation); anything else is not a trip. */
const isTripId = (id: string) => id.length <= 100 && /^[A-Za-z0-9_-]+$/.test(id);

const tripPage = (id: string) => (isTripId(id) ? getTripPage(id) : Promise.resolve({ kind: 'missing' } as const));

export async function generateStaticParams() {
  return (await getPublicTrips()).map((trip) => ({ id: trip.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await tripPage((await params).id);
  if (page.kind !== 'open') return { title: 'Expedition not found — Biyahe ni Ray', robots: { index: false } };

  const { trip } = page;
  const summary = trip.description.replace(/\s+/g, ' ').trim();
  const description = summary.length > 160 ? `${summary.slice(0, 157).trimEnd()}…` : summary;
  // Link previews need a full address; uploads and photo links already are.
  const image = /^https?:\/\//.test(trip.imageUrl) ? [{ url: trip.imageUrl, alt: trip.title }] : undefined;
  return {
    title: `${trip.title} — Biyahe ni Ray`,
    description,
    openGraph: { type: 'website', siteName: 'Biyahe ni Ray', title: trip.title, description, images: image },
    twitter: { card: image ? 'summary_large_image' : 'summary', title: trip.title, description, images: image },
  };
}

export default async function AdventureDetailPage({ params }: Props) {
  const { id } = await params;
  const page = await tripPage(id);
  if (page.kind === 'missing') notFound();
  // Closed or deleted: only staff may see it, and this page is the same for everyone.
  if (page.kind === 'hidden') return <TripFallback id={id} />;

  const [videos, departures] = await Promise.all([getTripVideos(id), getBookableDepartures(id)]);
  return <TripDetails adventure={page.trip} videos={videos} departures={departures} />;
}
