import { useState } from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { Layouts, Page, useFetchClient, useNotification } from '@strapi/strapi/admin';
import { Button, Loader } from '@strapi/design-system';

import { Card, CardHint, CardTitle, Empty } from '../analytics/charts';
import { full } from '../analytics/format';
import { reviewLink, timeAgo, useOpsData } from './useOps';

const Stack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;
const Two = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
  gap: 16px;
`;
const Row = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
  margin-top: 14px;
`;
const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  margin-top: 12px;
  font-size: 1.3rem;
  th,
  td {
    text-align: right;
    padding: 8px 10px;
    border-bottom: 1px solid ${({ theme }) => theme.colors.neutral150};
    color: ${({ theme }) => theme.colors.neutral800};
    font-variant-numeric: tabular-nums;
  }
  th {
    font-size: 1.2rem;
    font-weight: 600;
    color: ${({ theme }) => theme.colors.neutral600};
  }
  th:first-child,
  td:first-child {
    text-align: left;
  }
`;
const Queue = styled.ul`
  list-style: none;
  margin: 12px 0 0;
  padding: 0;
`;
const QueueLink = styled(Link)`
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 4px;
  border-bottom: 1px solid ${({ theme }) => theme.colors.neutral150};
  text-decoration: none;
  color: ${({ theme }) => theme.colors.neutral800};
  font-size: 1.3rem;
  &:hover {
    background: ${({ theme }) => theme.colors.neutral100};
  }
  span:last-child {
    color: ${({ theme }) => theme.colors.neutral600};
    white-space: nowrap;
  }
`;
const Roles = styled.dl`
  margin: 12px 0 0;
  font-size: 1.3rem;
  dt {
    font-weight: 600;
    color: ${({ theme }) => theme.colors.neutral800};
    margin-top: 10px;
  }
  dd {
    margin: 2px 0 0;
    color: ${({ theme }) => theme.colors.neutral600};
  }
`;

// Spreadsheet programs run cell text that starts with = + - @ as a formula, so neutralise it.
const csvCell = (value) => {
  const text = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};

function downloadCsv(filename, rows) {
  const header = ['Email', 'Status', 'Source', 'Subscribed at'];
  const lines = [header, ...rows.map((r) => [r.email, r.status, r.source, r.subscribedAt])];
  const blob = new Blob([`﻿${lines.map((l) => l.map(csvCell).join(',')).join('\r\n')}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function RefreshCard() {
  const { post } = useFetchClient();
  const { toggleNotification } = useNotification();
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    setBusy(true);
    try {
      const { data } = await post('/ops/refresh-website');
      toggleNotification({ type: 'success', message: data.message });
    } catch (err) {
      const message = err?.response?.data?.message || err?.message || 'The website could not be refreshed.';
      toggleNotification({ type: 'danger', message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardTitle>Refresh the website</CardTitle>
      <CardHint>Published changes normally appear within seconds. Use this if a page still shows old content.</CardHint>
      <Row>
        <Button onClick={refresh} loading={busy} variant="secondary">
          Refresh website now
        </Button>
      </Row>
    </Card>
  );
}

function SubscribersCard() {
  const { get } = useFetchClient();
  const { toggleNotification } = useNotification();
  const [busy, setBusy] = useState(false);

  const exportCsv = async () => {
    setBusy(true);
    try {
      const { data } = await get('/ops/subscribers');
      if (!data.items.length) {
        toggleNotification({ type: 'info', message: 'There are no subscribers yet.' });
        return;
      }
      downloadCsv(`ntcpwc-subscribers-${new Date().toISOString().slice(0, 10)}.csv`, data.items);
    } catch {
      toggleNotification({ type: 'danger', message: 'Subscribers could not be exported.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardTitle>Newsletter subscribers</CardTitle>
      <CardHint>People who signed up through the website footer. Manage individual entries under Content Manager.</CardHint>
      <Row>
        <Button onClick={exportCsv} loading={busy} variant="secondary">
          Download CSV
        </Button>
      </Row>
    </Card>
  );
}

function QueueCard() {
  const { status, data } = useOpsData('/ops/review-queue');
  return (
    <Card>
      <CardTitle>Waiting for review</CardTitle>
      <CardHint>Drafts that authors have marked as “Pending review”</CardHint>
      {status === 'loading' && <Loader small>Loading…</Loader>}
      {status === 'error' && <Empty>The review queue could not be loaded.</Empty>}
      {status === 'ready' &&
        (data.items.length ? (
          <Queue>
            {data.items.map((item) => (
              <li key={`${item.uid}:${item.documentId}`}>
                <QueueLink to={reviewLink(item)}>
                  <span>
                    {item.title} <small>({item.kind})</small>
                  </span>
                  <span>{timeAgo(item.updatedAt)}</span>
                </QueueLink>
              </li>
            ))}
          </Queue>
        ) : (
          <Empty>Nothing is waiting for review.</Empty>
        ))}
    </Card>
  );
}

function HealthCard() {
  const { status, data } = useOpsData('/ops/content-health');
  return (
    <Card>
      <CardTitle>Content health</CardTitle>
      <CardHint>What is live on the website, and what needs attention</CardHint>
      {status === 'loading' && <Loader small>Loading…</Loader>}
      {status === 'error' && <Empty>Content health could not be loaded.</Empty>}
      {status === 'ready' && (
        <Table>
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
            {data.types.map((t) => (
              <tr key={t.uid}>
                <td>{t.label}</td>
                <td>{full(t.published)}</td>
                <td>{full(t.pendingReview)}</td>
                <td>{full(t.rejected)}</td>
                <td>{t.missingCover === null ? '–' : full(t.missingCover)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </Card>
  );
}

function RolesCard() {
  return (
    <Card>
      <CardTitle>Who can do what</CardTitle>
      <CardHint>Roles are assigned under Settings → Administration Panel → Users</CardHint>
      <Roles>
        <dt>Author</dt>
        <dd>Writes and edits content, then sets Review status to “Pending review”. Cannot publish, unpublish or approve.</dd>
        <dt>Editor (reviewer)</dt>
        <dd>Reviews pending content, approves it and publishes it to the website.</dd>
        <dt>Super Admin</dt>
        <dd>Everything above, plus users, roles, settings and site analytics.</dd>
      </Roles>
    </Card>
  );
}

export default function ToolsPage() {
  return (
    <Page.Main>
      <Page.Title>Website tools</Page.Title>
      <Layouts.Header title="Website tools" subtitle="Review queue, content health and publishing tools for the NTCPWC website" />
      <Layouts.Content>
        <Stack>
          <Two>
            <QueueCard />
            <RolesCard />
          </Two>
          <HealthCard />
          <Two>
            <RefreshCard />
            <SubscribersCard />
          </Two>
        </Stack>
      </Layouts.Content>
    </Page.Main>
  );
}
