/**
 * What a secret looks like in an MCP address or command line, and how it is
 * taken out: the value goes, its name stays (for the user to enter it again in
 * the vault). Shared by every source and by the preview, so a secret is masked
 * the same way wherever it shows.
 */

/** A name that announces a secret: its value is not carried, the name is listed instead. */
export const SECRETISH = /(token|secret|passw|pwd|api[-_]?key|apikey|auth|credential|bearer|private[-_]?key|access[-_]?key|session|cookie|signature|^sig$)/i;
/** Prefixes of well-known credentials, in case one is written bare on a command line. */
export const BARE_TOKEN = /^(sk-|sk_|ghp_|gho_|ghs_|github_pat_|glpat-|xox[abprs]-|AKIA[0-9A-Z]{12}|ya29\.|Bearer\s)/;
export const REDACTED = '<redacted>';

/** What a credential written in an address' path is listed as: it has no name of its own. */
export const PATH_TOKEN_NAME = 'URL path token';
/** The same for a credential written in an address' fragment. */
export const FRAGMENT_TOKEN_NAME = 'URL fragment token';

const decoded = (segment: string): string => {
  try { return decodeURIComponent(segment); } catch { return segment; }
};

/**
 * The address without its credentials: user info, query parameters whose
 * name looks secret or whose value is shaped like a known credential, such a fragment, and path segments shaped like a known credential
 * (`https://h/sk-…/mcp`) become names.
 */
export function sanitizeUrl(raw: string, secrets: Set<string>): string | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.username || url.password) {
    secrets.add('URL credentials');
    url.username = '';
    url.password = '';
  }
  // A value is judged by its shape only: `?q=ghp_…` hides a credential behind a harmless name,
  // while a word like `session` in `?mode=session` is a setting, not a secret.
  for (const [key, value] of [...url.searchParams]) {
    if (SECRETISH.test(key) || BARE_TOKEN.test(value)) {
      secrets.add(key);
      url.searchParams.delete(key);
    }
  }
  const fragment = decoded(url.hash.slice(1));
  // The fragment follows the query's rule, pair by pair: `#access_token=…` goes, `#section=auth` stays.
  const secretPair = (pair: string): boolean => {
    const [name = '', ...rest] = pair.split('=');
    return (rest.length > 0 && SECRETISH.test(name)) || [name, ...rest].some((part) => BARE_TOKEN.test(part));
  };
  if (fragment && fragment.split(/[&;,]/).some(secretPair)) {
    secrets.add(FRAGMENT_TOKEN_NAME);
    url.hash = '';
  }
  const segments = url.pathname.split('/');
  if (segments.some((segment) => BARE_TOKEN.test(decoded(segment)))) {
    secrets.add(PATH_TOKEN_NAME);
    url.pathname = segments.map((segment) => (BARE_TOKEN.test(decoded(segment)) ? REDACTED : segment)).join('/');
  }
  return url.href;
}

/** A command line with the values of secret-looking flags and bare credentials replaced. */
export function redactArgs(args: readonly string[], secrets: Set<string>): string[] {
  const out: string[] = [];
  let hideNext = false;
  for (const arg of args) {
    if (hideNext) {
      out.push(REDACTED);
      hideNext = false;
      continue;
    }
    const flag = /^(--?[A-Za-z0-9][\w.-]*)(=)?/.exec(arg);
    if (flag) {
      if (SECRETISH.test(flag[1]!)) {
        secrets.add(flag[1]!.replace(/^-+/, ''));
        if (flag[2]) out.push(`${flag[1]}=${REDACTED}`);
        else {
          out.push(arg);
          hideNext = true;
        }
        continue;
      }
      out.push(arg);
      continue;
    }
    const assignment = /^([A-Za-z_][A-Za-z0-9_]*)=/.exec(arg);
    if (assignment && SECRETISH.test(assignment[1]!)) {
      secrets.add(assignment[1]!);
      out.push(`${assignment[1]}=${REDACTED}`);
      continue;
    }
    if (BARE_TOKEN.test(arg)) {
      out.push(REDACTED);
      continue;
    }
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(arg)) {
      out.push(sanitizeUrl(arg, secrets) ?? REDACTED);
      continue;
    }
    out.push(arg);
  }
  return out;
}

