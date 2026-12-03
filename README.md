# TIGLA · Plateforme de gestion des ateliers de couture

Version **V1** (fondations) incluant la **V0** (identité visuelle et design system).

## Contenu
- `src/` : application Next.js 14 (App Router) + Tailwind
- `supabase/migrations/` : scripts SQL à exécuter dans l’ordre
- `public/` : logos (`logo.svg`, `logo-dark.svg`, `logo-mark.svg`) et icônes

## Pages
`/` accueil · `/connexion` · `/inscription` · `/mot-de-passe-oublie` · `/onboarding` · `/tableau-de-bord` · `/clients` · `/commandes` · `/calendrier` · `/paiements` · `/parametres` · `/design-system`

## Variables d’environnement (Vercel)
Voir `.env.example`. Ne jamais déposer de clés dans GitHub.
