#!/usr/bin/env node
// Cross-platform port of scripts/agentic-stress-e2e.ps1 (kept for Windows).
// Usage: node scripts/agentic-stress-e2e.mjs [--mode deterministic|real:pix|real:crypto]
//        [--base-url http://localhost:3000] [--wait-seconds 60] [--leave-server-running]
import { spawn } from 'node:child_process';

const args = process.argv.slice(2);
function opt(name, fallback) {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
}
const mode = opt('--mode', 'deterministic');
const baseUrl = opt('--base-url', process.env.AGENTIC_STRESS_BASE_URL || 'http://localhost:3000');
const waitSeconds = Number(opt('--wait-seconds', '60'));
const leaveRunning = args.includes('--leave-server-running');

async function serverUp() {
  try {
    const res = await fetch(`${baseUrl.replace(/\/$/, '')}/api/health`, {
      signal: AbortSignal.timeout(3000)
    });
    return res.status >= 200 && res.status < 500;
  } catch {
    return false;
  }
}

let server = null;
if (!(await serverUp())) {
  const port = new URL(baseUrl).port || '3000';
  console.log(`Server not responding at ${baseUrl}; starting web app on port ${port}...`);
  server = spawn('npm', ['run', 'start:web', '--', '-p', port], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    detached: process.platform !== 'win32'
  });
  const deadline = Date.now() + waitSeconds * 1000;
  while (!(await serverUp())) {
    if (Date.now() > deadline) {
      console.error(`Server did not come up within ${waitSeconds}s`);
      if (server) process.kill(-server.pid, 'SIGTERM');
      process.exit(1);
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
}

const env = { ...process.env, AGENTIC_STRESS_BASE_URL: baseUrl };
if (mode.startsWith('real:')) {
  env.AGENTIC_STRESS_REAL = '1';
  env.AGENTIC_STRESS_REAL_PROVIDER = mode.slice('real:'.length);
}

const code = await new Promise((resolve) => {
  const child = spawn('npx', ['tsx', './agentic-stress-test.ts'], {
    stdio: 'inherit',
    env,
    shell: process.platform === 'win32'
  });
  child.on('exit', (c) => resolve(c ?? 1));
});

if (server && !leaveRunning) {
  try {
    if (process.platform === 'win32') server.kill();
    else process.kill(-server.pid, 'SIGTERM');
  } catch {}
}
process.exit(code);
