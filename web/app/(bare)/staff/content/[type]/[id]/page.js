import { notFound } from 'next/navigation';
import ContentEditor from '@/components/staff/ContentEditor';
import { TYPES } from '@/lib/staff-cms';

export default async function Page({ params }) {
  const { type, id } = await params;
  if (!Object.hasOwn(TYPES, type) || TYPES[type].kind !== 'collection' || !/^[A-Za-z0-9]+$/.test(id)) notFound();
  return <ContentEditor key={`${type}:${id}`} typeKey={type} documentId={id} />;
}
