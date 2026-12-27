import { t } from '../i18n';
import { readCallDecl } from './declaration';

/** Install and gallery surfaces show only data from the signed manifest. */
export function callLines(plugin: { voice?: unknown; speech?: unknown }) {
  return (['voice', 'speech'] as const).flatMap(kind => readCallDecl(kind, plugin[kind]).map(engine => {
    const data = kind === 'speech' ? t('pluginsPage.calls.text')
      : engine.context ? t('pluginsPage.calls.history') : t('pluginsPage.calls.audio');
    const destination = engine.egress === 'none' ? t('pluginsPage.calls.window')
      : engine.egress === 'daemon' ? t('pluginsPage.calls.machine') : engine.egress.join(', ');
    const line = t('pluginsPage.calls.route', { engine: engine.id, data, destination });
    return engine.webrtc ? t('pluginsPage.calls.rtc', { line, service: engine.webrtc }) : line;
  }));
}
