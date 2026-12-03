# TIGLA · Plateforme de gestion des ateliers de couture

Version **V2** : V0 (identité visuelle), V1 (fondations) et V2 (clients, profils familiaux, recherche, anti-doublons).

## Contenu
- `src/` : application Next.js 14 (App Router) + Tailwind
- `supabase/migrations/` : scripts SQL à exécuter dans l’ordre
- `public/` : logos (`logo.svg`, `logo-dark.svg`, `logo-mark.svg`) et icônes

## Pages
`/` accueil · `/connexion` · `/inscription` · `/mot-de-passe-oublie` · `/onboarding` · `/tableau-de-bord` · `/clients` · `/commandes` · `/calendrier` · `/paiements` · `/clients` (liste, `/nouveau`, `/[id]`, `/[id]/modifier`) · `/parametres` · `/design-system`

## Variables d’environnement (Vercel)
Voir `.env.example`. Ne jamais déposer de clés dans GitHub.
