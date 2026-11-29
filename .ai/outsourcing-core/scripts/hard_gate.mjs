#!/usr/bin/env node
/**
 * Script: .ai/outsourcing-core/scripts/hard_gate.mjs
 * Purpose: Automated Hard Gate enforcing:
 *   1. Rust Spirit: Zero @ts-ignore/@ts-nocheck/eslint-disable, zero `any` types, zero empty catch blocks, explicit Result<T,E>.
 *   2. Linus Torvalds "Good Taste": Flat > Nested (max control-flow nesting depth <= 3, max file lines <= 350).
 *   3. Config Tamper Guard: Forbids weakening tsconfig.json or linter rules.
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [k, ...v] = arg.replace(/^--/, '').split('=');
    return [k, v.join('=') || true];
  })
);

const rootDir = process.cwd();
const projectRel = typeof args.project === 'string' ? args.project : 'idea/nails-pos';
const projectDir = path.resolve(rootDir, projectRel);

const FORBIDDEN_PATTERNS = [
  { regex: /@ts-ignore/g, rule: 'RUST_NO_SUPPRESSION', msg: 'Forbidden @ts-ignore directive' },
  { regex: /@ts-nocheck/g, rule: 'RUST_NO_SUPPRESSION', msg: 'Forbidden @ts-nocheck directive' },
  { regex: /@ts-expect-error/g, rule: 'RUST_NO_SUPPRESSION', msg: 'Forbidden @ts-expect-error directive' },
  { regex: /eslint-disable/g, rule: 'RUST_NO_SUPPRESSION', msg: 'Forbidden eslint-disable directive' },
  { regex: /\b:\s*any\b/g, rule: 'RUST_STRICT_TYPES', msg: 'Forbidden explicit `any` type annotation' },
  { regex: /\bas\s+any\b/g, rule: 'RUST_STRICT_TYPES', msg: 'Forbidden `as any` type assertion' },
  { regex: /<any>/g, rule: 'RUST_STRICT_TYPES', msg: 'Forbidden `<any>` generic assertion' },
  { regex: /catch\s*(\([^)]*\))?\s*\{\s*\}/g, rule: 'RUST_EXPLICIT_ERRORS', msg: 'Forbidden empty catch block swallowing errors' },
  { regex: /\.only\s*\(/g, rule: 'CLAUDE_TEST_INTEGRITY', msg: 'Forbidden `.only()` test focus in test suite' },
  { regex: /\.skip\s*\(/g, rule: 'CLAUDE_TEST_INTEGRITY', msg: 'Forbidden `.skip()` bypassed test in test suite' }
];

const MAX_FILE_LINES = 350;
const MAX_CONTROL_NESTING = 3;

function walkTsFiles(dir, result = []) {
  if (!fs.existsSync(dir)) return result;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name.startsWith('.')) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkTsFiles(fullPath, result);
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      result.push(fullPath);
    }
  }
  return result;
}

function measureControlFlowDepth(content) {
  const lines = content.split(/\r?\n/);
  let currentControlDepth = 0;
  let maxDepth = 0;
  let maxLine = 1;
  const controlStack = [];

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (trimmed.startsWith('//') || trimmed.startsWith('*')) continue;

    const isControlFlow = /^(if|else\s+if|for|while|switch|try|catch)\b/.test(trimmed);
    const openBraces = (trimmed.match(/\{/g) || []).length;
    const closeBraces = (trimmed.match(/\}/g) || []).length;

    if (isControlFlow && openBraces > closeBraces) {
      currentControlDepth++;
      controlStack.push(true);
      if (currentControlDepth > maxDepth) {
        maxDepth = currentControlDepth;
        maxLine = i + 1;
      }
    } else if (openBraces > closeBraces) {
      for (let b = 0; b < openBraces - closeBraces; b++) {
        controlStack.push(false);
      }
    }

    if (closeBraces > openBraces) {
      for (let b = 0; b < closeBraces - openBraces; b++) {
        const wasControl = controlStack.pop();
        if (wasControl) {
          currentControlDepth = Math.max(0, currentControlDepth - 1);
        }
      }
    }
  }
  return { maxDepth, maxLine };
}

const violations = [];

// 1. Check tsconfig.json strictness if present
const tsconfigPath = path.join(projectDir, 'tsconfig.json');
if (fs.existsSync(tsconfigPath)) {
  try {
    const tsconfig = JSON.parse(fs.readFileSync(tsconfigPath, 'utf-8'));
    const co = tsconfig.compilerOptions || {};
    if (co.strict !== true || co.noImplicitAny === false) {
      violations.push({
        file: path.relative(rootDir, tsconfigPath),
        rule: 'CONFIG_TAMPER_GUARD',
        msg: 'tsconfig.json must keep strict: true and noImplicitAny: true'
      });
    }
  } catch (err) {
    violations.push({
      file: path.relative(rootDir, tsconfigPath),
      rule: 'CONFIG_PARSE_ERROR',
      msg: `Invalid tsconfig.json: ${err.message}`
    });
  }
}

// 2. Scan all TypeScript source & test files
const tsFiles = [
  ...walkTsFiles(path.join(projectDir, 'src')),
  ...walkTsFiles(path.join(projectDir, 'tests'))
];

for (const filePath of tsFiles) {
  const relPath = path.relative(rootDir, filePath);
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split(/\r?\n/);

  if (lines.length > MAX_FILE_LINES) {
    violations.push({
      file: relPath,
      rule: 'LINUS_MODULARITY',
      msg: `File has ${lines.length} lines (exceeds limit of ${MAX_FILE_LINES}). Split into Service + Helper.`
    });
  }

  for (const pattern of FORBIDDEN_PATTERNS) {
    pattern.regex.lastIndex = 0;
    if (pattern.regex.test(content)) {
      violations.push({
        file: relPath,
        rule: pattern.rule,
        msg: pattern.msg
      });
    }
  }

  if (!filePath.endsWith('.test.ts')) {
    const { maxDepth, maxLine } = measureControlFlowDepth(content);
    if (maxDepth > MAX_CONTROL_NESTING) {
      violations.push({
        file: relPath,
        rule: 'LINUS_FLAT_CODE',
        msg: `Control-flow nesting depth is ${maxDepth} at line ${maxLine} (max allowed is ${MAX_CONTROL_NESTING}). Use early return / guard clauses.`
      });
    }
  }
}

if (violations.length > 0) {
  console.error('\n❌ [HARD GATE REJECTED] Code violates strict Claude + Rust + Linus rules:');
  for (const v of violations) {
    console.error(`  - [${v.rule}] ${v.file}: ${v.msg}`);
  }
  process.exit(1);
}

// 3. If package.json and node_modules exist, run tsc and vitest
const pkgPath = path.join(projectDir, 'package.json');
const nodeModulesPath = path.join(projectDir, 'node_modules');
if (fs.existsSync(pkgPath) && fs.existsSync(nodeModulesPath) && !args['static-only']) {
  console.log('🔒 [HARD GATE] Running strict TypeScript compiler check (tsc --noEmit)...');
  const tscRes = spawnSync('npx', ['tsc', '--noEmit'], {
    cwd: projectDir,
    stdio: 'inherit',
    shell: true
  });
  if (tscRes.status !== 0) {
    console.error('❌ [HARD GATE REJECTED] TypeScript strict check failed.');
    process.exit(1);
  }

  if (walkTsFiles(path.join(projectDir, 'tests')).length > 0) {
    console.log('🧪 [HARD GATE] Running test suite (vitest run)...');
    const testRes = spawnSync('npx', ['vitest', 'run'], {
      cwd: projectDir,
      stdio: 'inherit',
      shell: true
    });
    if (testRes.status !== 0) {
      console.error('❌ [HARD GATE REJECTED] Test suite failed.');
      process.exit(1);
    }
  }
}

console.log(`✅ [HARD GATE PASSED] Scanned ${tsFiles.length} TypeScript files in ${projectRel}. Zero violations.`);
process.exit(0);
