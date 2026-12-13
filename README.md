# Palmarès — Carrière & Courses Officielles Running

Application web SaaS dédiée aux coureurs à pied pour centraliser **toutes les courses officielles d'une carrière** (5 km, 10 km, Semi-marathon, Marathon, Trail), suivre ses records personnels, analyser ses splits et comparer ses performances — synchronisée avec **Strava API v3** et prête pour la monétisation **Stripe**.

## Fonctionnalités incluses

- **Palmarès & Records Personnels (RP)** : calcul automatique des meilleurs chronos par distance et des gains cumulés depuis la 1re course.
- **Courbe de progression interactive** : évolution des chronos par distance (5 km, 10 km, Semi, Marathon) avec mise en avant des RP.
- **Historique complet filtrable** : recherche, filtre par distance, année, RP uniquement, tri par allure / Top % / distance.
- **Fiches de course détaillées** : splits au km, score de régularité, *negative split*, météo, chaussures, dossard et notes éditables persistées en base de données.
- **Comparateur face-à-face (Pro)** : comparaison de deux courses (chrono, allure, efficacité cardiaque `m/bpm`, superposition des courbes de splits normalisées).
- **Carte européenne & Passeport de Carrière** : localisation des courses, bilan par saison, résumé copiable et **export CSV** (Pro).
- **Connecteur Strava API v3 conforme (règles juin 2026)** :
  - OAuth 2.0 (`read,activity:read_all`) avec protection CSRF `state`.
  - Filtrage automatique des compétitions (`workout_type = 1` sur `Run` / `TrailRun`) et extraction des `splits_metric`.
  - Refresh automatique des tokens 6 h avec header `Authorization: Bearer`.
  - Endpoint Webhook temps réel (`/api/strava/webhook`) gérant les nouvelles courses, suppressions et révocations d'accès.
  - Déconnexion + purge immédiate des données Strava (`/api/strava/disconnect`).
  - Zéro IA sur les données Strava, données strictement privées à l'athlète, mention `POWERED BY STRAVA` et liens retour vers l'activité Strava.
- **Monétisation Stripe (Gratuit / Pro)** :
  - Plafond Gratuit (10 courses) et déblocage Pro illimité (Comparateur, Export CSV).
  - Routes `/api/stripe/checkout`, `/api/stripe/portal` et `/api/stripe/webhook`.

## Démarrage local

```bash
pnpm install
pnpm exec prisma db push
pnpm dev
```

Ouvrez `http://localhost:3000`. Une carrière de démonstration réaliste (17 courses de 2019 à 2026) est automatiquement créée dans `prisma/dev.db`.

## Mise en production (Vercel + Supabase/Neon + Strava + Stripe)

1. **Base de données PostgreSQL** : dans `prisma/schema.prisma`, remplacez `provider = "sqlite"` par `provider = "postgresql"` et renseignez `DATABASE_URL` (Supabase ou Neon).
2. **Strava API** :
   - Créez votre application sur `https://www.strava.com/settings/api` (un abonnement Strava actif est requis sur le compte développeur depuis juin 2026).
   - Définissez *Authorization Callback Domain* sur votre domaine (ex. `palmares.run`).
   - Copiez `STRAVA_CLIENT_ID` et `STRAVA_CLIENT_SECRET` dans vos variables d'environnement.
   - Passez en libre-service à 10 athlètes pour votre bêta, puis soumettez le formulaire Developer Program pour monter jusqu'à 9 999 athlètes.
3. **Stripe** :
   - Créez un produit « Palmarès Pro » avec un prix mensuel et un prix annuel.
   - Renseignez `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRO_MONTHLY_PRICE_ID` et `STRIPE_PRO_YEARLY_PRICE_ID`.
   - Pointez le webhook Stripe sur `https://votre-domaine.com/api/stripe/webhook` (`checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`).
