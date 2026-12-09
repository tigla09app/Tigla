/**
 * Couche d'accès aux photos. Phase de test : stockage Supabase.
 * Plus tard : stockage Cloudflare R2 via Edge Functions (seul ce fichier et les envois changeront).
 */
export function urlAvatar(path?: string | null): string | null {
  if (!path) return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return base ? `${base}/storage/v1/object/public/avatars/${path}` : null;
}
