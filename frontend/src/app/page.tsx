import { redirect } from 'next/navigation';

// "/" has no page of its own – send people to the shipments list
export default function Home() {
  redirect('/shipments');
}
