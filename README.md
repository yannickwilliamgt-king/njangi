# Njangi · La tontine, sans le cahier

Application web de gestion de **tontines** (njangi, likelemba) : membres, calendrier des tours, cotisations
en espèces ou Mobile Money, suivi des retards et versement de la cagnotte au bénéficiaire.

> Projet portfolio full stack : **Bun · ElysiaJS · Next.js 16 · PostgreSQL · Drizzle · Docker · Dokploy**

**Démo :** compte `demo@njangi.app` / `demo-njangi-2026`, ou bouton « Voir la démo » sur la page d'accueil.

---

## Le problème

Des millions de personnes en Afrique épargnent via les tontines. Le plus souvent, la gestion repose sur un cahier
et un groupe WhatsApp : qui a payé ? qui est en retard ? à qui le tour ? Les oublis créent des tensions.

Njangi automatise ce suivi pour l'organisateur ou l'organisatrice :

- **Calendrier automatique** : un tour par membre, hebdomadaire, bimensuel ou mensuel. L'ordre de passage est manuel ou **tiré au sort**.
- **Encaissement** en espèces, Orange Money, MTN MoMo ou virement, avec la référence de la transaction.
- **Retards** calculés automatiquement, avec le nombre de jours.
- **Versement sécurisé** : la cagnotte n'est versée que si **tous** les membres ont cotisé, et dans l'ordre des tours.
- **Tableau de bord** : montant collecté, taux de recouvrement, prochain bénéficiaire, et une grille membres × tours.

## Architecture

```
┌──────────────────────┐    Server Actions    ┌──────────────────────┐   Drizzle ORM   ┌──────────────┐
│  Next.js 16 (web)    │ ───────────────────▶ │  ElysiaJS sur Bun    │ ──────────────▶ │  PostgreSQL  │
│  App Router, RSC     │  Eden Treaty (typé)  │  (api)               │                 │              │
│  cookie httpOnly     │ ◀─────────────────── │  JWT, validation     │                 │              │
└──────────────────────┘                      └──────────────────────┘                 └──────────────┘
```

- **Monorepo Bun workspaces** : `apps/api` et `apps/web`.
- **Typage de bout en bout** : le front importe le *type* de l'API (`export type App`). Avec
  [Eden Treaty](https://elysiajs.com/eden/treaty/overview), un champ renommé côté API casse la compilation du front.
  Aucun schéma n'est dupliqué.
- **BFF (Backend For Frontend)** : le navigateur ne parle qu'à Next.js. Les appels à l'API partent des Server
  Components et des Server Actions. Le JWT reste dans un cookie `httpOnly`, hors de portée du JavaScript client.
- **Règles métier dans l'API** : versement impossible si la collecte est incomplète, membres verrouillés après le
  démarrage, double paiement bloqué par une contrainte d'unicité en base, opérations multi-étapes en transaction.
- **Logique pure et testée** : calendrier (y compris le 31 janvier + 1 mois = 28/29 février), tirage
  Fisher-Yates, calcul du tableau de bord.
- **PostgreSQL partout** : en production via `postgres.js`, en développement et en test via
  [PGlite](https://pglite.dev) (PostgreSQL compilé en WASM). Les tests tournent sur les vraies migrations, sans Docker.
- **Documentation OpenAPI** générée automatiquement sur `/docs`.

## Structure

```
apps/
  api/                 Bun + ElysiaJS
    src/app.ts         assemblage de l'app + export du type App
    src/modules/       routes auth et tontines
    src/lib/           calendrier, tableau de bord, garde JWT
    src/db/            schéma Drizzle, client (postgres.js ou PGlite)
    drizzle/           migrations SQL versionnées
    test/              tests unitaires + tests d'intégration (bun test)
  web/                 Next.js 16 (App Router, Server Actions, Tailwind CSS v4)
docker-compose.yml     PostgreSQL + API + web (déploiement Dokploy)
```

## Lancer en local

Prérequis : [Bun](https://bun.sh) 1.4+.

```bash
bun install
bun --cwd apps/api src/seed.ts   # optionnel : crée le compte démo
bun run dev:api                  # http://localhost:3001  (docs : /docs)
bun run dev:web                  # http://localhost:3000
```

Sans `DATABASE_URL`, l'API utilise un PostgreSQL embarqué (PGlite) stocké dans `apps/api/.data/`.

```bash
bun run test                     # 12 tests : logique métier + parcours complet via l'API
bun run typecheck
```

### Avec Docker

```bash
cp .env.example .env             # puis renseigner POSTGRES_PASSWORD et JWT_SECRET
docker compose up --build        # http://localhost:3000
```

## Déploiement avec Dokploy

1. Sur le VPS : installer [Dokploy](https://docs.dokploy.com/docs/core/installation).
2. **Create Project → Compose**, source : ce dépôt GitHub, fichier `docker-compose.yml`.
3. Onglet **Environment** : `POSTGRES_PASSWORD`, `JWT_SECRET` (`openssl rand -base64 48`), `SEED_DEMO=true`.
4. Onglet **Domains** : associer le domaine au service `web`, port `3000`. HTTPS est géré automatiquement (Let's Encrypt).
5. **Deploy**. Les migrations s'appliquent au démarrage de l'API, et chaque push sur `main` peut redéployer automatiquement.

## API (extrait)

| Méthode | Route | Rôle |
| --- | --- | --- |
| `POST` | `/auth/register`, `/auth/login` | Inscription, connexion (JWT) |
| `GET` | `/tontines` | Mes tontines avec résumé (membres, collecté, prochain tour) |
| `POST` | `/tontines/:id/members` | Ajouter un membre (brouillon uniquement) |
| `PUT` | `/tontines/:id/members/order` | Réordonner le passage |
| `POST` | `/tontines/:id/start` | Démarrer : génère le calendrier (`order: current \| random`) |
| `POST` | `/tontines/:id/rounds/:roundId/contributions` | Encaisser une cotisation |
| `POST` | `/tontines/:id/rounds/:roundId/payout` | Verser la cagnotte au bénéficiaire |

Documentation complète et interactive : `/docs`.

## Pistes d'évolution

- Rappels automatiques par SMS ou WhatsApp avant chaque échéance
- Paiement direct via les API Orange Money / MTN MoMo (webhooks de confirmation)
- Espace membre en lecture seule (lien partagé) et export PDF du relevé
- Pénalités de retard configurables

---

Réalisé par **Yannick William Nchoutmboube**, développeur full stack · [GitHub](https://github.com/yannickwilliamgt-king)
