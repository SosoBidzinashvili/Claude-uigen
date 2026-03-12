# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# First-time setup
npm run setup          # npm install + prisma generate + prisma migrate dev

# Development
npm run dev            # Next.js dev server with Turbopack (Node 25 compat shim applied)

# Build & run
npm run build
npm run start

# Lint
npm run lint           # next lint

# Tests
npm run test           # vitest (all __tests__ files)

# Database
npm run db:reset       # wipe and re-migrate SQLite DB (prisma migrate reset --force)
npx prisma studio      # browse/edit DB visually
```

To run a single test file:
```bash
npx vitest src/lib/transform/__tests__/jsx-transformer.test.ts
```

## Environment

Copy `.env` and set `ANTHROPIC_API_KEY`. Without a key the app falls back to a `MockLanguageModel` that returns static demo components (defined in `src/lib/provider.ts`).

## Architecture

UIGen is an **AI-powered React component generator**. Users describe a component in a chat; the AI calls tool functions to write files into an in-memory virtual filesystem; those files are transformed on the fly and rendered live in a sandboxed iframe.

### Request flow

1. User sends a message in `ChatInterface` → `ChatProvider` (`src/lib/contexts/chat-context.tsx`) serializes the current virtual FS and POSTs to `/api/chat`.
2. `src/app/api/chat/route.ts` calls `streamText` (Vercel AI SDK) with two tools: `str_replace_editor` and `file_manager`. Model is `claude-haiku-4-5` (or mock).
3. Tool calls stream back to the client. `FileSystemContext` (`src/lib/contexts/file-system-context.tsx`) dispatches each call into `VirtualFileSystem` (`src/lib/file-system.ts`).
4. On finish, the server saves messages + serialized FS to the `Project` row in SQLite via Prisma.
5. `PreviewFrame` (`src/components/preview/PreviewFrame.tsx`) watches the FS and re-runs the JSX transform pipeline (`src/lib/transform/jsx-transformer.ts`) whenever files change. Babel standalone compiles each file to ES modules, then an import map pointing at `esm.sh` handles third-party packages. The result is injected into a sandboxed `<iframe>`.

### Key abstractions

| File | Role |
|------|------|
| `src/lib/file-system.ts` | `VirtualFileSystem` — pure in-memory FS; `serialize`/`deserialize` for DB persistence |
| `src/lib/tools/str-replace.ts` | `str_replace_editor` AI tool: `view`, `create`, `str_replace`, `insert` commands |
| `src/lib/tools/file-manager.ts` | `file_manager` AI tool: `rename`, `delete` commands |
| `src/lib/transform/jsx-transformer.ts` | Babel standalone → blob URLs → import map → `createPreviewHTML()` |
| `src/lib/prompts/generation.tsx` | System prompt: AI must use `/App.jsx` as root, React + Tailwind, `@/` import alias |
| `src/lib/auth.ts` | JWT sessions via `jose` — 7-day httpOnly cookie |
| `src/lib/provider.ts` | Returns real Anthropic model or `MockLanguageModel` based on env |
| `src/lib/anon-work-tracker.ts` | Saves anonymous work to `sessionStorage`; migrated to DB on sign-up |

### Database

SQLite via Prisma. The schema is defined in `prisma/schema.prisma` — reference it whenever you need to understand the structure of data stored in the database. Prisma client is generated to `src/generated/prisma`.

### UI layout

`src/app/main-content.tsx` is the root client layout: a resizable two-panel split where the left panel holds `ChatInterface` and the right panel has Preview / Code tabs (Code tab = `FileTree` + `CodeEditor` side-by-side). The whole thing is wrapped in `FileSystemProvider` and `ChatProvider`.

### Node 25 compatibility

`node-compat.cjs` removes `localStorage`/`sessionStorage` globals that Node 25 exposes via its experimental Web Storage API, which breaks SSR. It is injected via `NODE_OPTIONS='--require ./node-compat.cjs'` in dev and build scripts.

## Code Style

Use comments sparingly — only for complex or non-obvious logic.

## Testing

Tests use **Vitest** + `@testing-library/react` + jsdom. Test files live in `__tests__/` directories co-located with the code they test. Use `vi.mock()` for mocking modules.
