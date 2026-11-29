# Antigravity AISE Operating Rules (Unified `.ai/outsourcing-core` Architecture)

1. **Single Source of Truth:** `.ai/outsourcing-core/` is the sole operating system for this repository:
   - `00-CONSTITUTION.md` — Flat authority, parallel execution, no self-approval.
   - `QUEUE.json` — Machine-readable task queue, 90% daily quota cap (`reserved_human_buffer_percent: 10`), and `locked_files_pending_review`.
   - `REVIEW_INBOX.md` — Human 5-minute swipe/review inbox. Tasks in `AWAITING_HUMAN_REVIEW` never block independent `READY` tasks that touch different files.
   - `METRICS.json` — Per-task telemetry (duration, retries, first-pass QA rate, Root Cause Analysis breakdown, and Month 2 Auto-Merge unlock tracker).

2. **Code Quality Trinity (Claude + Rust + Linus Torvalds):**
   - **Rust Explicit Safety:** Zero `any`, zero `@ts-ignore`/`eslint-disable`, zero empty `catch` blocks. Use explicit `Result<T, PosError>` for domain errors and integer `cents` for all currency math.
   - **Linus "Good Taste":** Flat > Nested (max control-flow nesting depth <= 3, use early return guard clauses, max 350 lines per file, no over-engineered single-implementation abstractions).
   - **Claude Spec-Driven & Independent QA Veto:** Every task must pass `.ai/outsourcing-core/scripts/hard_gate.mjs` and an independent QA Subagent with 100% VETO authority before entering `REVIEW_INBOX.md`.
