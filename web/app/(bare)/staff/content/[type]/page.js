import { notFound } from 'next/navigation';
import ContentRoute from '@/components/staff/ContentRoute';
import { TYPES } from '@/lib/staff-cms';

export default async function Page({ params }) {
  const { type } = await params;
  if (!Object.hasOwn(TYPES, type)) notFound();
  return <ContentRoute typeKey={type} />;
}
