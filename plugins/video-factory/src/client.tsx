/** Browser half of the video production card: the stage each production is at, in the chat of its project. */
import { installPackageStyles, scopedToPackage, whileZoneVisible, type ClientContext } from '@timon/system';
import css from 'timon:styles';
import { VideoFactoryWidget } from './panel.js';
import { t } from './strings.js';

const PLUGIN = 'video-factory';
const PICTO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 10h17v8.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z"/><path d="M3.8 10l-.5-3.2a1.5 1.5 0 0 1 1.2-1.7l13.3-2.2a1.5 1.5 0 0 1 1.7 1.2l.4 2.4z"/><path d="M8.3 4.5l2.2 4M13.3 3.7l2.2 4"/></svg>';

export function apply(ctx: ClientContext): void {
  ctx.effect(() => installPackageStyles(PLUGIN, css));
  ctx.effect(() => whileZoneVisible('chat.panel.video-factory', () => ctx.slots.register({
    slot: 'chat.right.widget',
    key: 'video',
    widget: {
      title: t('widget.title'), description: t('widget.description'), icon: PICTO, height: 240, minHeight: 130,
      // The place a person gave the card while this was a module.
      formerIds: ['plugin:@timon/video-factory:video'],
    },
  }, scopedToPackage(PLUGIN, VideoFactoryWidget))));
}
