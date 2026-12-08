#!/usr/bin/env node
/**
 * Script: .ai/outsourcing-core/scripts/pre_tool_hook.mjs
 * Purpose: Antigravity PreToolUse Lifecycle Hook (invoked via .agents/hooks.json).
 * Reads toolCall JSON from stdin and immediately blocks any attempt to inject:
 *   - @ts-ignore, @ts-nocheck, @ts-expect-error, eslint-disable
 *   - explicit `: any` or `as any` in TypeScript code
 *   - empty catch blocks `catch (e) {}`
 *   - tampering with locked files currently in AWAITING_HUMAN_REVIEW
 */

import fs from 'node:fs';
import path from 'node:path';

let rawInput = '';
for await (const chunk of process.stdin) {
  rawInput += chunk;
}

if (!rawInput.trim()) {
  process.stdout.write(JSON.stringify({ decision: 'allow' }));
  process.exit(0);
}

let payload;
try {
  payload = JSON.parse(rawInput);
} catch {
  process.stdout.write(JSON.stringify({ decision: 'allow' }));
  process.exit(0);
}

const toolName = payload?.toolCall?.name || '';
const args = payload?.toolCall?.args || {};
const targetPath = (args.Path || '').replace(/\\/g, '/');
const contentToInspect = `${args.Content || ''}\n${args.Replacement || ''}`;

// Only inspect writes/edits to TypeScript files under idea/
if ((toolName === 'write_file' || toolName === 'edit_file') && targetPath.includes('/idea/')) {
  // 1. Check if file is locked in AWAITING_HUMAN_REVIEW
  const cwd = payload?.cwd || process.cwd();
  const queuePath = path.resolve(cwd, '.ai/outsourcing-core/QUEUE.json');
  if (fs.existsSync(queuePath)) {
    try {
      const queue = JSON.parse(fs.readFileSync(queuePath, 'utf-8'));
      const locked = Array.isArray(queue.locked_files_pending_review)
        ? queue.locked_files_pending_review
        : [];
      for (const lockedFile of locked) {
        if (targetPath.endsWith(lockedFile.replace(/\\/g, '/'))) {
          process.stdout.write(
            JSON.stringify({
              decision: 'deny',
              reason: `[NON-BLOCKING REVIEW GUARD] File '${lockedFile}' is currently locked in AWAITING_HUMAN_REVIEW. Work on another READY task that does not touch this file.`
            })
          );
          process.exit(0);
        }
      }
    } catch {
      // Ignore queue read error
    }
  }

  // 2. Check Rust + Linus forbidden patterns on .ts / .tsx files
  // 2. Check Rust + Linus forbidden patterns on .ts / .tsx files (including <= 100 lines rule)
  if (targetPath.endsWith('.ts') || targetPath.endsWith('.tsx')) {
    if (toolName === 'write_file' && args.Content) {
      const lineCount = args.Content.split(/\r?\n/).length;
      if (lineCount > 100) {
        process.stdout.write(
          JSON.stringify({
            decision: 'deny',
            reason: `Hard Gate (Max 100 Lines Rule): File has ${lineCount} lines (max allowed is 100 lines per file). Split into smaller modular files.`
          })
        );
        process.exit(0);
      }
    }
    const checks = [
      { re: /@ts-ignore|@ts-nocheck|@ts-expect-error|eslint-disable/, msg: 'Hard Gate: Compiler/Linter suppression (@ts-ignore, eslint-disable) is strictly forbidden.' },
      { re: /\b:\s*any\b|\bas\s+any\b|<any>/, msg: 'Hard Gate (Rust Spirit): Explicit `any` type is forbidden. Define concrete interfaces or generic types.' },
      { re: /catch\s*(\([^)]*\))?\s*\{\s*\}/, msg: 'Hard Gate (Rust Spirit): Empty catch block is forbidden. Return an explicit Result<T, PosError>.' }
    ];

    for (const c of checks) {
      if (c.re.test(contentToInspect)) {
        process.stdout.write(
          JSON.stringify({
            decision: 'deny',
            reason: c.msg
          })
        );
        process.exit(0);
      }
    }
  }
}

process.stdout.write(JSON.stringify({ decision: 'allow' }));
process.exit(0);