/** What a shared text loses: the count of each kind, for the "what leaves this machine" preview. */
export type ScrubCounts = { paths: number; emails: number; tokens: number };
export const PATH_PLACEHOLDER = '<path>';
export const EMAIL_PLACEHOLDER = '<email>';

/** The rest of a path: a later word with a separator still belongs to it, for folders with spaces. */
const PATH_TAIL = /[^\s"'`<>|]*(?: [^\s"'`<>|\\/]*[\\/][^\s"'`<>|]*)*/.source;

/**
 * Absolute paths of a machine: a file URL, a home folder whose user name has
 * spaces (`C:\Users\Ada Lovelace`, `/home/Ada Lovelace`: up to two more
 * words, a person's name), a drive, a network share, a variable of the home
 * (`%USERPROFILE%\…`, `$HOME/…`), `~/…` and `~user`, and the roots where a
 * home or a project lives on Linux and macOS.
 */
const ABSOLUTE_PATH = new RegExp([
  /\bfile:\/\/[^\s"'`<>|]*/.source,
  String.raw`(?:\b[A-Za-z]:[\\/](?:Users|Documents and Settings)|(?<![\w:/.~-])\/(?:home|Users))[\\/][^\s"'\x60<>|\\/]+(?: [\p{L}\p{N}'-]+){0,2}(?:[\\/]${PATH_TAIL})?`,
  String.raw`\b[A-Za-z]:[\\/]${PATH_TAIL}`,
  // The separator is required: `~half the time` is English, `~ada/notes` is a home.
  /(?<![\w:/.~-])~[A-Za-z][\w.-]*[\\/][^\s"'`<>|]*/.source,
  /\\\\[\w.$-]+\\[^\s"'`<>|]*/.source,
  /(?:%[A-Za-z_]+%|\$HOME|\$\{HOME\})[\\/][^\s"'`<>|]*/.source,
  /(?<![\w:/.~-])~[\\/][^\s"'`<>|]*/.source,
  /(?<![\w:/.~-])\/(?:home|Users|root|tmp|var|etc|opt|usr|mnt|srv|media|Volumes|private|Library|Applications|run|snap|workspace)(?![\w.-])[^\s"'`<>|]*/.source,
].join('|'), 'gu');
/** The local part in any script (`adélaïde@…`): a partial match would leave the name. */
const EMAIL = /[\p{L}\p{N}_.%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.\p{L}{2,}/gu;
/** Known credential prefixes, a JWT (`eyJ….….…`) and a Google API key (`AIza…`). */
const INLINE_TOKEN = /\b(?:sk-|sk_|ghp_|gho_|ghs_|github_pat_|glpat-|xox[abprs]-|ya29\.)[\w.-]{12,}|\bAKIA[0-9A-Z]{16}\b|\beyJ[\w-]{5,}\.[\w-]{5,}\.[\w-]{5,}|\bAIza[\w-]{30,}/g;

/** A value shaped like a path of this machine (a model file, a folder): never shared in a pack. */
export function looksLikePath(value: string): boolean {
  return /[\\]/.test(value) || /^[.~/]/.test(value) || /^[A-Za-z]:/.test(value) || /^file:/i.test(value)
    || scrubText(value, { paths: 0, emails: 0, tokens: 0 }) !== value;
}

/**
 * A text made fit to share: absolute paths, email addresses and tokens shaped
 * like a known credential are replaced, and counted in `counts`. Run on every
 * text of a team pack: paths never travel, whatever the user ticks.
 */
export function scrubText(text: string, counts: ScrubCounts): string {
  // The sentence's own punctuation stays outside the placeholder.
  const keepTail = (match: string, placeholder: string): string => placeholder + (/[.,;:!?)\]]+$/.exec(match)?.[0] ?? '');
  return text
    .replace(INLINE_TOKEN, (m) => { counts.tokens += 1; return keepTail(m, REDACTED); })
    .replace(ABSOLUTE_PATH, (m) => { counts.paths += 1; return keepTail(m, PATH_PLACEHOLDER); })
    .replace(EMAIL, () => { counts.emails += 1; return EMAIL_PLACEHOLDER; });
}
