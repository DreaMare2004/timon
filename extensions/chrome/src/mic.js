// A page of its own that asks for the microphone. The side panel cannot always show Chrome's permission prompt,
// a normal extension page can. The stream is opened and closed at once: only the permission is wanted here, nothing is recorded.
import { t, translateDom } from './i18n.js';

translateDom();
const result = document.getElementById('result');

async function ask() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    for (const track of stream.getTracks()) track.stop();
    result.textContent = t('micGranted');
    chrome.runtime.sendMessage({ type: 'mic-permission', granted: true }).catch(() => {});
    setTimeout(() => window.close(), 900);
  } catch {
    result.textContent = t('micDenied');
    chrome.runtime.sendMessage({ type: 'mic-permission', granted: false }).catch(() => {});
  }
}

ask();
