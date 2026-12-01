# Repository Guidelines

## Scope

This repository contains the Vue applications for the ENSP Maroua diploma
backend. Keep the public administration UI and the offline verifier isolated in
`apps/admin` and `apps/verifier`. Shared contracts belong in `packages/`.

## Commands

```bash
corepack pnpm install
corepack pnpm dev:admin
corepack pnpm dev:verifier
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm build
```

## Style

Use Vue 3 Composition API, `<script setup lang="ts">`, two-space indentation and
TypeScript strict mode. Prefer small reusable components and Pinia stores.
Do not duplicate API response types outside `@diplome/api-client`.

## Security

Never store private keys, passwords or production secrets in this repository.
The verifier may use only the root public key, signed trust bundle, signed
registry snapshot and document JWS. Keep JWT storage in `sessionStorage`, not
`localStorage`.

## Testing

Use Vitest for logic packages and component/store tests. Playwright is reserved
for browser workflows. The verifier must retain tests for valid signatures,
tampering, revoked documents, unknown keys, stale snapshots and mismatched
registry data.
