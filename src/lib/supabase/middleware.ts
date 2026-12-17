import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const PROTEGEES = ['/tableau-de-bord', '/clients', '/commandes', '/calendrier', '/paiements', '/parametres', '/onboarding', '/diagnostic', '/notifications', '/recherche', '/abonnement', '/admin', '/aide', '/equipe'];

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response; // Variables non configurées : on laisse passer les pages publiques.

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(list) {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Lecture locale de la session (rafraîchie si expirée) : aucun aller-retour réseau à chaque page.
  // La vérification complète de l'identité est faite côté serveur dans getContexte().
  const { data: { session } } = await supabase.auth.getSession();
  const user = session ? true : null;
  const path = request.nextUrl.pathname;
  const estProtegee = PROTEGEES.some((p) => path === p || path.startsWith(p + '/'));

  if (!user && estProtegee) {
    const cible = request.nextUrl.clone();
    cible.pathname = '/connexion';
    cible.search = '';
    return NextResponse.redirect(cible);
  }
  if (user && (path === '/connexion' || path === '/inscription')) {
    const cible = request.nextUrl.clone();
    cible.pathname = '/tableau-de-bord';
    cible.search = '';
    return NextResponse.redirect(cible);
  }
  return response;
}
