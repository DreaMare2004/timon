/**
 * `@timon/ui` for the packages built here, typed from the app's own table: a
 * property an app component does not take is an error, where the public
 * declaration (`packages/sdk/src/ui.d.ts`) stays loose to need no React.
 */
declare module '@timon/ui' {
  const kit: typeof import('@/lib/plugin-host/ui-kit').UI_KIT & Pick<typeof import('@/lib/plugin-host/render'), 'Slot' | 'SlotKeyed'>;
  export = kit;
}
