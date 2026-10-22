'use client';

import { TYPES } from '@/lib/staff-cms';
import ContentEditor from './ContentEditor';
import ContentList from './ContentList';

// /staff/content/[type] — a list for collections, the edit form itself for single pages.
export default function ContentRoute({ typeKey }) {
  return TYPES[typeKey].kind === 'single' ? <ContentEditor key={typeKey} typeKey={typeKey} /> : <ContentList key={typeKey} typeKey={typeKey} />;
}
