# Antigravity AISE Operating Rules (Unified `.ai/outsourcing-core` + `packages/hl-sdk-specs` Architecture)

1. **Single Source of Truth for Coding Rules & 3rd-Party Contracts (`packages/hl-sdk-specs`):**
   - `packages/hl-sdk-specs/rules/STRICT_CODING_RULES.md` is the supreme engineering constitution.
   - `packages/hl-sdk-specs/rules/hard_gate.mjs` is the universal Hard Gate script (`<= 100 lines/file`, `<= 3 files/PR`, `1 commit/PR`, `<= 3 nesting depth`, zero `any`/`@ts-ignore`).
   - `packages/hl-sdk-specs/specs/*.md` holds all language-agnostic 3rd-party contracts.
   - `packages/hl-sdk-ts/` implements those contracts in TypeScript using the 4-folder layout (`src/services/*Service.ts`, `src/helpers/*Helper.ts`, `src/errors/*Error.ts`, `src/types/*.types.ts`).
   - **Project Rule (`idea/<project>`):** Never reinvent 3rd-party APIs inside `idea/<project>`. Always import from `packages/hl-sdk-ts` (or auto-promote reusable 3rd-party integrations to `hl-sdk-specs` -> `hl-sdk-ts` first) and keep `idea/<project>` focused 100% on domain business logic and project-unique hardware adapters.

2. **AISE Queue & Non-Blocking Review (`QUEUE.json`, `REVIEW_INBOX.md`, `METRICS.json`):**
   - `QUEUE.json` enforces the 90% daily quota cap (`reserved_human_buffer_percent: 10`) and `locked_files_pending_review`.
   - Every completed task creates a 1-commit PR (`<= 3 files`, `<= 100 lines/file`) and sends a live Telegram notification via `.ai/outsourcing-core/scripts/telegram_notify.mjs`.
   - Tasks in `AWAITING_HUMAN_REVIEW` never block independent `READY` tasks that touch different files.
