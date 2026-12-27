/** The keyboard habits of the machine in front of the user, for the shortcuts that differ by OS. */

export type TerminalPlatform = 'mac' | 'windows' | 'other';

export type TerminalKeyEvent = Pick<KeyboardEvent, 'key' | 'code' | 'ctrlKey' | 'shiftKey' | 'altKey' | 'metaKey'>;

type NavigatorLike = { platform?: string; userAgentData?: { platform?: string } };

export function detectTerminalPlatform(nav: NavigatorLike | undefined = typeof navigator === 'undefined' ? undefined : navigator): TerminalPlatform {
  const name = (nav?.userAgentData?.platform || nav?.platform || '').toLowerCase();
  // iPadOS and iOS hardware keyboards use Cmd too.
  if (name.startsWith('mac') || name.startsWith('iphone') || name.startsWith('ipad') || name === 'ios') return 'mac';
  if (name.startsWith('win')) return 'windows';
  return 'other';
}
