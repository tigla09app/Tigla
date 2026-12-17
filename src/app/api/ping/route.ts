import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/** Mesure de vitesse. Avec ?simple=1 : réponse immédiate (trajet appareil ↔ serveur uniquement). */
export async function GET(request: Request) {
  const simple = new URL(request.url).searchParams.get('simple') === '1';
  if (!simple) {
    try {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL, cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (url && cle) await fetch(`${url}/auth/v1/health`, { headers: { apikey: cle }, cache: 'no-store' });
    } catch {}
  }
  return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
}
