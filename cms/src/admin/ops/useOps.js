import { useEffect, useState } from 'react';
import { useFetchClient } from '@strapi/strapi/admin';

// GET helper for the ops plugin. `status`: loading | ready | error; `error`: 'forbidden' | 'failed'.
export function useOpsData(path) {
  const { get } = useFetchClient();
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    get(path)
      .then(({ data }) => !cancelled && setState({ status: 'ready', data, error: null }))
      .catch((err) => {
        if (cancelled) return;
        const code = err?.status ?? err?.response?.status;
        setState({ status: 'error', data: null, error: code === 403 ? 'forbidden' : 'failed' });
      });
    return () => {
      cancelled = true;
    };
    // `get` is recreated on every render and must not retrigger the request
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, version]);

  return { ...state, reload: () => setVersion((v) => v + 1) };
}

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const UNITS = [
  ['day', 86400000],
  ['hour', 3600000],
  ['minute', 60000],
];

export function timeAgo(iso) {
  const diff = new Date(iso).getTime() - Date.now();
  for (const [unit, ms] of UNITS) {
    if (Math.abs(diff) >= ms) return relative.format(Math.round(diff / ms), unit);
  }
  return 'just now';
}

export const reviewLink = (item) => `/content-manager/collection-types/${item.uid}/${item.documentId}`;
