import ServerError from '@/views/ServerError';

export const metadata = { title: "Server Error", robots: { index: false } };

export default function Page() {
  return <ServerError />;
}
