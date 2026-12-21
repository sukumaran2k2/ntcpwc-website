'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStaff } from '@/components/staff/StaffContext';
import { typeKeyOfUid } from '@/lib/staff-cms';
import { compact, countryName, downloadCsv, full, timeAgo } from '@/lib/staff-format';
import { AreaChart, BarList, DailyTable, Segmented, StatTile } from './StaffCharts';

/* ── data loading ─────────────────────────────────────────────────────────── */

// status: loading | ready | forbidden | error. A signed-out answer sends the person back to the login page.
function useStaffData(name, query = '') {
  const router = useRouter();
  const [state, setState] = useState({ status: 'loading', data: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState((s) => (s.data ? s : { status: 'loading', data: null }));
    fetch(`/api/staff/data/${name}${query}`, { cache: 'no-store' })
      .then(async (res) => {
        if (cancelled) return;
        if (res.status === 401) return router.replace('/login');
        if (res.status === 403) return setState({ status: 'forbidden', data: null });
        if (!res.ok) return setState({ status: 'error', data: null });
        setState({ status: 'ready', data: await res.json() });
      })
      .catch(() => !cancelled && setState({ status: 'error', data: null }));
    return () => {
      cancelled = true;
    };
  }, [name, query, version, router]);

  return { ...state, reload: () => setVersion((v) => v + 1) };
}

function Notice({ status, children }) {
  if (status === 'loading') return <p className="st-empty">Loading…</p>;
  if (status === 'forbidden') return <p className="st-empty">Your role does not include this. Ask an administrator to enable it for you.</p>;
  if (status === 'error') return <p className="st-empty">This could not be loaded. Try again in a moment.</p>;
  return children;
}

const Card = ({ title, hint, action, children, className = '' }) => (
  <section className={`st-card ${className}`}>
    <div className="st-card__head">
      <div>
        <h2 className="st-card__title">{title}</h2>
        {hint ? <p className="st-card__hint">{hint}</p> : null}
      </div>
      {action}
    </div>
    {children}
  </section>
);

/* ── Analytics tab ────────────────────────────────────────────────────────── */

const RANGES = [{ value: '7', label: '7 days' }, { value: '30', label: '30 days' }, { value: '90', label: '90 days' }];
const METRICS = [{ value: 'pageviews', label: 'Page views' }, { value: 'visitors', label: 'Visitors' }, { value: 'sessions', label: 'Sessions' }];
const METRIC_LABEL = { pageviews: 'Page views', visitors: 'Visitors', sessions: 'Sessions' };

