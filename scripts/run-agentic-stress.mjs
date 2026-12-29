#!/usr/bin/env node
// Cross-platform replacement for the PowerShell env-var wrappers
// (test:agentic:real*). The .ps1 files are kept for Windows workflows.
import { spawn } from 'node:child_process';

const args = process.argv.slice(2);
const env = { ...process.env };
if (args.includes('--real')) env.AGENTIC_STRESS_REAL = '1';
const providerIdx = args.indexOf('--provider');
if (providerIdx >= 0 && args[providerIdx + 1]) {
  env.AGENTIC_STRESS_REAL_PROVIDER = args[providerIdx + 1];
}

const child = spawn('npx', ['tsx', './agentic-stress-test.ts'], {
  stdio: 'inherit',
  env,
  shell: process.platform === 'win32'
});
child.on('exit', (code) => process.exit(code ?? 1));
