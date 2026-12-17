import type { Metadata } from 'next';
import { AdminShell } from '@/components/AdminShell';
import { getAdmin } from '@/lib/admin';

export const metadata: Metadata = { title: { default: 'Administration', template: '%s · Administration Tiigla' }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user, role } = await getAdmin();
  const { count } = await supabase.from('membres_atelier').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('actif', true);
  return <AdminShell email={user.email} role={role} aUnAtelier={(count ?? 0) > 0}>{children}</AdminShell>;
}
