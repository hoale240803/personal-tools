# Antigravity Native Orchestration Workflow (`run_workflow` script)
# Location: .ai/outsourcing-core/scripts/dispatch_workflow.py
#
# Executes non-blocking batches of READY tasks from .ai/outsourcing-core/QUEUE.json:
# 1. Enforces the 90% Daily Quota cap (reserving 10% buffer for the Human Owner).
# 2. Skips any task whose target_files intersect with locked_files_pending_review.
# 3. For each selected task:
#    - Runs Dev Agent (TDD + Rust Result<T,E> + Linus Flat Code + Hard Gate check).
#    - Runs Independent QA Agent in a fresh context with 100% VETO authority.
#    - Up to 2 retry loops on QA VETO, logging Root Cause Analysis (RCA) to METRICS.json.
#    - Moves passing tasks to AWAITING_HUMAN_REVIEW in REVIEW_INBOX.md (or Auto-Merges in Month 2).

import json
import os
import time

workspace_root = WORKSPACES[0] if WORKSPACES else os.getcwd()
queue_path = os.path.join(workspace_root, ".ai", "outsourcing-core", "QUEUE.json")
metrics_path = os.path.join(workspace_root, ".ai", "outsourcing-core", "METRICS.json")
inbox_path = os.path.join(workspace_root, ".ai", "outsourcing-core", "REVIEW_INBOX.md")

with open(queue_path, "r", encoding="utf-8") as f:
    queue_data = json.load(f)

with open(metrics_path, "r", encoding="utf-8") as f:
    metrics_data = json.load(f)

max_batch = int(args.get("max_tasks", 2)) if isinstance(args, dict) else 2
specific_task_id = args.get("task_id") if isinstance(args, dict) else None

# 1. Quota Guard (90% Daily Cap)
quota = queue_data.get("quota_policy", {})
max_daily = quota.get("max_daily_atomic_tasks", 18)
executed_today = quota.get("tasks_executed_today", 0)
remaining_slots = max(0, max_daily - executed_today)

phase("1. Quota & Non-Blocking Lock Check")
if remaining_slots == 0:
    log(f"🛑 [90% QUOTA CAP REACHED] Executed {executed_today}/{max_daily} tasks today. Preserving 10% human buffer.")
else:
    log(f"✅ Quota available: {remaining_slots} task slots left today before reaching 90% cap.")

# 2. Select eligible READY tasks that do not touch locked_files_pending_review
locked_files = set(queue_data.get("locked_files_pending_review", []))
done_or_review_ids = {
    t["task_id"]
    for t in queue_data.get("tasks", [])
    if t.get("status") in ("DONE", "AWAITING_HUMAN_REVIEW")
}

eligible_tasks = []
for t in queue_data.get("tasks", []):
    if len(eligible_tasks) >= min(max_batch, remaining_slots):
        break
    if specific_task_id and t["task_id"] != specific_task_id:
        continue
    if t.get("status") != "READY":
        continue
    deps = t.get("dependencies", [])
    if not all(d in done_or_review_ids for d in deps):
        continue
    target_set = set(t.get("target_files", []))
    if target_set.intersection(locked_files):
        log(f"⏭️ Skipping {t['task_id']}: target files intersect with AWAITING_HUMAN_REVIEW lock.")
        continue
    eligible_tasks.append(t)

log(f"📋 Selected {len(eligible_tasks)} task(s) for execution: {[t['task_id'] for t in eligible_tasks]}")

dev_schema = {
    "type": "object",
    "required": ["status", "files_modified", "test_command_output", "summary"],
    "properties": {
        "status": {"type": "string", "enum": ["READY_FOR_QA", "BLOCKED"]},
        "files_modified": {"type": "array", "items": {"type": "string"}},
        "test_command_output": {"type": "string"},
        "summary": {"type": "string"}
    }
}

qa_schema = {
    "type": "object",
    "required": ["verdict", "rca_category", "defects", "evidence_summary"],
    "properties": {
        "verdict": {"type": "string", "enum": ["PASS", "VETO_FAIL"]},
        "rca_category": {
            "type": "string",
            "enum": [
                "NONE",
                "BA_SPEC_AMBIGUOUS",
                "DEV_LOGIC_OR_TYPE_ERROR",
                "DEV_LINUS_STYLE_VIOLATION",
                "TEST_COVERAGE_GAP",
                "DEVOPS_ENV_OR_CONFIG"
            ]
        },
        "defects": {"type": "array", "items": {"type": "string"}},
        "evidence_summary": {"type": "string"}
    }
}

