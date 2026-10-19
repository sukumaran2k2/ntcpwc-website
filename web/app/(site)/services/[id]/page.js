import { notFound } from 'next/navigation';
import ServiceDetail from '@/views/ServiceDetail';
import { getService } from '@/lib/content';
import { pageMetadata } from '@/lib/metadata';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const service = await getService(id);
  return service ? pageMetadata({ ...service.seo, path: `/services/${id}` }) : {};
}

export default async function Page({ params }) {
  const { id } = await params;
  const service = await getService(id);
  if (!service) notFound();
  return <ServiceDetail service={service} />;
}
