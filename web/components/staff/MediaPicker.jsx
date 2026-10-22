'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { cms, describeError } from './cmsApi';
import { thumbOf } from './fields';

const PAGE_SIZE = 24;

function mimeFilter(allowedTypes) {
  // Only narrow the library when a single kind is allowed; "files" covers everything else.
  if (!allowedTypes || allowedTypes.length !== 1) return '';
  const only = allowedTypes[0];
  if (only === 'images') return '&filters[$and][1][mime][$startsWith]=image';
  if (only === 'videos') return '&filters[$and][1][mime][$startsWith]=video';
  return '';
}

const acceptOf = (allowedTypes) =>
  !allowedTypes || allowedTypes.includes('files') ? undefined : allowedTypes.map((t) => (t === 'images' ? 'image/*' : t === 'videos' ? 'video/*' : '')).filter(Boolean).join(',');

const isImage = (file) => (file.mime ?? '').startsWith('image/');

// Modal for choosing files from the media library or uploading new ones.
// request = { multiple, allowedTypes, onSelect(files) }
export default function MediaPicker({ request, onClose }) {
  const { multiple, allowedTypes, onSelect } = request;
  const [query, setQuery] = useState('');
  const [files, setFiles] = useState([]);
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(1);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [selected, setSelected] = useState(() => new Map());
  const [uploading, setUploading] = useState(0);
  const [message, setMessage] = useState('');
  const input = useRef(null);

  const load = useCallback(
    async (nextPage, term, replace) => {
      setStatus('loading');
      const nameFilter = term ? `&filters[$and][0][name][$containsi]=${encodeURIComponent(term)}` : '';
      const r = await cms(`upload/files?page=${nextPage}&pageSize=${PAGE_SIZE}&sort=createdAt:DESC${nameFilter}${mimeFilter(allowedTypes)}`);
      if (!r.ok) return setStatus('error');
      setFiles((old) => (replace ? r.data.results : [...old, ...r.data.results]));
      setPage(nextPage);
      setPageCount(r.data.pagination?.pageCount ?? 1);
      setStatus('ready');
    },
    [allowedTypes]
  );

  useEffect(() => {
    const timer = setTimeout(() => load(1, query, true), query ? 300 : 0);
    return () => clearTimeout(timer);
  }, [query, load]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const toggle = (file) =>
    setSelected((old) => {
      const next = new Map(multiple ? old : []);
      if (old.has(file.id)) next.delete(file.id);
      else next.set(file.id, file);
      return next;
    });

  const upload = async (list) => {
    setMessage('');
    for (const file of list) {
      setUploading((n) => n + 1);
      const form = new FormData();
      form.append('files', file, file.name);
      form.append('fileInfo', JSON.stringify({ name: file.name }));
      const r = await cms('upload', { method: 'POST', form });
      setUploading((n) => n - 1);
      if (!r.ok || !Array.isArray(r.data) || !r.data[0]) {
        setMessage(`${file.name}: ${describeError(r).message}`);
        continue;
      }
      const saved = r.data[0];
      setFiles((old) => [saved, ...old]);
      setSelected((old) => {
        const next = new Map(multiple ? old : []);
        next.set(saved.id, saved);
        return next;
      });
    }
  };

  const confirm = () => {
    onSelect([...selected.values()]);
    onClose();
  };

  return (
    <div className="smp-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="smp" role="dialog" aria-modal="true" aria-label="Choose from the media library">
        <header className="smp-head">
          <h2 className="smp-title">Media library</h2>
          <button type="button" className="st-btn st-btn--ghost" onClick={onClose}>Close</button>
        </header>

        <div className="smp-tools">
          <input className="sf-input" type="search" placeholder="Search by file name" aria-label="Search files" value={query} onChange={(e) => setQuery(e.target.value)} autoFocus />
          <input ref={input} type="file" hidden multiple={multiple} accept={acceptOf(allowedTypes)} onChange={(e) => { upload([...e.target.files]); e.target.value = ''; }} />
          <button type="button" className="st-btn" onClick={() => input.current?.click()} disabled={uploading > 0}>
            {uploading ? `Uploading ${uploading}…` : 'Upload new'}
          </button>
        </div>
        {message ? <p className="sf-error smp-message" role="alert">{message}</p> : null}

        <div className="smp-body">
          {status === 'error' ? <p className="st-empty">The library could not be loaded.</p> : null}
          {status !== 'error' && files.length === 0 && status === 'ready' ? <p className="st-empty">No files found. Use “Upload new” to add one.</p> : null}
          <ul className="smp-grid">
            {files.map((file) => {
              const on = selected.has(file.id);
              return (
                <li key={file.id}>
                  <button type="button" className={`smp-item ${on ? 'is-on' : ''}`} aria-pressed={on} onClick={() => toggle(file)} onDoubleClick={() => { if (!multiple) { onSelect([file]); onClose(); } }}>
                    <span className="smp-item__img">
                      {isImage(file) ? <img src={thumbOf(file)} alt="" loading="lazy" /> : <span className="sm-tile__kind">{(file.ext ?? '').replace('.', '').toUpperCase() || 'FILE'}</span>}
                      {on ? <span className="smp-item__check" aria-hidden="true">✓</span> : null}
                    </span>
                    <span className="smp-item__name" title={file.name}>{file.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {status === 'loading' ? <p className="st-empty">Loading…</p> : null}
          {status === 'ready' && page < pageCount ? (
            <div className="smp-more"><button type="button" className="st-btn" onClick={() => load(page + 1, query, false)}>Load more</button></div>
          ) : null}
        </div>

        <footer className="smp-foot">
          <span className="smp-count">{selected.size ? `${selected.size} selected` : multiple ? 'Select one or more files' : 'Select a file'}</span>
          <button type="button" className="st-btn st-btn--primary" disabled={!selected.size} onClick={confirm}>
            {multiple ? 'Add selected' : 'Use this file'}
          </button>
        </footer>
      </div>
    </div>
  );
}
