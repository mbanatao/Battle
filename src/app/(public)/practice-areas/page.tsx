import { redirect } from 'next/navigation';

// The public service presentation now lives at /services using the approved
// service headings. Preserve any existing links by redirecting.
export default function PracticeAreasRedirect() {
  redirect('/services');
}
