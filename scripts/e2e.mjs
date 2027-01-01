/**
 * Runs every scripts/e2e-*.mjs, several at a time, and prints each one's output
 * in one piece. All of them run even if one fails. Name some to run only those:
 *   node scripts/e2e.mjs
 *   node scripts/e2e.mjs landing whole-life
 * E2E_JOBS sets how many run at once (default: three for every four processors).
 */
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const all = readdirSync(here).flatMap((f) => /^e2e-(.+)\.mjs$/.exec(f)?.[1] ?? []).sort();
const asked = process.argv.slice(2);
const unknown = asked.filter((name) => !all.includes(name));
if (unknown.length) {
  console.error(`No such check: ${unknown.join(', ')}. There are: ${all.join(', ')}.`);
  process.exit(1);
}
const queue = asked.length ? asked : all;
const jobs = Math.max(1, Number(process.env.E2E_JOBS) || Math.floor(availableParallelism() * 0.75));
const failed = [];

const run = (name) => new Promise((resolve) => {
  const started = Date.now();
  const output = [];
  // Each has its own Vite cache: on a fresh checkout they would otherwise all write the same one at once.
  const child = spawn(process.execPath, [`${here}e2e-${name}.mjs`], { env: { ...process.env, VITE_CACHE_DIR: `node_modules/.vite-e2e/${name}` } });
  child.stdout.on('data', (d) => output.push(d));
  child.stderr.on('data', (d) => output.push(d));
  child.on('error', (e) => output.push(Buffer.from(`${e.message}\n`)));
  child.on('close', (code) => {
    if (code !== 0) failed.push(name);
    console.log(`${code === 0 ? 'pass' : 'FAIL'}  ${name} (${((Date.now() - started) / 1000).toFixed(0)} s)\n${Buffer.concat(output).toString().trimEnd().replace(/^/gm, '      ')}`);
    resolve();
  });
});

const waiting = [...queue];
await Promise.all(Array.from({ length: Math.min(jobs, waiting.length) }, async () => {
  while (waiting.length) await run(waiting.shift());
}));
console.log(failed.length ? `\n${failed.length} of ${queue.length} failed: ${failed.join(', ')}` : `\nAll ${queue.length} passed`);
process.exit(failed.length ? 1 : 0);
