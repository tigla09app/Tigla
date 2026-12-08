# TIGLA · Plateforme de gestion des ateliers de couture

Version **V3** : V0 (identité), V1 (fondations), V2 (clients, familles, anti-doublons) et V3 (mensurations avec historique, installation PWA).

## Contenu
- `src/` : application Next.js 14 (App Router) + Tailwind
- `supabase/migrations/` : scripts SQL à exécuter dans l’ordre
- `public/` : logos (`logo.svg`, `logo-dark.svg`, `logo-mark.svg`) et icônes

## Pages
`/` accueil · `/connexion` · `/inscription` · `/mot-de-passe-oublie` · `/onboarding` · `/tableau-de-bord` · `/clients` · `/commandes` · `/calendrier` · `/paiements` · `/clients` (liste, `/nouveau`, `/[id]`, `/[id]/modifier`) · `/parametres` · `/diagnostic` · `/design-system`

## Variables d’environnement (Vercel)
Voir `.env.example`. Ne jamais déposer de clés dans GitHub.

## Migrations SQL (dans l'ordre)
001 tables · 002 sécurité et fonctions · 003 clients · 004 mesures · 005 correctif droits d'accès (réexécutable)
