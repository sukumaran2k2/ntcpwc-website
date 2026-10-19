import Gallery from '@/views/Gallery';
import { getGalleryEvents, getGalleryLayout } from '@/lib/content';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: "Gallery",
  description: "Events, inaugurations, visits and milestones — captured from NTCPWC's journey in maritime innovation.",
  path: '/gallery',
});

export default async function Page() {
  const [events, layout] = await Promise.all([getGalleryEvents(), getGalleryLayout()]);
  return <Gallery events={events} layout={layout} />;
}
