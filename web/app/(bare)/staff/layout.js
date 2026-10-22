import StaffShell from '@/components/staff/StaffShell';

export const metadata = { title: 'Staff dashboard', robots: { index: false, follow: false } };

export default function StaffLayout({ children }) {
  return <StaffShell>{children}</StaffShell>;
}
