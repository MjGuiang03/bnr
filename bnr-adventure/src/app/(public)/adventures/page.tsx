import type { Metadata } from 'next';
import { getPublicTrips } from '@/backend/data/publicPages';
import ExploreTrips from './ExploreTrips';

// Explore: every open trip, rendered on the server and cached (ISR, ADR-035), so the cards are in the
// first HTML. It is made again at most every 5 minutes, and at once after staff change a trip
// (cached.invalidate drops the 'adventures' tag). Search, filters and pages run in the browser.
export const revalidate = 300;

export const metadata: Metadata = {
  title: 'All expeditions — Biyahe ni Ray',
  description:
    'Find your next journey across the archipelago: summit ascents, subterranean caving, coastal conservation, and sacred ridge walks.',
};

export default async function AdventuresPage() {
  return <ExploreTrips trips={await getPublicTrips()} />;
}
