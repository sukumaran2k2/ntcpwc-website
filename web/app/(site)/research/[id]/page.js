import { notFound } from 'next/navigation';
import ResearchDetail from '@/views/ResearchDetail';
import { getResearch } from '@/lib/content';
import { pageMetadata } from '@/lib/metadata';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const service = await getResearch(id);
  return service ? pageMetadata({ ...service.seo, path: `/research/${id}` }) : {};
}

export default async function Page({ params }) {
  const { id } = await params;
  const service = await getResearch(id);
  if (!service) notFound();
  return <ResearchDetail service={service} />;
}
