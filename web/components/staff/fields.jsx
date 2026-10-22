'use client';

import { createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import { humanize } from '@/lib/staff-cms';
import { cms } from './cmsApi';

/* ── editor-wide context ──────────────────────────────────────────────────── */

// { components, typeUid, documentId, isNew, openMedia({ multiple, allowedTypes, onSelect }) }
export const EditorContext = createContext(null);
const useEditor = () => useContext(EditorContext);

const HEX_COLOR = '^#[0-9A-Fa-f]{6}$';
const singular = (label) => label.replace(/ies$/i, 'y').replace(/s$/i, '');

let keyCounter = 0;
export const newKey = () => `k${Date.now().toString(36)}${(keyCounter += 1)}`;

// Starting values for a freshly added item of a component.
export function defaultsFor(attributes) {
  const out = {};
  for (const [name, attr] of Object.entries(attributes)) {
    if (name === 'id' || name === 'documentId') continue;
    if (attr.default !== undefined) out[name] = attr.default;
    else if (attr.type === 'boolean') out[name] = false;
  }
  return out;
}

/* ── shared pieces ────────────────────────────────────────────────────────── */

function FieldShell({ id, label, required, hint, error, counter, children, inline }) {
  return (
    <div className={`sf-field ${inline ? 'sf-field--inline' : ''} ${error ? 'has-error' : ''}`}>
      <div className="sf-label-row">
        <label className="sf-label" htmlFor={id}>
          {label}
          {required ? <span className="sf-required" aria-hidden="true"> *</span> : null}
        </label>
        {counter}
      </div>
      {children}
      {hint ? <p className="sf-hint">{hint}</p> : null}
      {error ? <p className="sf-error" role="alert">{error}</p> : null}
    </div>
  );
}

const Counter = ({ value, max }) =>
  max ? <span className={`sf-counter ${(value?.length ?? 0) > max ? 'is-over' : ''}`}>{value?.length ?? 0}/{max}</span> : null;

/* ── simple inputs ────────────────────────────────────────────────────────── */

function TextField({ name, attr, value, onChange, label, hint, error, kind }) {
  const id = useId();
  const long = kind === 'text';
  const Tag = long ? 'textarea' : 'input';
  return (
    <FieldShell id={id} label={label} required={attr.required} hint={hint} error={error} counter={<Counter value={value} max={attr.maxLength} />}>
      <Tag
        id={id}
        name={name}
        className={`sf-input ${long ? 'sf-textarea' : ''}`}
        {...(long ? { rows: 6 } : { type: kind === 'email' ? 'email' : 'text' })}
        value={value ?? ''}
        maxLength={attr.maxLength ? attr.maxLength + 50 : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
    </FieldShell>
  );
}

function ColorField({ name, attr, value, onChange, label, hint, error }) {
  const id = useId();
  const valid = new RegExp(HEX_COLOR).test(value ?? '');
  return (
    <FieldShell id={id} label={label} required={attr.required} hint={hint ?? 'A hex colour such as #0067b8'} error={error}>
      <div className="sf-color">
        <input type="color" className="sf-color__swatch" aria-label={`${label} picker`} value={valid ? value : '#0067b8'} onChange={(e) => onChange(e.target.value)} />
        <input id={id} name={name} className="sf-input" value={value ?? ''} placeholder="#0067b8" onChange={(e) => onChange(e.target.value)} />
      </div>
    </FieldShell>
  );
}

function NumberField({ name, attr, value, onChange, label, hint, error }) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} required={attr.required} hint={hint} error={error}>
      <input id={id} name={name} type="number" className="sf-input" value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))} />
    </FieldShell>
  );
}

function DateField({ name, attr, value, onChange, label, hint, error, kind }) {
  const id = useId();
  const local = kind === 'datetime' && value ? new Date(value).toISOString().slice(0, 16) : value ?? '';
  return (
    <FieldShell id={id} label={label} required={attr.required} hint={hint} error={error}>
      <input
        id={id}
        name={name}
        type={kind === 'datetime' ? 'datetime-local' : kind === 'time' ? 'time' : 'date'}
        className="sf-input"
        value={local}
        onChange={(e) => onChange(e.target.value === '' ? null : kind === 'datetime' ? new Date(e.target.value).toISOString() : e.target.value)}
      />
    </FieldShell>
  );
}

function EnumField({ name, attr, value, onChange, label, hint, error }) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} required={attr.required} hint={hint} error={error}>
      <select id={id} name={name} className="sf-input sf-select" value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? null : e.target.value)}>
        {!attr.required && attr.default === undefined ? <option value="">—</option> : null}
        {attr.enum.map((option) => (
          <option key={option} value={option}>{humanize(option)}</option>
        ))}
      </select>
    </FieldShell>
  );
}

