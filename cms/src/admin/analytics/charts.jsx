import { useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { ArrowDown, ArrowUp } from '@strapi/icons';

import { change, compact, full, longDate, niceMax, shortDate } from './format';
import { useChartTheme } from './theme';

/* ── Layout helpers ───────────────────────────────────────────────────────── */

export const Card = styled.section`
  background: ${({ theme }) => theme.colors.neutral0};
  border-radius: ${({ theme }) => theme.borderRadius};
  box-shadow: ${({ theme }) => theme.shadows.tableShadow};
  padding: 20px 24px 24px;
  min-width: 0;
`;

export const CardTitle = styled.h2`
  font-size: 1.4rem;
  font-weight: 600;
  line-height: 1.3;
  color: ${({ theme }) => theme.colors.neutral800};
  margin: 0;
`;

export const CardHint = styled.p`
  font-size: 1.2rem;
  color: ${({ theme }) => theme.colors.neutral600};
  margin: 2px 0 0;
`;

export const Empty = styled.p`
  font-size: 1.3rem;
  color: ${({ theme }) => theme.colors.neutral600};
  padding: 28px 0;
  text-align: center;
  margin: 0;
`;

/* ── Stat tile ────────────────────────────────────────────────────────────── */

const Tile = styled.div`
  background: ${({ theme }) => theme.colors.neutral0};
  border-radius: ${({ theme }) => theme.borderRadius};
  box-shadow: ${({ theme }) => theme.shadows.tableShadow};
  padding: 16px 20px;
  min-width: 0;
`;
const TileLabel = styled.div`
  font-size: 1.2rem;
  color: ${({ theme }) => theme.colors.neutral600};
`;
const TileValue = styled.div`
  font-size: 2.8rem;
  font-weight: 600;
  line-height: 1.15;
  margin-top: 4px;
  color: ${({ theme }) => theme.colors.neutral800};
`;
const TileDelta = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 4px;
  font-size: 1.2rem;
  color: ${({ theme }) => theme.colors.neutral600};
  min-height: 1.8rem;
`;

// `upIsGood={false}` for metrics like bounce rate, where an increase is the bad direction.
export function StatTile({ label, value, current, previous, previousLabel, upIsGood = true, hint }) {
  const t = useChartTheme();
  const pct = current === undefined ? null : change(current, previous);
  const good = pct === null || pct === 0 ? null : pct > 0 === upIsGood;
  const Icon = pct > 0 ? ArrowUp : ArrowDown;
  return (
    <Tile>
      <TileLabel>{label}</TileLabel>
      <TileValue>{value}</TileValue>
      <TileDelta>
        {pct === null ? (
          <span>{hint ?? ' '}</span>
        ) : pct === 0 ? (
          <span>No change {previousLabel}</span>
        ) : (
          <>
            <Icon width={12} height={12} fill={good ? t.good : t.critical} aria-hidden="true" />
            <span>
              {pct > 0 ? '+' : ''}
              {pct}% {previousLabel}
            </span>
          </>
        )}
      </TileDelta>
    </Tile>
  );
}

/* ── Area chart with crosshair + tooltip ──────────────────────────────────── */

const ChartBox = styled.div`
  position: relative;
  width: 100%;
`;

const Tooltip = styled.div`
  position: absolute;
  z-index: 2;
  pointer-events: none;
  min-width: 140px;
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 1.2rem;
  line-height: 1.5;
  background: ${({ theme }) => theme.colors.neutral0};
  color: ${({ theme }) => theme.colors.neutral800};
  border: 1px solid ${({ theme }) => theme.colors.neutral200};
  box-shadow: ${({ theme }) => theme.shadows.filterShadow};
  transform: translateY(-50%);
`;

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
  const t = useChartTheme();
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
  const area = `${line} L${x(data.length - 1).toFixed(1)},${(pad.t + h).toFixed(1)} L${x(0).toFixed(1)},${(pad.t + h).toFixed(1)} Z`;
  const yTicks = [0, 1, 2, 3, 4].map((n) => (max / 4) * n);

  const labelCount = Math.min(data.length, width < 480 ? 4 : 7);
  const xTicks = [...new Set(Array.from({ length: labelCount }, (_, n) => Math.round((n * (data.length - 1)) / Math.max(1, labelCount - 1))))];

  const onMove = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const i = data.length < 2 ? 0 : Math.round(((px - pad.l) / w) * (data.length - 1));
    setHover(Math.min(data.length - 1, Math.max(0, i)));
  };

  const last = data.length - 1;
  const hovered = hover === null ? null : data[hover];
  const tipOnLeft = hover !== null && x(hover) > width * 0.62;

  return (
    <ChartBox ref={boxRef}>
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
            <line x1={pad.l} x2={pad.l + w} y1={y(tick)} y2={y(tick)} stroke={t.grid} strokeWidth="1" />
            <text x={pad.l - 8} y={y(tick)} textAnchor="end" dominantBaseline="middle" fontSize="11" fill={t.muted}>
              {compact(tick)}
            </text>
          </g>
        ))}

        {xTicks.map((i, n) => (
          <text
            key={i}
            x={x(i)}
            y={height - 8}
            fontSize="11"
            fill={t.muted}
            textAnchor={n === 0 && xTicks.length > 1 ? 'start' : n === xTicks.length - 1 && xTicks.length > 1 ? 'end' : 'middle'}
          >
            {shortDate(data[i].date)}
          </text>
        ))}

        {data.length > 1 && <path d={area} fill={t.series} fillOpacity="0.1" />}
        {data.length > 1 && (
          <path d={line} fill="none" stroke={t.series} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        )}

        {hover !== null && (
          <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + h} stroke={t.muted} strokeWidth="1" />
        )}

        {/* end-point marker, plus the hovered point, each with a 2px surface ring */}
        <circle cx={x(last)} cy={y(values[last] ?? 0)} r="4" fill={t.series} stroke={t.surface} strokeWidth="2" />
        {hover !== null && hover !== last && (
          <circle cx={x(hover)} cy={y(values[hover])} r="4" fill={t.series} stroke={t.surface} strokeWidth="2" />
        )}

        {/* generous invisible hit area so hovering never needs pixel precision */}
        <rect x={pad.l} y={pad.t} width={w} height={h} fill="transparent" />
      </svg>

      {hovered && (
        <Tooltip
          style={{
            top: y(hovered[valueKey]),
            left: tipOnLeft ? undefined : x(hover) + 14,
            right: tipOnLeft ? width - x(hover) + 14 : undefined,
          }}
        >
          <div style={{ fontWeight: 600 }}>{longDate(hovered.date)}</div>
          <div>
            {label}: <strong>{full(hovered[valueKey])}</strong>
          </div>
        </Tooltip>
      )}
    </ChartBox>
  );
}

/* ── Sparkline (widget) ───────────────────────────────────────────────────── */

export function Sparkline({ data, valueKey, height = 44 }) {
  const t = useChartTheme();
  const ref = useRef(null);
  const width = useWidth(ref, 240);
  const max = Math.max(1, ...data.map((d) => d[valueKey]));
  const x = (i) => 6 + (data.length < 2 ? (width - 12) / 2 : (i / (data.length - 1)) * (width - 12));
  const y = (v) => 6 + (height - 12) - (v / max) * (height - 12);
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d[valueKey]).toFixed(1)}`).join(' ');
  const last = data.length - 1;
  return (
    <div ref={ref} style={{ width: '100%' }}>
      <svg width={width} height={height} role="img" aria-label="Page views over the last days" style={{ display: 'block' }}>
        {data.length > 1 && (
          <>
            <path d={`${line} L${x(last)},${height - 6} L${x(0)},${height - 6} Z`} fill={t.series} fillOpacity="0.1" />
            <path d={line} fill="none" stroke={t.series} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          </>
        )}
        <circle cx={x(last)} cy={y(data[last][valueKey])} r="4" fill={t.series} stroke={t.surface} strokeWidth="2" />
      </svg>
    </div>
  );
}

