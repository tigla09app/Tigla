import { headers } from 'next/headers';
import { urlBase } from '@/lib/invitation';

/** Adresse publique du site (côté serveur uniquement). */
export function baseSite(): string {
  return urlBase(process.env.NEXT_PUBLIC_SITE_URL || headers().get('origin'));
}
