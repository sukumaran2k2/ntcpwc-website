import { notFound } from 'next/navigation';
import FacilityDetail from '@/views/FacilityDetail';
import { getFacility } from '@/lib/content';
import { pageMetadata } from '@/lib/metadata';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const facility = await getFacility(id);
  return facility ? pageMetadata({ ...facility.seo, path: `/facilities/${id}` }) : {};
}

export default async function Page({ params }) {
  const { id } = await params;
  const facility = await getFacility(id);
  if (!facility) notFound();
  return <FacilityDetail facility={facility} />;
}
