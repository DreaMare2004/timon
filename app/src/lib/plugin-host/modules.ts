export const PLATFORM_MODULES = Object.freeze({
  react: '/api/ui/plugin-modules/react.js',
  'react-dom': '/api/ui/plugin-modules/react-dom.js',
  '@timon/ui': '/api/ui/plugin-modules/ui.js',
  '@timon/api': '/api/ui/plugin-modules/api.js',
  '@timon/theme': '/api/ui/plugin-modules/theme.js',
  '@timon/navigate': '/api/ui/plugin-modules/navigate.js',
  // Reserved to packages signed by Timon (`system-kit.ts`).
  '@timon/system': '/api/ui/plugin-modules/system.js',
} as const);
