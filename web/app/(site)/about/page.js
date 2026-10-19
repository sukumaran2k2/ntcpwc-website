import About from '@/views/About';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: "About Us",
  description: "National Technology Centre for Ports, Waterways & Coasts — a Centre of Excellence at IIT Madras.",
  path: '/about',
});

export default function Page() {
  return <About />;
}