function BooleanField({ name, value, onChange, label, hint, error }) {
  const id = useId();
  return (
    <div className={`sf-field sf-field--bool ${error ? 'has-error' : ''}`}>
      <label className="sf-switch" htmlFor={id}>
        <input id={id} name={name} type="checkbox" role="switch" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
        <span className="sf-switch__track" aria-hidden="true" />
        <span className="sf-label">{label}</span>
      </label>
      {hint ? <p className="sf-hint">{hint}</p> : null}
      {error ? <p className="sf-error" role="alert">{error}</p> : null}
    </div>
  );
}

// Web addresses (slugs) are generated from another field while the entry is new, and stay editable.
function SlugField({ name, attr, value, onChange, label, hint, error, siblings }) {
  const id = useId();
  const { typeUid, documentId, isNew } = useEditor();
  const source = attr.targetField ? siblings?.[attr.targetField] : null;
  const touched = useRef(!isNew || Boolean(value));
  const [busy, setBusy] = useState(false);

  const generate = async (text) => {
    setBusy(true);
    const r = await cms('content-manager/uid/generate', {
      method: 'POST',
      body: { contentTypeUID: typeUid, field: name, data: { [attr.targetField]: text, ...(documentId ? { documentId } : {}) } },
    });
    setBusy(false);
    if (r.ok && typeof r.data?.data === 'string') onChange(r.data.data);
  };

  useEffect(() => {
    if (touched.current || !source) return undefined;
    const timer = setTimeout(() => generate(source), 450);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source]);

  return (
    <FieldShell id={id} label={label} required={attr.required} hint={hint ?? 'Used in the web address. Letters, numbers and dashes only.'} error={error}>
      <div className="sf-slug">
        <input
          id={id}
          name={name}
          className="sf-input"
          value={value ?? ''}
          onChange={(e) => {
            touched.current = true;
            onChange(e.target.value);
          }}
          onBlur={() => value && onChange(value.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-_.~]/g, ''))}
        />
        {attr.targetField ? (
          <button type="button" className="st-btn st-btn--ghost" disabled={!source || busy} onClick={() => { touched.current = false; generate(source); }}>
            {busy ? 'Working…' : 'Generate'}
          </button>
        ) : null}
      </div>
    </FieldShell>
  );
}

/* ── media ────────────────────────────────────────────────────────────────── */

export const thumbOf = (file) => file?.formats?.thumbnail?.url ?? file?.url;
const isImage = (file) => (file?.mime ?? '').startsWith('image/');

export function MediaTile({ file, onRemove, onLeft, onRight }) {
  return (
    <figure className="sm-tile">
      <div className="sm-tile__img">
        {isImage(file) ? <img src={thumbOf(file)} alt={file.alternativeText || ''} loading="lazy" /> : <span className="sm-tile__kind">{(file.ext ?? '').replace('.', '').toUpperCase() || 'FILE'}</span>}
      </div>
      <figcaption className="sm-tile__name" title={file.name}>{file.name}</figcaption>
      <div className="sm-tile__actions">
        {onLeft ? <button type="button" className="sm-mini" onClick={onLeft} aria-label="Move earlier">←</button> : null}
        {onRight ? <button type="button" className="sm-mini" onClick={onRight} aria-label="Move later">→</button> : null}
        <button type="button" className="sm-mini sm-mini--danger" onClick={onRemove} aria-label={`Remove ${file.name}`}>Remove</button>
      </div>
    </figure>
  );
}

function MediaField({ attr, value, onChange, label, hint, error }) {
  const { openMedia } = useEditor();
  const multiple = Boolean(attr.multiple);
  const items = multiple ? value ?? [] : value ? [value] : [];
  const kinds = (attr.allowedTypes ?? ['images', 'files', 'videos']).join(', ');

  const choose = () =>
    openMedia({
      multiple,
      allowedTypes: attr.allowedTypes,
      onSelect: (files) => {
        if (!multiple) return onChange(files[0] ?? null);
        const have = new Set(items.map((f) => f.id));
        onChange([...items, ...files.filter((f) => !have.has(f.id))]);
      },
    });
  const swap = (i, d) => {
    const next = [...items];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };

  return (
    <FieldShell label={label} required={attr.required} hint={hint ?? `Accepts ${kinds}`} error={error}>
      <div className="sm-field">
        {items.length ? (
          <div className="sm-grid">
            {items.map((file, i) => (
              <MediaTile
                key={file.id}
                file={file}
                onRemove={() => onChange(multiple ? items.filter((_, n) => n !== i) : null)}
                onLeft={multiple && i > 0 ? () => swap(i, -1) : undefined}
                onRight={multiple && i < items.length - 1 ? () => swap(i, 1) : undefined}
              />
            ))}
          </div>
        ) : (
          <p className="sm-empty">Nothing chosen yet.</p>
        )}
        <button type="button" className="st-btn" onClick={choose}>{multiple ? 'Add files…' : items.length ? 'Replace…' : 'Choose file…'}</button>
      </div>
    </FieldShell>
  );
}

