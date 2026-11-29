import { relayChromeExtension } from '@/lib/chrome-extension/relay';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * The Chrome extension's own routes on the app's public address, for a Chrome on another computer (`lib/chrome-extension/relay.ts`).
 * Authentication: the extension's bearer token, checked by the daemon; no cookie, no session.
 */
export const GET = relayChromeExtension;
export const POST = relayChromeExtension;
export const PUT = relayChromeExtension;
export const PATCH = relayChromeExtension;
export const DELETE = relayChromeExtension;
export const OPTIONS = relayChromeExtension;
