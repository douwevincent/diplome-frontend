# Diplome Frontend

Monorepo Vue 3/TypeScript contenant les interfaces de l'application Diplome
de l'ENSP Maroua.

## Applications

- `apps/admin` : back-office d'administration pour les rôles `ADMIN` et `ISSUER`.
- `apps/verifier` : PWA de vérification hors ligne des QR codes signés.

## Packages partagés

- `@diplome/api-client` : client TypeScript de l'API Spring Boot.
- `@diplome/ui` : composants visuels communs.
- `@diplome/verification-core` : vérification JWS, bundle de confiance et registre.
- `@diplome/config` : configuration TypeScript commune.

## Démarrage

```bash
corepack pnpm install
corepack pnpm dev:admin
corepack pnpm dev:verifier
```

L'API est attendue sur `/api` en production. Les serveurs Vite proxifient
`/api` vers `http://localhost:9090` en développement.

## Vérifications

```bash
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm build
```

## Contrat API

Le backend expose OpenAPI en profil `dev` :

```text
http://localhost:9090/v3/api-docs
```

Générer les types :

```bash
OPENAPI_URL=http://localhost:9090/v3/api-docs corepack pnpm api:generate
```

Le client public reste dans `packages/api-client/src/index.ts`. Toute évolution
incompatible de l'API doit être répercutée dans ce package et dans ses tests.

## Sécurité

Les applis ne contiennent aucune clé privée. Le back-office conserve la paire
JWT et refresh token dans `sessionStorage`, jamais dans `localStorage`. La PWA
ne contient que des clés publiques et des instantanés signés. Le service worker
et la caméra exigent HTTPS.

Le déploiement Nginx est fourni dans `deploy/nginx.conf`.
