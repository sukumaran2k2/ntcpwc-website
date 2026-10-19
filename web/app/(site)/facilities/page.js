import Facilities from '@/views/Facilities';
import { getFacilities } from '@/lib/content';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: "Facilities",
  description: "World-class research infrastructure at IIT Madras — built to solve India's most complex maritime challenges.",
  path: '/facilities',
});

export default async function Page() {
  return <Facilities facilities={await getFacilities()} />;
}