/* ── Horizontal bar list ──────────────────────────────────────────────────── */

const Rows = styled.ul`
  list-style: none;
  margin: 12px 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
`;
const Row = styled.li`
  display: grid;
  grid-template-columns: minmax(0, 42%) minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  font-size: 1.3rem;
`;
const RowLabel = styled.div`
  min-width: 0;
  color: ${({ theme }) => theme.colors.neutral800};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;
const RowSub = styled.div`
  font-size: 1.1rem;
  color: ${({ theme }) => theme.colors.neutral600};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;
const BarArea = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
`;
const Bar = styled.div`
  height: 10px;
  min-width: 2px;
  border-radius: 0 4px 4px 0; /* square at the baseline, rounded at the data end */
  transition: opacity 0.12s;
  ${Row}:hover & { opacity: 0.75; }
`;
const RowValue = styled.span`
  flex-shrink: 0;
  font-size: 1.2rem;
  color: ${({ theme }) => theme.colors.neutral800};
  font-variant-numeric: tabular-nums;
`;

// rows: [{ label, sub?, value, valueLabel? }]
export function BarList({ rows, empty = 'Nothing to show yet.' }) {
  const t = useChartTheme();
  if (!rows.length) return <Empty>{empty}</Empty>;
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <Rows>
      {rows.map((r) => (
        <Row key={r.label} title={`${r.label}: ${r.valueLabel ?? full(r.value)}`}>
          <div style={{ minWidth: 0 }}>
            <RowLabel>{r.label}</RowLabel>
            {r.sub ? <RowSub>{r.sub}</RowSub> : null}
          </div>
          <BarArea>
            <Bar style={{ width: `${Math.max(1, (r.value / max) * 78)}%`, background: t.series }} />
            <RowValue>{r.valueLabel ?? full(r.value)}</RowValue>
          </BarArea>
        </Row>
      ))}
    </Rows>
  );
}

/* ── Table view (accessible alternative to the chart) ─────────────────────── */

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 1.3rem;
  th,
  td {
    text-align: right;
    padding: 8px 12px;
    border-bottom: 1px solid ${({ theme }) => theme.colors.neutral150};
    color: ${({ theme }) => theme.colors.neutral800};
    font-variant-numeric: tabular-nums;
  }
  th {
    color: ${({ theme }) => theme.colors.neutral600};
    font-weight: 600;
    font-size: 1.2rem;
  }
  th:first-child,
  td:first-child {
    text-align: left;
  }
`;

