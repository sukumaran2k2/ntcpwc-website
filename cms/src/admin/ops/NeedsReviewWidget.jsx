import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { Loader } from '@strapi/design-system';

import { Empty } from '../analytics/charts';
import { reviewLink, timeAgo, useOpsData } from './useOps';

const List = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
`;
const Item = styled.li`
  border-bottom: 1px solid ${({ theme }) => theme.colors.neutral150};
  &:last-child {
    border-bottom: 0;
  }
`;
const ItemLink = styled(Link)`
  display: block;
  padding: 10px 4px;
  text-decoration: none;
  color: ${({ theme }) => theme.colors.neutral800};
  &:hover {
    background: ${({ theme }) => theme.colors.neutral100};
  }
`;
const Title = styled.div`
  font-size: 1.4rem;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;
const Meta = styled.div`
  font-size: 1.2rem;
  color: ${({ theme }) => theme.colors.neutral600};
`;
const More = styled.p`
  font-size: 1.2rem;
  color: ${({ theme }) => theme.colors.neutral600};
  margin: 8px 0 0;
`;

export default function NeedsReviewWidget() {
  const { status, data, error } = useOpsData('/ops/review-queue');

  if (status === 'loading') return <Loader small>Loading…</Loader>;
  if (status === 'error') {
    return <Empty>{error === 'forbidden' ? 'You do not have access to the review queue.' : 'The review queue could not be loaded.'}</Empty>;
  }
  if (!data.items.length) return <Empty>Nothing is waiting for review.</Empty>;

  const shown = data.items.slice(0, 5);
  return (
    <div>
      <List>
        {shown.map((item) => (
          <Item key={`${item.uid}:${item.documentId}`}>
            <ItemLink to={reviewLink(item)}>
              <Title>{item.title}</Title>
              <Meta>
                {item.kind} · {item.updatedBy ? `${item.updatedBy}, ` : ''}
                {timeAgo(item.updatedAt)}
              </Meta>
            </ItemLink>
          </Item>
        ))}
      </List>
      {data.items.length > shown.length && <More>and {data.items.length - shown.length} more</More>}
    </div>
  );
}
