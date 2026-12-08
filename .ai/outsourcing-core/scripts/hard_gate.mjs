#!/usr/bin/env node
/**
 * Workspace Proxy Hard Gate (`.ai/outsourcing-core/scripts/hard_gate.mjs`)
 * Delegates 100% of validation to the Single Source of Truth in `packages/hl-sdk-specs/rules/hard_gate.mjs`.
 */
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const sdkGate = path.resolve(process.cwd(), 'packages/hl-sdk-specs/rules/hard_gate.mjs');
const res = spawnSync(process.execPath, [sdkGate, ...process.argv.slice(2)], {
  stdio: 'inherit'
});
process.exit(res.status ?? 1);
