---
name: aise-dispatch
description: >-
  1-Click AISE Company Dispatcher & 5-Minute Review Inbox Handler. Activate this
  skill whenever the user says "Chạy batch tiếp theo", "Run next batch", "Duyệt
  NP-XXX", "Approve all", "Reject NP-XXX", or asks to run the AISE pipeline on
  Antigravity.
---

# AISE 1-Click Dispatcher & 5-Minute Review Handler

## 1. When the User Says "Chạy batch tiếp theo" / "Run next batch"

Immediately call the `run_workflow` tool with:
- `ScriptPath`: `d:\Workspace\personal-tools\.ai\outsourcing-core\scripts\dispatch_workflow.py`
- `Description`: `"Dispatch non-blocking AISE batch (90% Quota Guard + Hard Gate + Independent QA Veto)"`
- `Args`: `{"max_tasks": 2}`

## 2. When the User Says "Duyệt NP-XXX" / "Duyệt tất cả"

1. Read `.ai/outsourcing-core/QUEUE.json`, `.ai/outsourcing-core/METRICS.json`, and `.ai/outsourcing-core/REVIEW_INBOX.md`.
2. Set the approved task(s) status from `AWAITING_HUMAN_REVIEW` to `DONE`.
3. Remove their `target_files` from `locked_files_pending_review` in `QUEUE.json`.
4. Increment `human_approved_first_time_count` and recalculate `human_approval_rate` in `METRICS.json`.
5. Check if Month 2 Auto-Merge unlock criteria are met (`total_tasks_completed >= 20`, `first_pass_qa_rate >= 0.90`, `human_approval_rate >= 0.90`).
6. Move the card from Section 1 (`AWAITING_HUMAN_REVIEW`) to Section 3 (`RECENTLY_MERGED`) in `REVIEW_INBOX.md`.

## 3. When the User Says "Reject NP-XXX: <reason>"

1. Record the root cause category in `.ai/outsourcing-core/METRICS.json` (`rca_breakdown`).
2. Set the task status in `QUEUE.json` back to `READY` with the user's feedback appended to `acceptance_criteria`, and release its files from `locked_files_pending_review`.
3. Immediately re-dispatch the task via `run_workflow` (`Args: {"task_id": "NP-XXX", "max_tasks": 1}`).
