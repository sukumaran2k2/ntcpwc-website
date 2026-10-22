'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { TYPES, humanize } from '@/lib/staff-cms';
import { timeAgo } from '@/lib/staff-format';
import { cms, describeError } from './cmsApi';
import { EditorContext, FieldList, defaultsFor } from './fields';
import MediaPicker from './MediaPicker';
import { useStaff } from './StaffContext';
import { useSchema } from './useSchema';

const SYSTEM_STATUS = {
  draft: { label: 'Draft', note: 'Not on the website yet.' },
  published: { label: 'Published', note: 'Live on the website.' },
  modified: { label: 'Published, with changes', note: 'The website still shows the last published version.' },
};

export function StatusChip({ status }) {
  const s = SYSTEM_STATUS[status] ?? SYSTEM_STATUS.draft;
  return <span className={`st-chip st-chip--${status ?? 'draft'}`}>{s.label}</span>;
}

export function ReviewChip({ value }) {
  if (!value) return null;
  return <span className={`st-chip st-chip--review-${value}`}>{humanize(value)}</span>;
}

// Removes editor-only bookkeeping and returns only the fields Strapi should receive.
function toPayload(value, attributes, fields) {
  const clean = (v, attr) => {
    if (attr?.type !== 'component' || v === null || v === undefined) return v;
    const strip = (item) => {
      const { __key, ...rest } = item;
      return rest;
    };
    return Array.isArray(v) ? v.map(strip) : strip(v);
  };
  const payload = {};
  for (const name of fields) if (name in value) payload[name] = clean(value[name], attributes[name]);
  return payload;
}

const SIDE_FIELDS = ['reviewStatus', 'reviewNote'];

