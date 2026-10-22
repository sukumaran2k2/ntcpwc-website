import styled from 'styled-components';
import { Loader } from '@strapi/design-system';

import { Empty, Sparkline } from './charts';
import { compact, full } from './format';
import { useSummary } from './useSummary';

const Numbers = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 12px;
`;
const Label = styled.div`
  font-size: 1.2rem;
  color: ${({ theme }) => theme.colors.neutral600};
`;
const Value = styled.div`
  font-size: 2.4rem;
  font-weight: 600;
  line-height: 1.2;
  color: ${({ theme }) => theme.colors.neutral800};
`;
const Foot = styled.p`
  font-size: 1.2rem;
  color: ${({ theme }) => theme.colors.neutral600};
  margin: 8px 0 0;
`;

export default function VisitsWidget() {
  const { status, data, error } = useSummary(7);

  if (status === 'loading') return <Loader small>Loading…</Loader>;
  if (status === 'error') {
    return (
      <Empty>{error === 'forbidden' ? 'You do not have access to site analytics.' : 'Analytics could not be loaded.'}</Empty>
    );
  }
  if (data.totals.pageviews === 0) {
    return <Empty>No visits yet. They appear once visitors accept analytics cookies on the website.</Empty>;
  }

  return (
    <div>
      <Numbers>
        <div>
          <Label>Visitors</Label>
          <Value>{compact(data.totals.visitors)}</Value>
        </div>
        <div>
          <Label>Page views</Label>
          <Value>{compact(data.totals.pageviews)}</Value>
        </div>
        <div>
          <Label>Active now</Label>
          <Value>{full(data.activeNow)}</Value>
        </div>
      </Numbers>
      <Sparkline data={data.daily} valueKey="pageviews" />
      <Foot>Page views per day, last 7 days</Foot>
    </div>
  );
}
