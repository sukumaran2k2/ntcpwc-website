import { useEffect, useState } from 'react';
import { useFetchClient } from '@strapi/strapi/admin';

// Loads /analytics/summary for the last `days` days. `status` is loading | ready | error;
// `error` is 'forbidden' (no permission) or 'failed'. Bump `reloadToken` to refetch on demand
// (e.g. after resetting analytics data) without waiting for `days` to change.
export function useSummary(days, reloadToken = 0) {
  const { get } = useFetchClient();
  const [state, setState] = useState({ status: 'loading', data: null, error: null });

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, status: s.data ? 'ready' : 'loading', refreshing: true }));
    get('/analytics/summary', { params: { days } })
      .then(({ data }) => {
        if (!cancelled) setState({ status: 'ready', data, error: null, refreshing: false });
      })
      .catch((err) => {
        if (cancelled) return;
        const code = err?.status ?? err?.response?.status;
        setState({ status: 'error', data: null, error: code === 403 ? 'forbidden' : 'failed', refreshing: false });
      });
    return () => {
      cancelled = true;
    };
    // `get` is recreated on every render and must not retrigger the request
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days, reloadToken]);

  return state;
}
