import { useState } from 'react';
import styled from 'styled-components';
import { ConfirmDialog, Layouts, Page, useFetchClient, useNotification, useRBAC } from '@strapi/strapi/admin';
import { Button, Dialog, Loader, SingleSelect, SingleSelectOption } from '@strapi/design-system';

import { AreaChart, BarList, Card, CardHint, CardTitle, DailyTable, Empty, Segmented, StatTile } from './charts';
import { compact, full } from './format';
import { useSummary } from './useSummary';

const Stack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;
const Tiles = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 16px;
`;
const Pair = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
  gap: 16px;
`;
const ChartHead = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
`;
const Controls = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;
const Note = styled.p`
  font-size: 1.2rem;
  color: ${({ theme }) => theme.colors.neutral600};
  margin: 0;
`;
const Center = styled.div`
  display: flex;
  justify-content: center;
  padding: 80px 0;
`;
const HeaderActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
`;

const RESET_PERMISSIONS = [{ action: 'plugin::analytics.reset', subject: null }];

// Hidden unless the signed-in user holds "Reset analytics data" (Super Admin by default).
function ResetButton({ onReset }) {
  const { allowedActions } = useRBAC(RESET_PERMISSIONS);
  const { post } = useFetchClient();
  const { toggleNotification } = useNotification();
  const [open, setOpen] = useState(false);

  if (!allowedActions.canReset) return null;

  const reset = async () => {
    try {
      const { data } = await post('/analytics/reset');
      toggleNotification({ type: 'success', message: data.message });
      setOpen(false);
      onReset();
    } catch (err) {
      toggleNotification({
        type: 'danger',
        message: err?.response?.data?.message || 'Analytics data could not be reset.',
      });
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger>
        <Button variant="danger-light">Reset analytics data</Button>
      </Dialog.Trigger>
      <ConfirmDialog onConfirm={reset}>
        This permanently deletes every recorded page view — all visitor counts, charts and tables start again from
        zero. This cannot be undone.
      </ConfirmDialog>
    </Dialog.Root>
  );
}

const RANGES = [
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
];
const METRICS = [
  { value: 'pageviews', label: 'Page views' },
  { value: 'visitors', label: 'Visitors' },
  { value: 'sessions', label: 'Sessions' },
];
const regionNames = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['en'], { type: 'region' }) : null;
const countryName = (code) => {
  try {
    return regionNames?.of(code) || code;
  } catch {
    return code;
  }
};
const METRIC_LABEL ={ pageviews: 'Page views', visitors: 'Visitors', sessions: 'Sessions' };

