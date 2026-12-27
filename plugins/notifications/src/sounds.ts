/** Sound notifications: a behavior (listen, play once across tabs) and its settings, grafted in the Notifications pane. */
import { sseOn, toast } from '@timon/system';
import { callInProgress, onCallStart } from '@timon/ui';
import { restoreCustomSound } from './notification-custom-sounds.js';
import { audioUnlocked, browserClaimEnv, installAudioUnlock, playSound, stopNotificationSounds } from './notification-sound-player.js';
import { CUSTOM_SOUND, SOUND_EVENTS } from './notification-sounds.js';
import { startNotificationSounds } from './sound-behavior.js';
import { t } from './strings.js';
import { currentNotificationSoundPrefs, subscribeNotificationSoundPrefs } from './use-notification-sound-prefs.js';

/** Plays the sounds until the returned function runs. */
export function playNotificationSounds(): () => void {
  const leaves = [
    // Keeps the settings loaded for the behavior, which reads them outside React.
    // …and decodes the imported files an event points at, so the first sound is not the default.
    subscribeNotificationSoundPrefs(() => {
      const prefs = currentNotificationSoundPrefs();
      if (!prefs) return;
      for (const event of SOUND_EVENTS) {
        if (prefs.events[event].sound === CUSTOM_SOUND) void restoreCustomSound(event);
      }
    }),
    installAudioUnlock(),
    startNotificationSounds({
      on: sseOn,
      prefs: currentNotificationSoundPrefs,
      canPlay: audioUnlocked,
      visible: () => typeof document === 'undefined' || document.visibilityState === 'visible',
      claimEnv: browserClaimEnv,
      inCall: callInProgress,
      onCallStart,
      play: playSound,
      stop: stopNotificationSounds,
      toast: (title) => { toast(t('notifications.sounds.toast.taskStarted'), title ? { description: title } : undefined); },
      wait: (ms) => new Promise((resolve) => { setTimeout(resolve, ms); }),
    }),
  ];
  return () => { for (const leave of leaves.reverse()) leave(); };
}