/* ── nested components ────────────────────────────────────────────────────── */

const hasErrorUnder = (errors, path) => Object.keys(errors).some((k) => k === path || k.startsWith(`${path}.`));

function summaryOf(item, comp) {
  const media = comp.fields.find((f) => comp.attributes[f].type === 'media' && !comp.attributes[f].multiple && item[f]);
  const textField = comp.fields.find((f) => ['string', 'text'].includes(comp.attributes[f].type) && String(item[f] ?? '').trim());
  const text = textField ? String(item[textField]).replace(/\s+/g, ' ').trim() : '';
  return { text: text.length > 70 ? `${text.slice(0, 70)}…` : text, media: media ? item[media] : null };
}

function SingleComponent({ name, attr, value, onChange, label, error, path, errors }) {
  const { components } = useEditor();
  const comp = components[attr.component];
  const [open, setOpen] = useState(Boolean(value) && !['seo'].includes(name));
  if (!comp) return null;

  return (
    <section className={`sc-group ${hasErrorUnder(errors, path) ? 'has-error' : ''}`}>
      <div className="sc-group__head">
        <button type="button" className="sc-group__toggle" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <span className="sc-chevron" aria-hidden="true">{open ? '▾' : '▸'}</span>
          <span className="sf-label">{label}</span>
          {!value ? <span className="sc-group__empty">not set</span> : null}
        </button>
        {value ? <button type="button" className="sm-mini sm-mini--danger" onClick={() => onChange(null)}>Clear</button> : null}
      </div>
      {error ? <p className="sf-error" role="alert">{error}</p> : null}
      {open && (
        <div className="sc-group__body">
          <FieldList comp={comp} values={value ?? {}} onChange={(next) => onChange({ ...(value ?? defaultsFor(comp.attributes)), ...next })} path={path} errors={errors} />
        </div>
      )}
    </section>
  );
}

function RepeatableItem({ item, index, count, comp, open, onToggle, onChange, onRemove, onMove, path, errors }) {
  const { text, media } = summaryOf(item, comp);
  const bad = hasErrorUnder(errors, path);
  return (
    <li className={`sr-item ${bad ? 'has-error' : ''}`}>
      <div className="sr-item__head">
        <button type="button" className="sr-item__toggle" onClick={onToggle} aria-expanded={open}>
          <span className="sc-chevron" aria-hidden="true">{open ? '▾' : '▸'}</span>
          {media && isImage(media) ? <img className="sr-item__thumb" src={thumbOf(media)} alt="" /> : null}
          <span className="sr-item__num">{index + 1}</span>
          <span className="sr-item__text">{text || <em>Untitled</em>}</span>
          {bad ? <span className="sr-item__flag">needs attention</span> : null}
        </button>
        <div className="sr-item__tools">
          <button type="button" className="sm-mini" disabled={index === 0} onClick={() => onMove(-1)} aria-label="Move up">↑</button>
          <button type="button" className="sm-mini" disabled={index === count - 1} onClick={() => onMove(1)} aria-label="Move down">↓</button>
          <button type="button" className="sm-mini sm-mini--danger" onClick={onRemove}>Remove</button>
        </div>
      </div>
      {open && (
        <div className="sr-item__body">
          <FieldList comp={comp} values={item} onChange={(next) => onChange({ ...item, ...next })} path={path} errors={errors} />
        </div>
      )}
    </li>
  );
}