function Body({ data, days }) {
  const [metric, setMetric] = useState('pageviews');
  const [asTable, setAsTable] = useState(false);
  const { totals, previous } = data;
  const vs = `vs previous ${days} days`;
  const noVisits = totals.pageviews === 0;
  const share = (rows) => rows.map((r) => ({ label: r.name, value: r.count, valueLabel: `${full(r.count)} · ${r.share}%` }));

  return (
    <Stack>
      <Tiles>
        <StatTile label="Visitors" value={compact(totals.visitors)} current={totals.visitors} previous={previous.visitors} previousLabel={vs} />
        <StatTile label="Page views" value={compact(totals.pageviews)} current={totals.pageviews} previous={previous.pageviews} previousLabel={vs} />
        <StatTile label="Sessions" value={compact(totals.sessions)} current={totals.sessions} previous={previous.sessions} previousLabel={vs} />
        <StatTile label="Pages per session" value={totals.pagesPerSession.toFixed(1)} current={totals.pagesPerSession} previous={previous.pagesPerSession} previousLabel={vs} />
        <StatTile label="Bounce rate" value={`${totals.bounceRate}%`} current={totals.bounceRate} previous={previous.bounceRate} previousLabel={vs} upIsGood={false} hint="Sessions with one page" />
        <StatTile label="Active now" value={full(data.activeNow)} hint="Visitors in the last 5 minutes" />
      </Tiles>

      <Card>
        <ChartHead>
          <div>
            <CardTitle>{METRIC_LABEL[metric]} per day</CardTitle>
            <CardHint>
              {data.range.from} to {data.range.to} · {data.range.timeZone}
            </CardHint>
          </div>
          <Controls>
            <Segmented label="Metric" options={METRICS} value={metric} onChange={setMetric} />
            <Segmented
              label="View"
              options={[{ value: 'chart', label: 'Chart' }, { value: 'table', label: 'Table' }]}
              value={asTable ? 'table' : 'chart'}
              onChange={(v) => setAsTable(v === 'table')}
            />
          </Controls>
        </ChartHead>
        {noVisits ? (
          <Empty>
            No visits recorded in this period. Visits appear once visitors accept analytics cookies on the website.
          </Empty>
        ) : asTable ? (
          <DailyTable data={data.daily} />
        ) : (
          <AreaChart data={data.daily} valueKey={metric} label={METRIC_LABEL[metric]} />
        )}
      </Card>

      <Pair>
        <Card>
          <CardTitle>Top pages</CardTitle>
          <CardHint>Page views, with unique visitors underneath</CardHint>
          <BarList
            rows={data.topPages.map((p) => ({
              label: p.title || p.path,
              sub: `${p.path} · ${full(p.visitors)} ${p.visitors === 1 ? 'visitor' : 'visitors'}`,
              value: p.views,
            }))}
            empty="No page views yet."
          />
        </Card>
        <Card>
          <CardTitle>Where visitors come from</CardTitle>
          <CardHint>Sessions by the site they arrived from</CardHint>
          <BarList rows={share(data.referrers)} empty="No sessions yet." />
        </Card>
      </Pair>

      <Pair>
        <Card>
          <CardTitle>Devices</CardTitle>
          <CardHint>Sessions by device type</CardHint>
          <BarList rows={share(data.devices)} empty="No sessions yet." />
        </Card>
        <Card>
          <CardTitle>Browsers</CardTitle>
          <CardHint>Sessions by browser</CardHint>
          <BarList rows={share(data.browsers)} empty="No sessions yet." />
        </Card>
        <Card>
          <CardTitle>Operating systems</CardTitle>
          <CardHint>Sessions by operating system</CardHint>
          <BarList rows={share(data.systems)} empty="No sessions yet." />
        </Card>
        {data.countries.length > 0 && (
          <Card>
            <CardTitle>Countries</CardTitle>
            <CardHint>Sessions by visitor country</CardHint>
            <BarList rows={share(data.countries.map((c) => ({ ...c, name: countryName(c.name) })))} />
          </Card>
        )}
        {data.cities.length > 0 && (
          <Card>
            <CardTitle>Cities</CardTitle>
            <CardHint>Sessions by visitor city, estimated from IP address (approximate, no IP stored)</CardHint>
            <BarList rows={share(data.cities)} />
          </Card>
        )}
      </Pair>

      <Note>
        Counts only visitors who accepted analytics cookies, so real traffic is higher. No IP addresses are stored; page views are
        deleted after a retention period (400 days by default).
        {data.truncated ? ' This period has more page views than can be summarised at once; figures are partial.' : ''}
      </Note>
    </Stack>
  );
}

export default function AnalyticsPage() {
  const [days, setDays] = useState('30');
  const [reloadToken, setReloadToken] = useState(0);
  const { status, data, error } = useSummary(Number(days), reloadToken);

  return (
    <Page.Main>
      <Page.Title>Site analytics</Page.Title>
      <Layouts.Header
        title="Site analytics"
        subtitle="Visits to the NTCPWC website, collected first-party from visitors who accepted analytics cookies"
        primaryAction={
          <HeaderActions>
            <ResetButton onReset={() => setReloadToken((t) => t + 1)} />
            <SingleSelect aria-label="Time range" value={days} onChange={(v) => setDays(String(v))}>
              {RANGES.map((r) => (
                <SingleSelectOption key={r.value} value={r.value}>
                  {r.label}
                </SingleSelectOption>
              ))}
            </SingleSelect>
          </HeaderActions>
        }
      />
      <Layouts.Content>
        {status === 'loading' && (
          <Center>
            <Loader>Loading analytics…</Loader>
          </Center>
        )}
        {status === 'error' && (
          <Card>
            <Empty>
              {error === 'forbidden'
                ? 'You do not have permission to view site analytics. Ask an administrator to enable “View site analytics” for your role.'
                : 'Analytics could not be loaded. Try again in a moment.'}
            </Empty>
          </Card>
        )}
        {status === 'ready' && data && <Body key={days} data={data} days={Number(days)} />}
      </Layouts.Content>
    </Page.Main>
  );
}
