import { redirect } from 'next/navigation';
import { safeNext } from '@/frontend/lib/safeNext';

// Login is a side panel on the home page. Old /login links (and member-page redirects) open it there.
export default async function LoginRedirect({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  redirect(`/?auth=login${next ? `&next=${encodeURIComponent(next)}` : ''}`);
}