function AnalyticsTab() {
  const { me } = useStaff();
  const router = useRouter();
  const [days, setDays] = useState('30');
  const [metric, setMetric] = useState('pageviews');
  const [asTable, setAsTable] = useState(false);
  const { status, data, reload } = useStaffData('summary', `?days=${days}`);
  const [resetting, setResetting] = useState(false);
  const [message, setMessage] = useState(null); // { kind: 'ok' | 'error', text }
  const canReset = me.user.roles.includes('Super Admin');

  const share = (rows) => rows.map((r) => ({ label: r.name, value: r.count, valueLabel: `${full(r.count)} · ${r.share}%` }));

  const resetAnalytics = async () => {
    if (!window.confirm('Permanently delete every recorded page view? Visitor counts, charts and tables start again from zero. This cannot be undone.')) return;
    setResetting(true);
    setMessage(null);
    try {
      const res = await fetch('/api/staff/data/reset-analytics', { method: 'POST', cache: 'no-store' });
      if (res.status === 401) return router.replace('/login');
      const body = await res.json().catch(() => ({}));
      if (res.status === 403) setMessage({ kind: 'error', text: 'Your role cannot reset analytics.' });
      else if (res.ok) {
        setMessage({ kind: 'ok', text: body.message || 'Analytics data has been reset.' });
        reload();
      } else {
        setMessage({ kind: 'error', text: body.message || 'Analytics data could not be reset.' });
      }
    } catch {
      setMessage({ kind: 'error', text: 'Analytics data could not be reset.' });
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="st-stack">
      {message && (
        <p className={`st-msg st-msg--${message.kind}`} role="status">{message.text}</p>
      )}
      <div className="st-toolbar">
        <p className="st-note">Visits from people who accepted analytics cookies, so real traffic is higher.</p>
        <Segmented label="Time range" options={RANGES} value={days} onChange={setDays} />
        {canReset && (
          <button type="button" className="st-btn st-btn--danger" onClick={resetAnalytics} disabled={resetting}>
            {resetting ? 'Resetting…' : 'Reset analytics data'}
          </button>
        )}
      </div>
      <Notice status={status}>
        {data && (() => {
          const { totals, previous } = data;
          const vs = `vs previous ${days} days`;
          return (
            <>
              <div className="st-tiles">
                <StatTile label="Visitors" value={compact(totals.visitors)} current={totals.visitors} previous={previous.visitors} previousLabel={vs} />
                <StatTile label="Page views" value={compact(totals.pageviews)} current={totals.pageviews} previous={previous.pageviews} previousLabel={vs} />
                <StatTile label="Sessions" value={compact(totals.sessions)} current={totals.sessions} previous={previous.sessions} previousLabel={vs} />
                <StatTile label="Pages per session" value={totals.pagesPerSession.toFixed(1)} current={totals.pagesPerSession} previous={previous.pagesPerSession} previousLabel={vs} />
                <StatTile label="Bounce rate" value={`${totals.bounceRate}%`} current={totals.bounceRate} previous={previous.bounceRate} previousLabel={vs} upIsGood={false} hint="Sessions with one page" />
                <StatTile label="Active now" value={full(data.activeNow)} hint="Visitors in the last 5 minutes" />
              </div>

              <Card
                title={`${METRIC_LABEL[metric]} per day`}
                hint={`${data.range.from} to ${data.range.to} · ${data.range.timeZone}`}
                action={
                  <div className="st-controls">
                    <Segmented label="Metric" options={METRICS} value={metric} onChange={setMetric} />
                    <Segmented label="View" options={[{ value: 'chart', label: 'Chart' }, { value: 'table', label: 'Table' }]} value={asTable ? 'table' : 'chart'} onChange={(v) => setAsTable(v === 'table')} />
                  </div>
                }
              >
                {totals.pageviews === 0 ? (
                  <p className="st-empty">No visits recorded in this period. Visits appear once visitors accept analytics cookies on the website.</p>
                ) : asTable ? (
                  <DailyTable data={data.daily} />
                ) : (
                  <AreaChart data={data.daily} valueKey={metric} label={METRIC_LABEL[metric]} />
                )}
              </Card>

              <div className="st-pair">
                <Card title="Top pages" hint="Page views, with unique visitors underneath">
                  <BarList
                    rows={data.topPages.map((p) => ({ label: p.title || p.path, sub: `${p.path} · ${full(p.visitors)} ${p.visitors === 1 ? 'visitor' : 'visitors'}`, value: p.views }))}
                    empty="No page views yet."
                  />
                </Card>
                <Card title="Where visitors come from" hint="Sessions by the site they arrived from">
                  <BarList rows={share(data.referrers)} empty="No sessions yet." />
                </Card>
              </div>
              <div className="st-pair st-pair--three">
                <Card title="Devices" hint="Sessions by device type"><BarList rows={share(data.devices)} empty="No sessions yet." /></Card>
                <Card title="Browsers" hint="Sessions by browser"><BarList rows={share(data.browsers)} empty="No sessions yet." /></Card>
                <Card title="Operating systems" hint="Sessions by operating system"><BarList rows={share(data.systems)} empty="No sessions yet." /></Card>
                {data.countries.length > 0 && (
                  <Card title="Countries" hint="Sessions by visitor country">
                    <BarList rows={share(data.countries.map((c) => ({ ...c, name: countryName(c.name) })))} />
                  </Card>
                )}
                {data.cities.length > 0 && (
                  <Card title="Cities" hint="Estimated from IP address (approximate, no IP stored)">
                    <BarList rows={share(data.cities)} />
                  </Card>
                )}
              </div>
            </>
          );
        })()}
      </Notice>
    </div>
  );
}

/* ── Content tab ──────────────────────────────────────────────────────────── */

function ReviewTab() {
  const { go } = useStaff();
  const queue = useStaffData('review-queue');
  const health = useStaffData('content-health');
  const entryUrl = (item) => {
    const key = typeKeyOfUid(item.uid);
    return key ? `/staff/content/${key}/${item.documentId}` : null;
  };

  return (
    <div className="st-stack">
      <Card title="Waiting for review" hint="Drafts that authors have marked as “Pending review”">
        <Notice status={queue.status}>
          {queue.data &&
            (queue.data.items.length ? (
              <ul className="sq-list">
                {queue.data.items.map((item) => {
                  const href = entryUrl(item);
                  const body = (
                    <>
                      <span className="sq-title">
                        {item.title} <small>({item.kind})</small>
                        {item.updatedBy ? <span className="sq-by"> · {item.updatedBy}</span> : null}
                      </span>
                      <span className="sq-when">{timeAgo(item.updatedAt)}</span>
                    </>
                  );
                  return (
                    <li key={`${item.uid}:${item.documentId}`}>
                      {href ? (
                        <a
                          className="sq-item"
                          href={href}
                          onClick={(e) => {
                            if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                            e.preventDefault();
                            go(href);
                          }}
                        >
                          {body}
                        </a>
                      ) : (
                        <div className="sq-item">{body}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="st-empty">Nothing is waiting for review.</p>
            ))}
        </Notice>
      </Card>

      <Card title="Content health" hint="What is live on the website, and what needs attention">
        <Notice status={health.status}>
          {health.data && (
            <div className="st-table-wrap">
              <table className="st-table">
                <thead>
                  <tr>
                    <th scope="col">Content</th>
                    <th scope="col">Published</th>
                    <th scope="col">Pending review</th>
                    <th scope="col">Rejected</th>
                    <th scope="col">No cover image</th>
                  </tr>
                </thead>
                <tbody>
                  {health.data.types.map((t) => (
                    <tr key={t.uid}>
                      <td>{t.label}</td>
                      <td>{full(t.published)}</td>
                      <td>{full(t.pendingReview)}</td>
                      <td>{full(t.rejected)}</td>
                      <td>{t.missingCover === null ? '–' : full(t.missingCover)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Notice>
      </Card>
    </div>
  );
}

/* ── Tools tab ────────────────────────────────────────────────────────────── */

function ToolsTab() {
  const { me } = useStaff();
  const cmsUrl = me.cmsUrl;
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState(null); // { kind: 'ok' | 'error', text }

  const refresh = async () => {
    setRefreshing(true);
    setMessage(null);
    try {
      const res = await fetch('/api/staff/data/refresh-website', { method: 'POST', cache: 'no-store' });
      if (res.status === 401) return router.replace('/login');
      const body = await res.json().catch(() => ({}));
      if (res.status === 403) setMessage({ kind: 'error', text: 'Your role cannot refresh the website.' });
      else setMessage({ kind: res.ok ? 'ok' : 'error', text: body.message || (res.ok ? 'Done.' : 'The website could not be refreshed.') });
    } catch {
      setMessage({ kind: 'error', text: 'The website could not be refreshed.' });
    } finally {
      setRefreshing(false);
    }
  };

  const exportSubscribers = async () => {
    setExporting(true);
    setMessage(null);
    try {
      const res = await fetch('/api/staff/data/subscribers', { cache: 'no-store' });
      if (res.status === 401) return router.replace('/login');
      if (res.status === 403) return setMessage({ kind: 'error', text: 'Your role cannot export subscribers.' });
      if (!res.ok) return setMessage({ kind: 'error', text: 'Subscribers could not be exported.' });
      const { items } = await res.json();
      if (!items.length) return setMessage({ kind: 'ok', text: 'There are no subscribers yet.' });
      downloadCsv(
        `ntcpwc-subscribers-${new Date().toISOString().slice(0, 10)}.csv`,
        ['Email', 'Status', 'Source', 'Subscribed at'],
        items.map((r) => [r.email, r.status, r.source, r.subscribedAt])
      );
    } catch {
      setMessage({ kind: 'error', text: 'Subscribers could not be exported.' });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="st-stack">
      {message && (
        <p className={`st-msg st-msg--${message.kind}`} role="status">{message.text}</p>
      )}
      <div className="st-pair">
        <Card title="Refresh the website" hint="Published changes normally appear within seconds. Use this if a page still shows old content.">
          <button type="button" className="st-btn" onClick={refresh} disabled={refreshing}>{refreshing ? 'Refreshing…' : 'Refresh website now'}</button>
        </Card>
        <Card title="Newsletter subscribers" hint="People who signed up through the website footer.">
          <button type="button" className="st-btn" onClick={exportSubscribers} disabled={exporting}>{exporting ? 'Preparing…' : 'Download CSV'}</button>
        </Card>
      </div>
      {cmsUrl && (
        <Card title="Advanced settings" hint="Everyday editing is done from the sidebar. Users, roles and system settings live in the full Strapi admin.">
          <a className="st-btn" href={`${cmsUrl}/admin`} target="_blank" rel="noopener noreferrer">Open the Strapi admin</a>
        </Card>
      )}
      <Card title="Who can do what" hint="What you see here depends on your role">
        <dl className="st-roles">
          <dt>Author</dt>
          <dd>Writes and edits content, then sets Review status to “Pending review”. Cannot publish or approve.</dd>
          <dt>Editor (reviewer)</dt>
          <dd>Reviews pending content, approves and publishes it, and can see analytics.</dd>
          <dt>Super Admin</dt>
          <dd>Everything, including users, roles, settings and subscriber exports.</dd>
        </dl>
      </Card>
    </div>
  );
}

/* ── Page ─────────────────────────────────────────────────────────────────── */

const TABS = [{ id: 'analytics', label: 'Analytics' }, { id: 'review', label: 'Review' }, { id: 'tools', label: 'Tools' }];

// The dashboard home; the header, sidebar and sign-in check come from StaffShell.
export default function Staff() {
  const [tab, setTab] = useState('analytics');

  return (
    <div className="st-stack">
      <nav className="staff-tabs staff-tabs--inline" aria-label="Dashboard sections">
        {TABS.map((t) => (
          <button key={t.id} type="button" className={`staff-tab ${tab === t.id ? 'is-on' : ''}`} aria-current={tab === t.id ? 'page' : undefined} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </nav>
      {tab === 'analytics' && <AnalyticsTab />}
      {tab === 'review' && <ReviewTab />}
      {tab === 'tools' && <ToolsTab />}
    </div>
  );
}
