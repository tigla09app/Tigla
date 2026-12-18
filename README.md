# Tiigla · Plateforme de gestion des ateliers de couture

Version **V11.2** : V0 (identité), V1 (fondations), V2 (clients, familles, anti-doublons) V3 (mensurations, installation PWA) V4 (commandes, photos, photo de profil et logo) V5 (paiements, soldes, reçus) V6 (calendrier, charge de travail) V7 (alertes, notifications push, rappels automatiques) et V8 (recherche globale, filtres, archivage, fiches imprimables, fenêtres maison) et V9 (PDF et WhatsApp, abonnements, formules et quotas) et V10 (espace administrateur, aide et assistance, annonces, optimisations de vitesse) V11 (équipes : invitations, rôles et permissions) et V11.2 (réinitialisation de mot de passe, contact, confidentialité, conditions).

## Contenu
- `src/` : application Next.js 14 (App Router) + Tailwind
- `supabase/migrations/` : scripts SQL à exécuter dans l’ordre
- `public/` : logos (`logo.svg`, `logo-dark.svg`, `logo-mark.svg`) et icônes

## Pages
`/` accueil · `/connexion` · `/inscription` · `/mot-de-passe-oublie` · `/onboarding` · `/tableau-de-bord` · `/clients` · `/commandes` (liste, `/nouvelle`, `/[id]`, `/[id]/modifier`) · `/calendrier` · `/paiements` · `/clients` (liste, `/nouveau`, `/[id]`, `/[id]/modifier`) · `/parametres` · `/diagnostic` · `/design-system`

## Variables d’environnement (Vercel)
Voir `.env.example`. Ne jamais déposer de clés dans GitHub.

## Migrations SQL (dans l'ordre)
001 tables · 002 sécurité et fonctions · 003 clients · 004 mesures · 005 correctif droits d'accès · 006 photos de profil et logo · 007 commandes · 008 paiements · 009 calendrier et charge · 010 notifications · 011 recherche et archivage · 012 abonnements · 013 administration · 014 équipes · 015 renommage · 016 messages de contact (réexécutables)
Premier administrateur : `supabase/premier_administrateur.sql`.

## Edge Functions (à copier dans le tableau de bord Supabase)
`supabase/functions/rappels-quotidiens/index.ts` et `supabase/functions/envoyer-push-test/index.ts`. Planification : `supabase/planification_rappels.sql`.
