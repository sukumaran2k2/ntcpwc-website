import Services from '@/views/Services';
import { getServices } from '@/lib/content';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: "Services",
  description: "Comprehensive technical services for India's ports, waterways and coastal infrastructure — backed by IIT Madras research.",
  path: '/services',
});

export default async function Page() {
  return <Services services={await getServices()} />;
}
