/**
 * What `timon` says to someone who has just installed it: the overview printed
 * by `timon` alone, and the message of a command whose daemon does not answer.
 *
 * Pure functions over a state the CLI gathers: the tests feed them states
 * without a daemon, a service or a network.
 */

const UNREACHABLE_CODES = new Set([
  'ECONNREFUSED', 'ECONNRESET', 'EHOSTUNREACH', 'ENETUNREACH', 'ENOTFOUND', 'EAI_AGAIN', 'ETIMEDOUT',
  'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_SOCKET',
]);

/** A `fetch` that never reached a daemon, as opposed to a daemon that answered an error. */
export function isDaemonUnreachable(error) {
  if (!error || typeof error !== 'object') return false;
  if (error.name === 'TimeoutError' || error.name === 'AbortError') return true;
  const code = error.cause?.code ?? error.code;
  if (typeof code === 'string' && UNREACHABLE_CODES.has(code)) return true;
  return error.name === 'TypeError' && error.message === 'fetch failed';
}

/**
 * `local`: the address is this machine's own daemon. `serviceInstalled`:
 * `timon service install` (or the onboarding) left its marker in this home.
 */
export function unreachableLines({ api, local, serviceInstalled }) {
  const lines = [`timon: no Timon daemon answers at ${api}.`];
  if (!local) {
    lines.push('  Check the address, and that the machine is on and runs Timon.');
    return lines;
  }
  if (serviceInstalled) {
    lines.push('  Timon is installed as a background service. See why it does not answer:');
    lines.push('    timon service status');
    lines.push('    timon doctor');
  } else {
    lines.push('  Run Timon in the background (starts at boot, keeps running after you log out):');
    lines.push('    timon service install');
    lines.push('  Or open the Timon app on this machine.');
  }
  return lines;
}

/**
 * The state of `timon` alone.
 * - `version`: this CLI's Timon version, or null.
 * - `reachable`: the daemon answered `/api/health` as Timon.
 * - `needsSetup`: true before the first account, false after, null unknown.
 * - `firstRun`: the daemon's `capabilities.firstRun` (no `timon.config.json`
 *   yet: the web onboarding has not ended), null unknown.
 * - `appUrl`: the web interface of this machine, or null.
 * - `appLocalOnly`: that address only answers on this machine.
 * - `ssh`: { user, host } when the CLI runs in an SSH session, else null.
 */
export function overviewLines(state) {
  const {
    version = null, api, local = true, reachable, serviceInstalled = false, needsSetup = null,
    appUrl = null, appLocalOnly = true, ssh = null, firstRun = null,
  } = state;
  const lines = [version ? `Timon ${version}` : 'Timon', ''];
  const row = (label, value) => lines.push(`  ${label.padEnd(15)}${value}`);

  if (!reachable) {
    row('Daemon', `not answering at ${api}`);
    if (local) row('Service', serviceInstalled ? 'installed' : 'not installed');
    lines.push('');
    if (!local) {
      lines.push('Check the address, and that the machine is on and runs Timon.');
    } else if (serviceInstalled) {
      lines.push('Next: see why the service does not answer');
      lines.push('  timon service status');
      lines.push('  timon doctor');
    } else {
      lines.push('Next: run Timon in the background (starts at boot, keeps running after you log out)');
      lines.push('  timon service install');
      lines.push('Or open the Timon app on this machine.');
    }
    lines.push('', 'All commands: timon help');
    return lines;
  }

  row('Daemon', `running at ${api}`);
  row('Account', needsSetup === true ? 'not created yet' : needsSetup === false ? 'created' : 'unknown');
  const unfinished = needsSetup === false && firstRun === true;
  if (unfinished) row('Setup', 'to finish in the web interface');
  if (appUrl) row('Web interface', appLocalOnly ? `${appUrl} (this machine only)` : appUrl);

  const next = [];
  if (needsSetup === true) {
    next.push('Next: create your account', '  timon init');
    if (appUrl && !ssh) next.push(`Or open ${appUrl} in a browser.`);
  } else if (unfinished) {
    next.push(...finishSetupLines({ appUrl, appLocalOnly, ssh }));
  } else if (appUrl && ssh && appLocalOnly) {
    const port = new URL(appUrl).port || '80';
    next.push(
      'Open the web interface from your computer through an SSH tunnel:',
      `  ssh -N -L ${port}:127.0.0.1:${port} ${ssh.user}@${ssh.host}`,
      `  then http://127.0.0.1:${port}`,
    );
  } else if (appUrl) {
    next.push(`Open ${appUrl} in a browser.`);
  }
  if (next.length) lines.push('', ...next);
  lines.push('', 'All commands: timon help');
  return lines;
}

