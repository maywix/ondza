import { spawn } from 'node:child_process';

const procs = [
  spawn('npm', ['run', 'dev', '--prefix', 'server'], { stdio: 'inherit', shell: true }),
  spawn('npm', ['run', 'dev', '--prefix', 'web'], { stdio: 'inherit', shell: true }),
];

const shutdown = () => {
  for (const p of procs) {
    p.kill('SIGINT');
  }
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
