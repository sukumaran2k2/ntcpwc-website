'use client';

import { useEffect, useState } from 'react';
import { TYPES, humanize } from '@/lib/staff-cms';
import { timeAgo } from '@/lib/staff-format';
import { cms } from './cmsApi';
import { ReviewChip, StatusChip } from './ContentEditor';
import { useStaff } from './StaffContext';
import { useSchema } from './useSchema';

const PAGE_SIZE = 20;

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'live', label: 'Live on website' },
  { id: 'pending_review', label: 'Pending review', review: true },
  { id: 'rejected', label: 'Sent back', review: true },
];

function cell(value, attr) {
  if (value === null || value === undefined || value === '') return '–';
  if (attr?.type === 'enumeration') return humanize(value);
  if (attr?.type === 'date' || attr?.type === 'datetime') return new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  return String(value);
}

function SortHeader({ field, label, sort, onSort, className }) {
  const on = sort.by === field;
  return (
    <th scope="col" className={className} aria-sort={on ? (sort.order === 'ASC' ? 'ascending' : 'descending') : 'none'}>
      <button type="button" className="sl-sort" onClick={() => onSort(field)}>
        {label}
        <span aria-hidden="true">{on ? (sort.order === 'ASC' ? ' ↑' : ' ↓') : ''}</span>
      </button>
    </th>
  );
}

export default function ContentList({ typeKey }) {
  const type = TYPES[typeKey];
  const { me, go } = useStaff();
  const can = me.can?.[type.uid] ?? {};
  const { status: schemaStatus, schema } = useSchema(type.uid);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [term, setTerm] = useState('');
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState(null); // { by, order }, defaults to Strapi's configured sort
  const [state, setState] = useState({ status: 'loading', rows: [], pagination: null });

  useEffect(() => {
    const timer = setTimeout(() => { setTerm(search.trim()); setPage(1); }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const effectiveSort = sort ?? (schema ? { by: schema.settings.defaultSortBy || 'updatedAt', order: schema.settings.defaultSortOrder || 'DESC' } : null);

  useEffect(() => {
    if (schemaStatus !== 'ready') return undefined;
    let cancelled = false;
    setState((s) => ({ ...s, status: 'loading' }));
    const parts = [`page=${page}`, `pageSize=${PAGE_SIZE}`, `sort=${effectiveSort.by}:${effectiveSort.order}`];
    if (term) parts.push(`_q=${encodeURIComponent(term)}`);
    if (filter === 'live') parts.push('status=published');
    if (filter === 'pending_review' || filter === 'rejected') parts.push(`filters[$and][0][reviewStatus][$eq]=${filter}`);
    cms(`content-manager/collection-types/${type.uid}?${parts.join('&')}`).then((r) => {
      if (cancelled) return;
      if (!r.ok) return setState({ status: r.status === 403 ? 'denied' : 'error', rows: [], pagination: null });
      setState({ status: 'ready', rows: r.data.results, pagination: r.data.pagination });
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schemaStatus, type.uid, page, term, filter, effectiveSort?.by, effectiveSort?.order]);

  if (schemaStatus === 'error') return <p className="st-empty st-empty--page">This could not be loaded. <button type="button" className="st-link" onClick={() => window.location.reload()}>Try again</button></p>;
  if (schemaStatus === 'loading') return <p className="st-empty st-empty--page">Loading…</p>;
  if (!can.read || state.status === 'denied') return <p className="st-empty st-empty--page">Your role does not include access to {type.label.toLowerCase()}.</p>;

  const main = schema.settings.mainField;
  const hasReview = Boolean(schema.attributes.reviewStatus);
  const filters = FILTERS.filter((f) => !f.review || hasReview);
  const columns = (type.columns ?? []).filter((c) => schema.attributes[c]);
  const onSort = (field) => setSort((s) => {
    const cur = s ?? effectiveSort;
    return { by: field, order: cur.by === field && cur.order === 'ASC' ? 'DESC' : 'ASC' };
  });
  const open = (row) => `/staff/content/${typeKey}/${row.documentId}`;
  const link = (row) => (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    go(open(row));
  };
  const { pagination } = state;

  return (
    <div className="sl">
      <div className="sl-head">
        <div>
          <h1 className="se-title">{type.label}</h1>
          {pagination ? <p className="st-card__hint">{pagination.total} {pagination.total === 1 ? 'entry' : 'entries'}</p> : null}
        </div>
        {can.create && !type.noCreate ? (
          <a className="st-btn st-btn--primary" href={`/staff/content/${typeKey}/new`} onClick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go(`/staff/content/${typeKey}/new`); }}>
            + New {type.singular}
          </a>
        ) : null}
      </div>

      <div className="sl-tools">
        <input className="sf-input sl-search" type="search" placeholder={`Search ${type.label.toLowerCase()}`} aria-label={`Search ${type.label}`} value={search} onChange={(e) => setSearch(e.target.value)} />
        {filters.length > 1 && (
          <div className="st-seg" role="group" aria-label="Filter">
            {filters.map((f) => (
              <button key={f.id} type="button" className={`st-seg__btn ${filter === f.id ? 'is-on' : ''}`} aria-pressed={filter === f.id} onClick={() => { setFilter(f.id); setPage(1); }}>
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="st-card sl-card">
        {state.status === 'error' ? <p className="st-empty">The list could not be loaded.</p> : null}
        {state.status === 'ready' && state.rows.length === 0 ? <p className="st-empty">{term || filter !== 'all' ? 'Nothing matches that.' : `No ${type.label.toLowerCase()} yet.`}</p> : null}
        {state.rows.length > 0 && (
          <div className="st-table-wrap sl-wrap">
            <table className="st-table sl-table">
              <thead>
                <tr>
                  <SortHeader field={main} label="Name" sort={effectiveSort} onSort={onSort} className="sl-left" />
                  {columns.map((c) => <SortHeader key={c} field={c} label={humanize(c)} sort={effectiveSort} onSort={onSort} className="sl-left" />)}
                  {hasReview && <th scope="col" className="sl-left">Review</th>}
                  <th scope="col" className="sl-left">Status</th>
                  <SortHeader field="updatedAt" label="Updated" sort={effectiveSort} onSort={onSort} className="sl-left" />
                </tr>
              </thead>
              <tbody className={state.status === 'loading' ? 'is-loading' : ''}>
                {state.rows.map((row) => (
                  <tr key={row.documentId}>
                    <td className="sl-left sl-name"><a href={open(row)} onClick={link(row)}>{row[main] || <em>Untitled</em>}</a></td>
                    {columns.map((c) => <td key={c} className="sl-left">{cell(row[c], schema.attributes[c])}</td>)}
                    {hasReview && <td className="sl-left"><ReviewChip value={row.reviewStatus} /></td>}
                    <td className="sl-left"><StatusChip status={row.status} /></td>
                    <td className="sl-left sl-when">{timeAgo(row.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {state.status === 'loading' && state.rows.length === 0 ? <p className="st-empty">Loading…</p> : null}
      </div>

      {pagination && pagination.pageCount > 1 && (
        <div className="sl-pager">
          <button type="button" className="st-btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>← Previous</button>
          <span>Page {pagination.page} of {pagination.pageCount}</span>
          <button type="button" className="st-btn" disabled={page >= pagination.pageCount} onClick={() => setPage((p) => p + 1)}>Next →</button>
        </div>
      )}
    </div>
  );
}
