'use client';

// The two react-router-dom hooks the original pages use, backed by Next.js navigation.
import { useParams as useNextParams, useRouter } from 'next/navigation';

export const useParams = useNextParams;

export function useNavigate() {
  const router = useRouter();
  return (to, { replace = false } = {}) => {
    if (typeof to === 'number') return to < 0 ? router.back() : router.forward();
    return replace ? router.replace(to) : router.push(to);
  };
}
