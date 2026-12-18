import { redirect } from 'next/navigation';

// Booking now happens in a modal on the adventure page. Old /book links land there with it open.
export default async function BookingRedirect({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/adventures/${id}?book=1`);
}