export function DailyTable({ data }) {
  const rows = [...data].reverse();
  return (
    <div style={{ maxHeight: 320, overflow: 'auto' }}>
      <Table>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Page views</th>
            <th scope="col">Visitors</th>
            <th scope="col">Sessions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((d) => (
            <tr key={d.date}>
              <td>{longDate(d.date)}</td>
              <td>{full(d.pageviews)}</td>
              <td>{full(d.visitors)}</td>
              <td>{full(d.sessions)}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

/* ── Small segmented control ──────────────────────────────────────────────── */

const Segments = styled.div`
  display: inline-flex;
  border: 1px solid ${({ theme }) => theme.colors.neutral200};
  border-radius: ${({ theme }) => theme.borderRadius};
  overflow: hidden;
`;
const Segment = styled.button`
  border: 0;
  padding: 6px 12px;
  font-size: 1.2rem;
  font-weight: 600;
  cursor: pointer;
  background: ${({ theme, $on }) => ($on ? theme.colors.primary100 : theme.colors.neutral0)};
  color: ${({ theme, $on }) => ($on ? theme.colors.primary700 : theme.colors.neutral600)};
  & + & {
    border-left: 1px solid ${({ theme }) => theme.colors.neutral200};
  }
  &:hover {
    background: ${({ theme }) => theme.colors.neutral100};
  }
  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary600};
    outline-offset: -2px;
  }
`;

export function Segmented({ options, value, onChange, label }) {
  return (
    <Segments role="group" aria-label={label}>
      {options.map((o) => (
        <Segment key={o.value} type="button" $on={o.value === value} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </Segment>
      ))}
    </Segments>
  );
}
