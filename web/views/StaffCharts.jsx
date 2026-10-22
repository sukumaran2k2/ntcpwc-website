'use client';

import { useEffect, useRef, useState } from 'react';
import { change, compact, full, longDate, niceMax, shortDate } from '@/lib/staff-format';

/* ── Stat tile ────────────────────────────────────────────────────────────── */

// `upIsGood={false}` for metrics like bounce rate, where an increase is the bad direction.
export function StatTile({ label, value, current, previous, previousLabel, upIsGood = true, hint }) {
  const pct = current === undefined ? null : change(current, previous);
  const good = pct === null || pct === 0 ? null : pct > 0 === upIsGood;
  return (
    <div className="st-tile">
      <div className="st-tile__label">{label}</div>
      <div className="st-tile__value">{value}</div>
      <div className="st-tile__delta">
        {pct === null ? (
          <span>{hint ?? ' '}</span>
        ) : pct === 0 ? (
          <span>No change {previousLabel}</span>
        ) : (
          <>
            <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" className={good ? 'st-up-good' : 'st-up-bad'}>
              <path d={pct > 0 ? 'M6 1.5l4.5 6h-9z' : 'M6 10.5l-4.5-6h9z'} fill="currentColor" />
            </svg>
            <span>
              {pct > 0 ? '+' : ''}
              {pct}% {previousLabel}
            </span>
          </>
        )}
      </div>
    </div>
  );
}

/* ── Area chart with crosshair + tooltip ──────────────────────────────────── */

function useWidth(ref, fallback = 640) {
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(240, Math.floor(entry.contentRect.width))));
    ro.observe(el);
    setWidth(Math.max(240, Math.floor(el.getBoundingClientRect().width)) || fallback);
    return () => ro.disconnect();
  }, [ref, fallback]);
  return width;
}

export function AreaChart({ data, valueKey, label, height = 240 }) {
  const boxRef = useRef(null);
  const width = useWidth(boxRef);
  const [hover, setHover] = useState(null);

  const pad = { l: 44, r: 20, t: 14, b: 28 };
  const w = width - pad.l - pad.r;
  const h = height - pad.t - pad.b;
  const values = data.map((d) => d[valueKey]);
  const max = niceMax(Math.max(0, ...values));
  const x = (i) => pad.l + (data.length < 2 ? w / 2 : (i / (data.length - 1)) * w);
  const y = (v) => pad.t + h - (v / max) * h;

  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d[valueKey]).toFixed(1)}`).join(' ');
  const base = (pad.t + h).toFixed(1);
  const area = `${line} L${x(data.length - 1).toFixed(1)},${base} L${x(0).toFixed(1)},${base} Z`;
  const yTicks = [0, 1, 2, 3, 4].map((n) => (max / 4) * n);

  const labelCount = Math.min(data.length, width < 480 ? 4 : 7);
  const xTicks = [...new Set(Array.from({ length: labelCount }, (_, n) => Math.round((n * (data.length - 1)) / Math.max(1, labelCount - 1))))];

  const onMove = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const i = data.length < 2 ? 0 : Math.round(((event.clientX - rect.left - pad.l) / w) * (data.length - 1));
    setHover(Math.min(data.length - 1, Math.max(0, i)));
  };

  const last = data.length - 1;
  const hovered = hover === null ? null : data[hover];
  const tipOnLeft = hover !== null && x(hover) > width * 0.62;

  return (
    <div className="sc-box" ref={boxRef}>
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={`${label} per day, ${data[0]?.date ?? ''} to ${data[last]?.date ?? ''}`}
        onMouseMove={onMove}
        onMouseLeave={() => setHover(null)}
        style={{ display: 'block', overflow: 'visible' }}
      >
        {yTicks.map((tick) => (
          <g key={tick}>
            <line className="sc-grid" x1={pad.l} x2={pad.l + w} y1={y(tick)} y2={y(tick)} />
            <text className="sc-tick" x={pad.l - 8} y={y(tick)} textAnchor="end" dominantBaseline="middle">
              {compact(tick)}
            </text>
          </g>
        ))}
        {xTicks.map((i, n) => (
          <text
            key={i}
            className="sc-tick"
            x={x(i)}
            y={height - 8}
            textAnchor={n === 0 && xTicks.length > 1 ? 'start' : n === xTicks.length - 1 && xTicks.length > 1 ? 'end' : 'middle'}
          >
            {shortDate(data[i].date)}
          </text>
        ))}

        {data.length > 1 && <path className="sc-area" d={area} />}
        {data.length > 1 && <path className="sc-line" d={line} />}
        {hover !== null && <line className="sc-cross" x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + h} />}

        <circle className="sc-dot" cx={x(last)} cy={y(values[last] ?? 0)} r="4" />
        {hover !== null && hover !== last && <circle className="sc-dot" cx={x(hover)} cy={y(values[hover])} r="4" />}

        <rect x={pad.l} y={pad.t} width={w} height={h} fill="transparent" />
      </svg>

      {hovered && (
        <div
          className="sc-tip"
          style={{
            top: y(hovered[valueKey]),
            left: tipOnLeft ? undefined : x(hover) + 14,
            right: tipOnLeft ? width - x(hover) + 14 : undefined,
          }}
        >
          <div className="sc-tip__date">{longDate(hovered.date)}</div>
          <div>
            {label}: <strong>{full(hovered[valueKey])}</strong>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Horizontal bar list ──────────────────────────────────────────────────── */

// rows: [{ label, sub?, value, valueLabel? }]
export function BarList({ rows, empty = 'Nothing to show yet.' }) {
  if (!rows.length) return <p className="st-empty">{empty}</p>;
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="sb-rows">
      {rows.map((r) => (
        <li key={r.label} className="sb-row" title={`${r.label}: ${r.valueLabel ?? full(r.value)}`}>
          <div className="sb-row__text">
            <div className="sb-row__label">{r.label}</div>
            {r.sub ? <div className="sb-row__sub">{r.sub}</div> : null}
          </div>
          <div className="sb-row__bar">
            <span className="sb-bar" style={{ '--p': Math.max(0.01, r.value / max) }} />
            <span className="sb-row__value">{r.valueLabel ?? full(r.value)}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ── Table view (accessible alternative to the chart) ─────────────────────── */

export function DailyTable({ data }) {
  return (
    <div className="st-table-wrap">
      <table className="st-table">
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Page views</th>
            <th scope="col">Visitors</th>
            <th scope="col">Sessions</th>
          </tr>
        </thead>
        <tbody>
          {[...data].reverse().map((d) => (
            <tr key={d.date}>
              <td>{longDate(d.date)}</td>
              <td>{full(d.pageviews)}</td>
              <td>{full(d.visitors)}</td>
              <td>{full(d.sessions)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ── Segmented control ────────────────────────────────────────────────────── */

export function Segmented({ options, value, onChange, label }) {
  return (
    <div className="st-seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" className={`st-seg__btn ${o.value === value ? 'is-on' : ''}`} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
