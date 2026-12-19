import { redirect } from 'next/navigation';
import { safeNext } from '@/frontend/lib/safeNext';

// Sign-up is a side panel on the home page. Old /register links open it there.
export default async function RegisterRedirect({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  redirect(`/?auth=signup${next ? `&next=${encodeURIComponent(next)}` : ''}`);
}
