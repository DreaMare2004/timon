/**
 * Gallery pictos of the bundled modules — the `timon.icon` a third-party
 * package ships as a file, written here as markup because `tsc` copies no
 * asset into `dist/`: an `.svg` beside the module would vanish from every
 * installer.
 *
 * Each entry is the BODY of a 24×24 line drawing; `pictoSvg` wraps it in the
 * one stroke style every picto shares. The card paints it as a mask in the
 * theme's text colour, so the stroke colour below is irrelevant — only the
 * shape counts. No text, no fill, nothing external.
 */
export function pictoSvg(body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
}

/** One per catalogue id — a test locks this list to `BUNDLED_IDENTITY`. */
export const BUNDLED_ICONS: Readonly<Record<string, string>> = Object.freeze({
  '@timon/db':
    '<ellipse cx="12" cy="5.5" rx="7" ry="2.5"/><path d="M5 5.5v13c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-13"/><path d="M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5"/>',
  '@timon/settings':
    '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  '@timon/http':
    '<path d="M4.5 16a7.5 7.5 0 1 1 15 0"/><path d="M12 16l3.5-4"/><circle cx="12" cy="16" r="1.3"/><path d="M4 20h16"/>',
  '@timon/users':
    '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19.5c.6-3 2.8-5 5.5-5s4.9 2 5.5 5"/><path d="M15.5 5.2a3 3 0 0 1 0 5.6"/><path d="M17.5 14.6c1.6.7 2.7 2.4 3 4.9"/>',
  '@timon/plugins':
    '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/><path d="M16.5 4v7M13 7.5h7"/>',
  '@timon/secrets-vault':
    '<rect x="3.5" y="4" width="17" height="15" rx="2"/><circle cx="12" cy="11.5" r="3.5"/><path d="M12 8v1.2M12 13.8V15M8.5 11.5h1.2M14.3 11.5h1.2"/><path d="M7 19v1.5M17 19v1.5"/>',
  '@timon/ui-layout':
    '<rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="M3.5 9h17M9.5 9v11"/>',
  '@timon/ui-theme':
    '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.8-.8 1.8-1.7 0-1.2-1-1.6-1-2.6 0-.9.7-1.6 1.7-1.6h2.2a3.8 3.8 0 0 0 3.8-3.8C20.5 6.9 16.7 3.5 12 3.5z"/><circle cx="7.8" cy="11.5" r=".9"/><circle cx="10" cy="7.6" r=".9"/><circle cx="14.6" cy="7.6" r=".9"/>',
  '@timon/backends':
    '<rect x="6.5" y="6.5" width="11" height="11" rx="1.5"/><rect x="9.5" y="9.5" width="5" height="5" rx=".6"/><path d="M9.5 3.5v3M14.5 3.5v3M9.5 17.5v3M14.5 17.5v3M3.5 9.5h3M3.5 14.5h3M17.5 9.5h3M17.5 14.5h3"/>',
  '@timon/agents':
    '<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 8V5.5"/><circle cx="12" cy="4.2" r="1.2"/><circle cx="9.5" cy="12.8" r=".9"/><circle cx="14.5" cy="12.8" r=".9"/><path d="M10 16h4"/><path d="M3 12.5v2.5M21 12.5v2.5"/>',
  '@timon/missions':
    '<path d="M12 3c3 2 4.5 5.2 4.5 9l-2 4h-5l-2-4C7.5 8.2 9 5 12 3z"/><circle cx="12" cy="9.5" r="1.6"/><path d="M7.5 12L5 14v3l3.5-1M16.5 12l2.5 2v3l-3.5-1M10.5 19l1.5 2 1.5-2"/>',
  '@timon/web-app':
    '<rect x="3" y="4" width="18" height="12.5" rx="2"/><path d="M9 20.5h6M12 16.5v4"/><path d="M10 8l-2.3 2.3 2.3 2.3M14 8l2.3 2.3-2.3 2.3"/>',
  // An arrow rising out of a tray: a newer version to fetch.
  '@timon/updates':
    '<path d="M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15"/><path d="M12 15V4M7.5 8.5L12 4l4.5 4.5"/>',
  // A shop front with its awning: the catalog of plugins to add.
  '@timon/marketplace':
    '<path d="M4 9.5V19a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9.5"/><path d="M3 9.5L5 4h14l2 5.5a2.5 2.5 0 0 1-4.5 1.5 2.5 2.5 0 0 1-4.5 0 2.5 2.5 0 0 1-4.5 0A2.5 2.5 0 0 1 3 9.5z"/><path d="M10 20v-5h4v5"/>',
  // A bar chart under an eye-less pulse: usage counted, nothing read.
  // Two computers, one link: the fleet of machines.
});

/** `data:` URL of a bundled module's picto, or `null` when it has none. */
export function bundledIconUrl(id: string): string | null {
  const body = BUNDLED_ICONS[id];
  return body ? `data:image/svg+xml,${encodeURIComponent(pictoSvg(body))}` : null;
}
