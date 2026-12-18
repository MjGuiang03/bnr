import { redirect } from 'next/navigation';

// Payments now live on the merged "Bookings & payments" page. Old links land on the review tab.
export default function AdminPaymentsRedirect() {
  redirect('/admin/bookings?tab=review');
}
