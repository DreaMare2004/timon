/**
 * Worker of test-rss-preload.mjs: writes this process's resident memory for
 * the wrapper and kills the process once it alone passes the tree limit — or,
 * in a test file's process, once the file overruns its deadline.
 *
 * A `.cjs` file and not `eval` code: an eval worker inherits the parent's
 * `--input-type`, so in a child spawned with `--input-type=module -e …` this
 * CommonJS code was evaluated as ESM, threw on `require`, and the unhandled
 * worker error killed the child — whenever the worker started before the
 * child's script ended (TODO #581). The extension pins the module type.
 */
const { writeFileSync, writeSync } = require('node:fs');
const { join } = require('node:path');
const { dir, limitMb, intervalMs, file } = require('node:worker_threads').workerData;

const rssFile = join(dir, String(process.pid));
const limit = limitMb * 1024 * 1024;
/** fd 2 directly: process.stderr goes through the main thread, which is
 *  the one that is stuck. */
function report(line) {
  try { writeSync(2, '\n[run-tests] ' + line + '\n'); } catch { /* nothing to report to */ }
}

if (file) {
  setTimeout(() => {
    // "timed out after <n>ms" is the runner's own wording, which the wrapper
    // and the people reading the log already look for.
    report('FILE-TIMEOUT: test file ' + file.path + ' timed out after ' + file.timeoutMs
      + 'ms (TIMON_TEST_TIMEOUT_MS bounds a whole file); test process ' + process.pid + ' was stopped');
    process.kill(process.pid, 'SIGKILL');
  }, Math.max(0, file.deadline - Date.now()));
}

setInterval(() => {
  const rss = process.memoryUsage.rss();
  try { writeFileSync(rssFile, String(rss)); } catch { /* wrapper gone */ }
  if (rss > limit) {
    report('RSS-LIMIT: test process ' + process.pid + ' reached '
      + Math.round(rss / 1048576) + ' MB of resident memory');
    process.kill(process.pid, 'SIGKILL');
  }
}, intervalMs);