for task in eligible_tasks:
    tid = task["task_id"]
    phase(f"2. Executing {tid}: {task['title']}")
    start_ts = time.time()
    retries = 0
    max_retries = 2
    qa_passed = False
    last_defects = []
    final_qa_report = None
    final_dev_report = None

    while retries <= max_retries and not qa_passed:
        attempt_num = retries + 1
        log(f"🔧 [{tid}] Dev Agent Attempt {attempt_num}/{max_retries + 1}...")

        defect_context = ""
        if last_defects:
            defect_context = "\nPREVIOUS QA VETO DEFECTS TO FIX:\n- " + "\n- ".join(last_defects)

        dev_prompt = f"""You are a Senior Dev Agent in the AISE dev-team working on project `idea/nails-pos`.
Task ID: {tid}
Title: {task['title']}
Target Files (ONLY create/modify these files): {json.dumps(task['target_files'])}
Acceptance Criteria:
{json.dumps(task['acceptance_criteria'], indent=2)}
{defect_context}

MANDATORY ENGINEERING LAWS (Claude + Rust + Linus Torvalds):
MANDATORY ENGINEERING LAWS (Claude + Rust + Linus Torvalds + Strict PR Micro-Slice Rules):
1. Reference `.ai/outsourcing-core/specs/18-APP-nails-pos-spec.md`.
2. Rust Spirit: Zero `any`, zero `@ts-ignore`, zero empty `catch` blocks. Use explicit `Result<T, PosError>` for domain errors and integer `cents` for all money calculations.
3. Linus Good Taste: Flat > Nested (max control-flow nesting depth <= 3; use early returns/guard clauses; max 350 lines per file).
4. TDD & Verification: Implement the code and unit tests, then run `{task['verify_command']}` via `run_command` to prove 0 errors before finishing.
2. STRICT SIZE LIMITS: Maximum 3 files per Task/PR, and EVERY file MUST be <= 100 lines (`hard_gate.mjs` and `pre_tool_hook.mjs` will reject > 100 lines).
3. Rust Spirit: Zero `any`, zero `@ts-ignore`, zero empty `catch` blocks. Use explicit `Result<T, PosError>` for domain errors and integer `cents` for all money calculations.
4. Linus Good Taste: Flat > Nested (max control-flow nesting depth <= 3; use early returns/guard clauses).
5. TDD & Verification: Implement the code and unit tests, then run `{task['verify_command']}` via `run_command` to prove 0 errors before finishing.
6. After QA passes, commit the changes in 1 single commit on branch `{task['branch']}`, open a GitHub PR (<= 3 files), and run `node .ai/outsourcing-core/scripts/telegram_notify.mjs --message="..."` to alert the Human Owner on Telegram.
"""
        final_dev_report = await agent(
            prompt=dev_prompt,
            schema=dev_schema,
            role=f"Dev {tid} (Try {attempt_num})",
            workspace="inherit"
        )

        log(f"⚖️ [{tid}] Launching Independent QA Reviewer (Fresh Context with 100% VETO Authority)...")
        qa_prompt = f"""You are the Independent QA Reviewer in the AISE testing-team with 100% VETO authority.
You operate in a fresh context independent of the Developer.
Inspect Task {tid} ({task['title']}).
Target Files: {json.dumps(task['target_files'])}
Acceptance Criteria:
{json.dumps(task['acceptance_criteria'], indent=2)}

MANDATORY AUDIT STEPS:
1. Read each target file and verify it strictly follows Linus Torvalds Good Taste (flat control flow <= 3 depth, concise functions, no over-engineering) and Rust safety (no `any`, no suppressed errors, integer cents for money).
2. Run `{task['verify_command']}` and any relevant unit tests via `run_command` to verify 100% pass rate and real edge-case coverage (not fake/meaningless mocks).
3. If ANY criterion or code quality rule fails, issue verdict `VETO_FAIL`, classify the Root Cause Analysis (`rca_category`), and list exact defects.
"""
        final_qa_report = await agent(
            prompt=qa_prompt,
            schema=qa_schema,
            role=f"Independent QA {tid} (Try {attempt_num})",
            workspace="inherit"
        )

        if final_qa_report["verdict"] == "PASS":
            qa_passed = True
            log(f"🎯 [{tid}] QA APPROVED on attempt {attempt_num}!")
        else:
            retries += 1
            rca = final_qa_report.get("rca_category", "DEV_LOGIC_OR_TYPE_ERROR")
            last_defects = final_qa_report.get("defects", ["Unspecified QA veto defect"])
            log(f"🚨 [{tid}] QA VETOED (RCA: {rca}): {last_defects}")
            if rca in metrics_data.get("rca_breakdown", {}):
                metrics_data["rca_breakdown"][rca] += 1

    elapsed_sec = round(time.time() - start_ts, 1)

    # Update Queue & Metrics
    queue_data["quota_policy"]["tasks_executed_today"] += 1
    metrics_data["summary_kpis"]["total_retries"] += retries

    if qa_passed:
        task["status"] = "AWAITING_HUMAN_REVIEW"
        for fpath in task.get("target_files", []):
            if fpath not in queue_data["locked_files_pending_review"]:
                queue_data["locked_files_pending_review"].append(fpath)
        done_or_review_ids.add(tid)

        metrics_data["summary_kpis"]["total_tasks_completed"] += 1
        if retries == 0:
            metrics_data["summary_kpis"]["first_pass_qa_success_count"] += 1
        total_done = metrics_data["summary_kpis"]["total_tasks_completed"]
        first_pass = metrics_data["summary_kpis"]["first_pass_qa_success_count"]
        metrics_data["summary_kpis"]["first_pass_qa_rate"] = round(first_pass / total_done, 3)

        metrics_data["task_history"].append({
            "task_id": tid,
            "title": task["title"],
            "status": "AWAITING_HUMAN_REVIEW",
            "elapsed_seconds": elapsed_sec,
            "qa_retries": retries,
            "first_pass": retries == 0,
            "evidence": final_qa_report.get("evidence_summary", "")
        })

        # Append Review Card to REVIEW_INBOX.md
        card_md = f"""
### [{tid}] {task['title']} — Branch: `{task['branch']}`
- **Trạng thái cổng kiểm duyệt:** 🔒 Hard Gate: `PASS` | 🧪 Unit/Integration Tests: `PASS` | ⚖️ Independent QA Veto: `APPROVED`
- **Files bị khóa tạm thời (Non-Blocking Lock):** `{', '.join(task['target_files'])}`
- **Đo lường & RCA:** Thời gian: `{elapsed_sec}s` | Số vòng QA Retry: `{retries}` (`{'First-Pass!' if retries == 0 else 'Fixed after Veto'}`)
- **Bằng chứng QA (Evidence):** {final_qa_report.get('evidence_summary', '')}
- **Hành động của Chủ (Quẹt thẻ 5 giây):** Gõ `"Duyệt {tid}"` hoặc `"Reject {tid}: <lý do>"`
"""
        with open(inbox_path, "r", encoding="utf-8") as f:
            inbox_text = f.read()
        marker = "## 🟢 1. DANH SÁCH TASK ĐANG CHỜ BẠN DUYỆT (`AWAITING_HUMAN_REVIEW`)"
        if marker in inbox_text:
            parts = inbox_text.split(marker, 1)
            inbox_text = parts[0] + marker + "\n" + card_md + parts[1]
            with open(inbox_path, "w", encoding="utf-8") as f:
                f.write(inbox_text)
    else:
        task["status"] = "BLOCKED"
        log(f"⚠️ [{tid}] Marked BLOCKED after {max_retries + 1} failed QA attempts. Moving to next independent task.")

    with open(queue_path, "w", encoding="utf-8") as f:
        json.dump(queue_data, f, indent=2, ensure_ascii=False)
    with open(metrics_path, "w", encoding="utf-8") as f:
        json.dump(metrics_data, f, indent=2, ensure_ascii=False)

phase("3. Batch Complete")
log("🏁 Batch finished. Check .ai/outsourcing-core/REVIEW_INBOX.md for 5-minute review cards.")
