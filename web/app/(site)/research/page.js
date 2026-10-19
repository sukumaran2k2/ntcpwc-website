import Research from '@/views/Research';
import { getResearchList } from '@/lib/content';
import { pageMetadata } from '@/lib/metadata';

export const metadata = pageMetadata({
  title: "Research",
  description: "Research at NTCPWC, IIT Madras — numerical modelling, inlet dynamics, inland waterways, hydrodynamics and maintenance dredging studies.",
  path: '/research',
});

export default async function Page() {
  return <Research services={await getResearchList()} />;
}