function RepeatableComponent({ name, attr, value, onChange, label, hint, error, path, errors }) {
  const { components, openMedia } = useEditor();
  const comp = components[attr.component];
  const items = Array.isArray(value) ? value : [];
  const [opened, setOpened] = useState(() => new Set(items.length <= 3 ? items.map((_, i) => i) : []));
  const keys = useRef(new Map());

  // A stable React key per item, so reordering moves the right form.
  const keyOf = (item) => {
    if (item.__key) return item.__key;
    const id = item.id ?? null;
    const known = id === null ? null : keys.current.get(id);
    if (known) return known;
    const k = newKey();
    if (id !== null) keys.current.set(id, k);
    return k;
  };
  if (!comp) return null;

  const mediaFields = comp.fields.filter((f) => comp.attributes[f].type === 'media' && !comp.attributes[f].multiple);
  const bulkField = mediaFields.length === 1 ? mediaFields[0] : null;
  const itemLabel = singular(label).toLowerCase();

  const commit = (list) => onChange(list);
  const add = (initial = {}) => {
    commit([...items, { ...defaultsFor(comp.attributes), ...initial, __key: newKey() }]);
    setOpened((s) => new Set(s).add(items.length));
  };
  const move = (i, d) => {
    const next = [...items];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    commit(next);
    setOpened((s) => {
      const out = new Set();
      s.forEach((n) => out.add(n === i ? i + d : n === i + d ? i : n));
      return out;
    });
  };
  const addMedia = () =>
    openMedia({
      multiple: true,
      allowedTypes: comp.attributes[bulkField].allowedTypes,
      onSelect: (files) => commit([...items, ...files.map((file) => ({ ...defaultsFor(comp.attributes), [bulkField]: file, __key: newKey() }))]),
    });

  return (
    <section className={`sr-group ${hasErrorUnder(errors, path) ? 'has-error' : ''}`}>
      <div className="sr-group__head">
        <div>
          <span className="sf-label">{label}</span>
          <span className="sr-group__count">{items.length}</span>
        </div>
        {items.length > 3 ? (
          <button type="button" className="sm-mini" onClick={() => setOpened((s) => (s.size ? new Set() : new Set(items.map((_, i) => i))))}>
            {opened.size ? 'Collapse all' : 'Expand all'}
          </button>
        ) : null}
      </div>
      {hint ? <p className="sf-hint">{hint}</p> : null}
      {error ? <p className="sf-error" role="alert">{error}</p> : null}
      {items.length ? (
        <ol className="sr-list">
          {items.map((item, i) => (
            <RepeatableItem
              key={keyOf(item)}
              item={item}
              index={i}
              count={items.length}
              comp={comp}
              open={opened.has(i)}
              onToggle={() => setOpened((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n; })}
              onChange={(next) => commit(items.map((it, n) => (n === i ? { ...next, __key: keyOf(it) } : it)))}
              onRemove={() => {
                commit(items.filter((_, n) => n !== i));
                setOpened((s) => new Set([...s].filter((n) => n !== i).map((n) => (n > i ? n - 1 : n))));
              }}
              onMove={(d) => move(i, d)}
              path={`${path}.${i}`}
              errors={errors}
            />
          ))}
        </ol>
      ) : (
        <p className="sm-empty">No {label.toLowerCase()} yet.</p>
      )}
      <div className="sr-group__add">
        <button type="button" className="st-btn" onClick={() => add()}>+ Add {itemLabel}</button>
        {bulkField ? <button type="button" className="st-btn st-btn--ghost" onClick={addMedia}>+ Add several files…</button> : null}
      </div>
    </section>
  );
}

/* ── field dispatch ───────────────────────────────────────────────────────── */

function Field({ name, attr, meta, value, onChange, path, errors, siblings }) {
  const dotted = path ? `${path}.${name}` : name;
  const label = humanize(name);
  const hint = meta?.edit?.description || undefined;
  const common = { name, attr, value, onChange, label, hint, error: errors[dotted] };

  switch (attr.type) {
    case 'string':
      return attr.regex === HEX_COLOR ? <ColorField {...common} /> : <TextField {...common} kind="string" />;
    case 'email':
      return <TextField {...common} kind="email" />;
    case 'text':
    case 'richtext':
      return <TextField {...common} kind="text" />;
    case 'uid':
      return <SlugField {...common} siblings={siblings} />;
    case 'enumeration':
      return <EnumField {...common} />;
    case 'boolean':
      return <BooleanField {...common} />;
    case 'integer':
    case 'biginteger':
    case 'float':
    case 'decimal':
      return <NumberField {...common} />;
    case 'date':
    case 'datetime':
    case 'time':
      return <DateField {...common} kind={attr.type} />;
    case 'media':
      return <MediaField {...common} />;
    case 'component':
      return attr.repeatable ? (
        <RepeatableComponent {...common} path={dotted} errors={errors} />
      ) : (
        <SingleComponent {...common} path={dotted} errors={errors} />
      );
    default:
      return null;
  }
}

// The fields of a content type or component, in Strapi's configured order. `comp` = { attributes, fields, metadatas }.
export function FieldList({ comp, values, onChange, path = '', errors, skip = [] }) {
  return (
    <div className="sf-list">
      {comp.fields
        .filter((name) => !skip.includes(name))
        .map((name) => (
          <Field
            key={name}
            name={name}
            attr={comp.attributes[name]}
            meta={comp.metadatas?.[name]}
            value={values[name]}
            onChange={(next) => onChange({ [name]: next })}
            path={path}
            errors={errors}
            siblings={values}
          />
        ))}
    </div>
  );
}