/** `http://host:port` of a listener, the loopback standing in for a wildcard. */
export function listenUrl(listen) {
  if (!listen || typeof listen.port !== 'number') return null;
  let host = typeof listen.host === 'string' && listen.host ? listen.host : '127.0.0.1';
  if (host === '0.0.0.0' || host === '::') host = '127.0.0.1';
  const authority = host.includes(':') && !host.startsWith('[') ? `[${host}]` : host;
  try {
    return new URL(`http://${authority}:${listen.port}`).origin;
  } catch {
    return null;
  }
}

/**
 * Where a machine whose account exists but whose onboarding has not ended goes
 * next. The first account is all `timon init` creates: choosing the AI and
 * naming the main agent happen in the web interface, and only its last step
 * writes `timon.config.json` (`POST /api/setup`, refused while no AI tool can
 * run). Until then every page of the interface opens on that onboarding, which
 * reads the AI tools live: one signed in over SSH shows up as ready there.
 * - `email`: the account to sign in with, when the caller knows it.
 * - `aiReady`: an AI tool is signed in; `false` adds the step that comes first.
 */
export function finishSetupLines({ appUrl = null, appLocalOnly = true, ssh = null, email = null, aiReady = null } = {}) {
  const lines = [];
  if (aiReady === false) {
    lines.push('First connect one of these AI tools, in this terminal: the web interface sees it as soon as it is signed in.');
  }
  const signIn = email ? ` and sign in as ${email}` : '';
  const what = 'choose your AI, then meet your main agent';
  if (appUrl && ssh && appLocalOnly) {
    const port = new URL(appUrl).port || '80';
    lines.push(
      `Next: finish the setup in the web interface (${what}). From your computer, open a tunnel:`,
      `  ssh -N -L ${port}:127.0.0.1:${port} ${ssh.user}@${ssh.host}`,
      `then open http://127.0.0.1:${port}${signIn}.`,
    );
  } else if (appUrl) {
    lines.push(`Next: finish the setup in the web interface (${what}): open ${appUrl}${signIn}.`);
  } else {
    lines.push(`Next: finish the setup in the Timon app (${what})${email ? `, signed in as ${email}` : ''}.`);
  }
  return lines;
}

export function isLoopbackHost(host) {
  return host === 'localhost' || host === '::1' || host === '[::1]' || /^127\./.test(host ?? '');
}

/**
 * Longest installer line printed as it is. The longest short form to let
 * through is the Windows envelope of a vendor one-liner
 * (`powershell -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command
 * "irm … | iex"`, about 120 characters); a provider whose installer is a whole
 * script (Copilot finds and updates the copy the daemon uses, over 500
 * characters) would fill the screen.
 */
const SHORT_INSTALL_COMMAND = 200;

/**
 * The AI command-line tools of `GET /api/host/provider-clis` (`SetupBackend`
 * of `src/onboarding.ts`), told from the terminal: what is ready, what to
 * sign in, and what to install when nothing is there. `verbose` prints every
 * installer line in full; otherwise a long one gives way to the vendor's page.
 */
export function aiToolLines(backends, { verbose = false } = {}) {
  const list = Array.isArray(backends) ? backends : [];
  const found = list.filter((b) => b && typeof b.path === 'string' && b.path);
  const lines = ['AI tools (your agents work through them, under this account):'];
  const signIn = (b) => `${b.signInCommand}${b.signInThen ? `, then ${b.signInThen}` : ''}`;
  for (const b of found) {
    const label = String(b.label ?? b.name).padEnd(14);
    if (b.signedIn === true) lines.push(`  ${label}ready`);
    else if (b.signedIn === false) lines.push(`  ${label}not signed in: ${signIn(b)}`);
    else lines.push(`  ${label}found; to sign in: ${signIn(b)}`);
  }
  if (!found.length) {
    lines.push('  None found. Install one, then sign in to it:');
    let shortened = false;
    for (const b of list.filter((entry) => entry?.seedsMainAgent)) {
      const command = typeof b.installCommand === 'string' && b.installCommand ? b.installCommand : null;
      const docs = typeof b.installDocs === 'string' && b.installDocs ? b.installDocs : null;
      let how = command ?? docs;
      if (command && !verbose && (command.length > SHORT_INSTALL_COMMAND || /[\r\n]/.test(command))) {
        how = docs ? `official installer; guide: ${docs}` : 'official installer (a long script)';
        shortened = true;
      }
      if (how) lines.push(`  ${String(b.label ?? b.name).padEnd(14)}${how}`);
    }
    if (shortened) lines.push('  timon init --verbose prints the full installer commands; the web interface can also run them.');
  }
  return lines;
}
