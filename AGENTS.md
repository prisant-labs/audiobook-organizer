# audiobook-organizer

> A local-first Windows desktop utility that scans a messy audiobook library, explains what is wrong in plain language, proposes a reorganization as a reviewable dry run, and applies it safely with full undo. Complements Audiobookshelf; never replaces it.

This file follows the agents.md open standard: agent-neutral instructions for any AI agent working in this repository (Claude, Codex, and others). Claude Code also reads `CLAUDE.md` for Claude-specific overlays.

## Read first

Before any planning or code work, read in this order:

1. `PRODUCT.md`: the design contract. Authoritative for users, purpose, tone, and design principles.
2. `EXECUTION.md`: governance, branching model, CI shape, and the human-only approval gates.
3. `docs/internal/product-requirements.md`: features, epics, IPC surface, schema, error taxonomy.
4. `docs/internal/program-roadmap.md`: the release ladder, gates, and descope triggers.
5. The current release folder under `docs/internal/releases/<version>-<codename>/`: its `spec.md` and `implementation-plan.md` are the acceptance criteria and the task breakdown for whatever you are building right now.

## Repository layout

- `PRODUCT.md`: the design contract (users, purpose, brand personality, design principles).
- `EXECUTION.md`: governance, branching, CI shape, human-only approval gates.
- `docs/internal/`: tracked project documentation, including `product-requirements.md`, `architecture.md`, `program-roadmap.md`, `decisions/` (MADR v4 ADRs), and `releases/<version>-<codename>/` (one folder per release, each with `spec.md` and `implementation-plan.md`).
- `crates/abo-core/`: the Rust engine crate (Tauri-free; zero tauri dependency in abo-core). `src-tauri/`: the Tauri v2 shell (commands, events, capability config). `src/`: the React/TypeScript frontend (Vite, shadcn/ui).
- `_local/`: reference-only local scratch (prototypes, discovery notes, prior-work rescues). Gitignored, never committed, read-only input for planning.
- `_local/_agent-context/session-log/`: chronological session logs from all agents. Gitignored with the rest of `_local/` (session logs carry personal context and stay out of the repo; a root-level `_agent-context/` gitignore guard catches tooling that writes to the old path).

## Build and test commands

Stack: Tauri v2, Rust, React, TypeScript, shadcn/ui, SQLite via sqlx, tauri-specta. Releases v0.1.0 through v0.5.0 are built and merged to main. Common commands: `cargo build --workspace` (build engine and shell), `cargo test --workspace` (run all tests), `pnpm tauri dev` (dev server + hot-reload on Windows), `pnpm tauri build` (release installer). See `docs/internal/releases/` for per-release details.

## Conventions

- Never use em-dashes (U+2014) or en-dashes (U+2013) anywhere: chat, docs, code, commits. Use " - ", a comma, a colon, or a sentence break. Numeric ranges use plain hyphens (2-5).
- Every reference ID carries its handle on first use per section: "F-506 (dry-run HTML report)", "D-14 (provenance in v1)", never a bare ID.
- Plain-language register in all user-facing copy: books, library, duplicates, organize, Archive. Never operations, ops, dedupe, manifest, or dashboard in anything a user sees. (Revised by FD-47: "shelves" retired for "library", "copies" for "duplicates" per FD-46, "set aside" for "Archive" per FD-42, and the whole "tidy" family for "organize" per FD-48.)
- Branch-first: short-lived feature branches off `main`, opened as PRs, per `EXECUTION.md`. Do not commit directly to `main`.
- Acceptance criteria live only in release specs (`docs/internal/releases/<version>/spec.md`). Roadmap and release plans aggregate and reference AC; they never author it.
- Use conventional commits (`feat:`, `fix:`, `docs:`, `chore:`). Never commit secrets, credentials, or `.env` files.
- Prefer editing an existing file over creating a new one unless the release plan calls for a new file.
- Record architectural decisions as MADR v4 ADRs in `docs/internal/decisions/`.
- See `CLAUDE.md` for the model-tiering assignment, which applies to Claude Code only.

## Safety invariants

These are non-negotiable product invariants, not suggestions:

- Quarantine-only: no audio file is ever deleted anywhere in the product. Only empty folders are removed, and every change can be undone.
- Journal-before-act: every apply operation is written to a journal before it executes.
- Single-writer rule: exactly one apply job may run process-wide at a time.
- Vfs seam: a dry run is the same executor running against an in-memory filesystem (MemFs), not a separate code path from a real apply (RealFs).
- Rollback is "just another plan": undo runs through the same validate, preview, apply pipeline as a forward run.
- Never-overwrite: the executor never overwrites an existing file at a destination path.

## Human-only gates

Some actions require explicit human approval and must never be taken autonomously: any Real (non-dry-run) apply against the actual library, publishing releases or tags, the public-repo flip, spending money, and rewriting git history. See `EXECUTION.md` for the full allowlist and governance detail.

## UI work

Any surface, component, or copy change touching the GUI must conform to the design system document (once authored, at `docs/internal/design-system.md`) as well as `PRODUCT.md`'s anti-references and design principles. When the two seem to disagree, `PRODUCT.md` wins.

## Local-only material

`_local/` (and any `_LOCAL/`) is reference-only scratch: prototypes, discovery notes, prior-work rescues, planning drafts. It is gitignored and never committed. Treat it as input to read, not a place to write anything that needs to survive review.

## Windows-first

This is a Windows 11 desktop product first. Write examples with Windows paths. macOS support is compiles-in-CI honesty only, not a current design target, unless a decision record says otherwise.

## Vocabulary discipline

The product-facing vocabulary is deliberate and narrow: books, library, duplicates, organize, Archive, undo. Internal engineering terms (operations, ops, dedupe, manifest, journal, quarantine, dashboard) belong in code, ADRs, and `docs/internal/`, never in a screen, dialog, toast, or exported report a user reads. If a spec or a prototype uses one of these terms on a user-facing surface, that is a defect to flag, not a pattern to copy.

"Organize" is a verb with no noun form, and FD-48 retires the noun rather than substituting one. Where copy needs a noun it uses one the register already carries: "the plan" for what is being reviewed, "the changes" for what it would do, "run" for one past execution (History rows read "Real run" beside "Practice run"). Engineering identifiers are out of scope: `needs_tidy_books`, `blocks_further_tidying` and the "tidying-blocked" error code are IPC and schema names no user reads, and renaming them is a migration, not a copy change.

## When sources disagree

If an instruction, a spec, or a prototype conflicts with `PRODUCT.md` or a ratified decision record (`D-nn` or `FD-nn`, cited in a release spec or the roadmap), the decision record wins. Do not silently pick a side: note the conflict and ask, unless it is already resolved in a decision record you can cite.
