import { NextResponse } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';

/**
 * Lien des emails (réinitialisation de mot de passe) : fonctionne sur n'importe quel appareil ou navigateur,
 * contrairement au lien « code » qui exige d'ouvrir l'email dans le navigateur d'où la demande est partie.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  const demande = searchParams.get('next') ?? '/reinitialiser';
  const suite = demande.startsWith('/') && !demande.startsWith('//') ? demande : '/reinitialiser';

  if (tokenHash && type) {
    const supabase = createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(`${origin}${suite}`);
  }
  return NextResponse.redirect(`${origin}/mot-de-passe-oublie?erreur=lien`);
}
