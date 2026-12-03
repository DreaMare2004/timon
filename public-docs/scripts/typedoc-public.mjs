import {Converter} from 'typedoc';
/** Internal source comments are not public documentation. Only SDK-owned English TSDoc is retained. */
export function load(app) {
  app.converter.on(Converter.EVENT_RESOLVE_END, context => {
    for (const reflection of Object.values(context.project.reflections)) {
      // The hand-written contract moved into the SDK for its licence, but its comments are still
      // written for maintainers (internal ticket numbers, daemon paths): they stay out until rewritten.
      const owned = reflection.sources?.some(source => {
        const file = source.fullFileName?.replaceAll('\\', '/') ?? '';
        return file.includes('/packages/sdk/') && !file.includes('/packages/sdk/src/contract/');
      });
      // The project's own comment is the entry point's @packageDocumentation, written in the SDK.
      if (!owned && !reflection.isProject()) reflection.comment = undefined;
      reflection.sources = undefined;
    }
  });
}
