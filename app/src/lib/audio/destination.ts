import type { VoiceDestination } from '../dictation/destination';
import type { DictationEgress } from '../dictation/declaration';

/** Whether `host` is one `declared` names: exactly, or under a `*.name` (which,
 *  as in a CSP source, covers subdomains only). */
export function hostMatches(declared: string, host: string): boolean {
  if (!declared.startsWith('*.')) return declared === host;
  return host.endsWith(declared.slice(1)) && host.length > declared.length - 1;
}

export function egressDestination(egress: DictationEgress): VoiceDestination {
  if (egress === 'none') return { kind: 'window' };
  if (egress === 'daemon') return { kind: 'daemon' };
  return { kind: 'hosts', hosts: egress };
}

/** A stable form of an egress: two declarations that say the same thing compare equal. */
export function egressFingerprint(egress: DictationEgress): string {
  return typeof egress === 'string' ? egress : `hosts:${[...egress].sort().join(',')}`;
}