export default function ContentEditor({ typeKey, documentId }) {
  const type = TYPES[typeKey];
  const router = useRouter();
  const { me, go, setDirty } = useStaff();
  const can = me.can?.[type.uid] ?? {};
  const single = type.kind === 'single';
  const isNew = !single && documentId === 'new';
  const { status: schemaStatus, schema } = useSchema(type.uid);

  const [load, setLoad] = useState('loading'); // loading | ready | error | denied
  const [entry, setEntry] = useState(null);
  const [value, setValue] = useState({});
  const [original, setOriginal] = useState('');
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(null); // { kind: 'ok' | 'error', text }
  const [busy, setBusy] = useState(null);
  const [mediaRequest, setMediaRequest] = useState(null);

  const entryPath = single ? `content-manager/single-types/${type.uid}` : `content-manager/collection-types/${type.uid}/${documentId}`;
  const writable = isNew ? can.create : can.update;

  const adopt = useCallback((data, sch) => {
    setEntry(data);
    setValue(data);
    setOriginal(JSON.stringify(toPayload(data, sch.attributes, sch.fields)));
  }, []);

  // Load the entry once the field definitions are known.
  useEffect(() => {
    if (schemaStatus !== 'ready') return undefined;
    let cancelled = false;
    (async () => {
      if (isNew) {
        const start = defaultsFor(schema.attributes);
        setEntry(null);
        setValue(start);
        setOriginal(JSON.stringify(toPayload(start, schema.attributes, schema.fields)));
        return setLoad('ready');
      }
      const r = await cms(entryPath);
      if (cancelled) return;
      if (r.ok) {
        adopt(r.data.data, schema);
        return setLoad('ready');
      }
      if (r.status === 404 && single) {
        const start = defaultsFor(schema.attributes);
        setValue(start);
        setOriginal(JSON.stringify(toPayload(start, schema.attributes, schema.fields)));
        return setLoad('ready');
      }
      setLoad(r.status === 403 ? 'denied' : 'error');
    })();
    return () => {
      cancelled = true;
    };
  }, [schemaStatus, schema, entryPath, isNew, single, adopt]);

  const payload = useMemo(() => (schema ? toPayload(value, schema.attributes, schema.fields) : {}), [value, schema]);
  const dirty = load === 'ready' && JSON.stringify(payload) !== original;
  useEffect(() => {
    setDirty(dirty);
    return () => setDirty(false);
  }, [dirty, setDirty]);

  const hasReview = Boolean(schema?.attributes.reviewStatus);
  const status = entry?.status ?? 'draft';
  const title = schema ? value[schema.settings.mainField] || (isNew ? `New ${type.singular}` : type.label) : type.label;

  const patch = (partial) => {
    setValue((v) => ({ ...v, ...partial }));
    if (Object.keys(errors).length) setErrors({});
  };

  /* ── actions ── */

  const fail = (r) => {
    const { message, fields } = describeError(r);
    setErrors(fields);
    setNotice({ kind: 'error', text: message });
    return false;
  };

  // Saves the draft. Returns the saved entry (or null on failure).
  const save = async (overrides = {}) => {
    const next = { ...value, ...overrides };
    // Authors cannot approve; changing something that was approved sends it back to the reviewers.
    if (hasReview && !can.publish && next.reviewStatus === 'approved') next.reviewStatus = 'pending_review';
    const body = toPayload(next, schema.attributes, schema.fields);
    const r = isNew ? await cms(`content-manager/collection-types/${type.uid}`, { method: 'POST', body }) : await cms(entryPath, { method: 'PUT', body });
    if (!r.ok) return fail(r) && null;
    setErrors({});
    return r.data.data;
  };

  const refresh = async (id = documentId) => {
    const path = single ? entryPath : `content-manager/collection-types/${type.uid}/${id}`;
    const r = await cms(path);
    if (r.ok) adopt(r.data.data, schema);
    return r.ok;
  };

  const afterCreate = (created) => {
    setDirty(false);
    router.replace(`/staff/content/${typeKey}/${created.documentId}`);
  };

  const run = (name, fn) => async () => {
    if (busy) return;
    setBusy(name);
    setNotice(null);
    try {
      await fn();
    } catch {
      setNotice({ kind: 'error', text: 'Something went wrong. Please try again.' });
    }
    setBusy(null);
  };

  const saveDraft = run('save', async () => {
    const saved = await save();
    if (!saved) return;
    if (isNew) return afterCreate(saved);
    await refresh(saved.documentId);
    setNotice({ kind: 'ok', text: 'Saved as a draft.' });
  });

  const submitForReview = run('review', async () => {
    const saved = await save({ reviewStatus: 'pending_review' });
    if (!saved) return;
    if (isNew) return afterCreate(saved);
    await refresh(saved.documentId);
    setNotice({ kind: 'ok', text: 'Sent for review. A reviewer will publish it.' });
  });

  const publish = run('publish', async () => {
    const saved = await save(hasReview ? { reviewStatus: 'approved' } : {});
    if (!saved) return;
    const id = saved.documentId ?? documentId;
    const actionPath = single ? `${entryPath}/actions/publish` : `content-manager/collection-types/${type.uid}/${id}/actions/publish`;
    const r = await cms(actionPath, { method: 'POST', body: {} });
    if (!r.ok) {
      await refresh(id);
      return fail(r);
    }
    if (isNew) return afterCreate(saved);
    await refresh(id);
    setNotice({ kind: 'ok', text: 'Published. The website updates within a few seconds.' });
  });

  const reject = run('reject', async () => {
    const note = window.prompt('Why is this being sent back? This note is shown to the author (optional).', value.reviewNote ?? '');
    if (note === null) return;
    const saved = await save({ reviewStatus: 'rejected', reviewNote: note });
    if (!saved) return;
    await refresh(saved.documentId);
    setNotice({ kind: 'ok', text: 'Sent back to the author.' });
  });

  const simpleAction = (name, verb, confirmText, doneText) =>
    run(name, async () => {
      if (confirmText && !window.confirm(confirmText)) return;
      const actionPath = single ? `${entryPath}/actions/${verb}` : `content-manager/collection-types/${type.uid}/${entry.documentId}/actions/${verb}`;
      const r = await cms(actionPath, { method: 'POST', body: {} });
      if (!r.ok) return fail(r);
      await refresh(entry.documentId);
      setNotice({ kind: 'ok', text: doneText });
    });

  const unpublish = simpleAction('unpublish', 'unpublish', 'Take this off the website? It stays here as a draft.', 'Unpublished. It is no longer on the website.');
  const discard = simpleAction('discard', 'discard', 'Throw away your draft changes and go back to the published version?', 'Changes discarded.');

  const remove = run('delete', async () => {
    if (!window.confirm(`Delete this ${type.singular}? This cannot be undone.`)) return;
    const r = await cms(entryPath, { method: 'DELETE' });
    if (!r.ok) return fail(r);
    setDirty(false);
    router.replace(`/staff/content/${typeKey}`);
  });

  /* ── render ── */

  if (schemaStatus === 'error' || load === 'error') return <p className="st-empty st-empty--page">This could not be loaded. <button type="button" className="st-link" onClick={() => window.location.reload()}>Try again</button></p>;
  if (load === 'denied') return <p className="st-empty st-empty--page">Your role does not include access to {type.label.toLowerCase()}.</p>;
  if (schemaStatus === 'loading' || load === 'loading') return <p className="st-empty st-empty--page">Loading…</p>;

  const mainFields = schema.fields.filter((f) => !SIDE_FIELDS.includes(f));
  const sideFields = schema.fields.filter((f) => SIDE_FIELDS.includes(f));
  const ctx = {
    components: schema.components,
    typeUid: type.uid,
    documentId: entry?.documentId,
    isNew,
    openMedia: setMediaRequest,
  };
  const previewable = type.preview && value.slug && !isNew;
  const reviewValue = value.reviewStatus;

  return (
    <EditorContext.Provider value={ctx}>
      <div className="se">
        <div className="se-top">
          {!single && (
            <a href={`/staff/content/${typeKey}`} className="se-back" onClick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go(`/staff/content/${typeKey}`); }}>
              ← {type.label}
            </a>
          )}
          <h1 className="se-title">{title}</h1>
          <div className="se-chips">
            {!isNew && <StatusChip status={status} />}
            {hasReview && <ReviewChip value={reviewValue} />}
            {dirty && <span className="st-chip st-chip--dirty">Unsaved changes</span>}
          </div>
        </div>

        {notice && <p className={`st-msg st-msg--${notice.kind}`} role={notice.kind === 'error' ? 'alert' : 'status'}>{notice.text}</p>}
        {!writable && <p className="st-msg">You can view this {type.singular} but your role cannot change it.</p>}

        <div className="se-layout">
          <fieldset className="se-main" disabled={!writable || Boolean(busy)}>
            <FieldList comp={{ attributes: schema.attributes, fields: mainFields, metadatas: schema.metadatas }} values={value} onChange={patch} errors={errors} />
          </fieldset>

          <aside className="se-side">
            <section className="st-card se-card">
              <h2 className="st-card__title">Publishing</h2>
              <p className="st-card__hint">{isNew ? 'Not saved yet.' : SYSTEM_STATUS[status]?.note}</p>
              {entry?.updatedAt && !isNew ? (
                <p className="se-meta">
                  Last saved {timeAgo(entry.updatedAt)}
                  {entry.updatedBy ? ` by ${[entry.updatedBy.firstname, entry.updatedBy.lastname].filter(Boolean).join(' ')}` : ''}
                </p>
              ) : null}

              <div className="se-actions">
                {writable && (
                  <button type="button" className={`st-btn ${can.publish ? '' : 'st-btn--primary'}`} onClick={saveDraft} disabled={Boolean(busy) || (!dirty && !isNew)}>
                    {busy === 'save' ? 'Saving…' : 'Save draft'}
                  </button>
                )}
                {writable && hasReview && !can.publish && reviewValue !== 'pending_review' && (
                  <button type="button" className="st-btn st-btn--primary" onClick={submitForReview} disabled={Boolean(busy)}>
                    {busy === 'review' ? 'Sending…' : 'Submit for review'}
                  </button>
                )}
                {can.publish && writable && (
                  <button type="button" className="st-btn st-btn--primary" onClick={publish} disabled={Boolean(busy)}>
                    {busy === 'publish' ? 'Publishing…' : hasReview ? 'Approve & publish' : status === 'published' ? 'Publish changes' : 'Publish'}
                  </button>
                )}
                {can.publish && hasReview && reviewValue === 'pending_review' && !isNew && (
                  <button type="button" className="st-btn" onClick={reject} disabled={Boolean(busy)}>Send back…</button>
                )}
                {previewable && (
                  <a className="st-btn st-btn--ghost" href={`/api/staff/preview?type=${type.preview}&slug=${encodeURIComponent(value.slug)}`} target="_blank" rel="noopener noreferrer">
                    Preview draft ↗
                  </a>
                )}
                {dirty && !isNew && (
                  <button type="button" className="st-btn st-btn--ghost" onClick={() => { setValue(entry); setErrors({}); }}>Undo my edits</button>
                )}
              </div>

              {!isNew && (
                <div className="se-more">
                  {can.publish && status === 'modified' && <button type="button" className="se-linkbtn" onClick={discard}>Discard draft changes</button>}
                  {can.publish && (status === 'published' || status === 'modified') && <button type="button" className="se-linkbtn" onClick={unpublish}>Unpublish</button>}
                  {can.delete && !single && <button type="button" className="se-linkbtn se-linkbtn--danger" onClick={remove}>Delete {type.singular}</button>}
                </div>
              )}
            </section>

            {sideFields.length > 0 && (
              <section className="st-card se-card">
                <h2 className="st-card__title">Review</h2>
                <p className="st-card__hint">
                  {can.publish ? 'Approving publishes the entry.' : 'Authors submit work for review; a reviewer approves and publishes it.'}
                </p>
                <fieldset className="se-review" disabled={!writable || Boolean(busy) || (!can.publish && reviewValue === 'approved')}>
                  <FieldList comp={{ attributes: schema.attributes, fields: sideFields, metadatas: schema.metadatas }} values={value} onChange={patch} errors={errors} />
                </fieldset>
              </section>
            )}
          </aside>
        </div>
      </div>
      {mediaRequest && <MediaPicker request={mediaRequest} onClose={() => setMediaRequest(null)} />}
    </EditorContext.Provider>
  );
}
