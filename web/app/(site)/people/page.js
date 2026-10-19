import People from '@/views/People';
import { getPeople } from '@/lib/content';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: "People",
  description: "The dedicated team of researchers, engineers and specialists driving maritime innovation at NTCPWC.",
  path: '/people',
});

export default async function Page() {
  return <People people={await getPeople()} />;
}
