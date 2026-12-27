/**
 * System area `google`: what the daemon keeps of the Google connector, whose
 * accounts, consents and routes are a package. It keeps what must hold without
 * it: the build's OAuth client, the sealed rows, the plugins' grants (dropped
 * with the plugin), the record of what agents read and its purge, and the
 * revocations still owed to Google.
 */
import { config } from '../config/load.js';
import { db } from '../db.js';
import { deleteGoogleAccountRow, getGoogleAccountRow, googleAccountsStorable, listGoogleAccountRows, saveGoogleAccountRow } from '../google-accounts-store.js';
import {
  clientIdHash, GOOGLE_ISSUERS, GOOGLE_OAUTH_METADATA, googleAgentClient, googleAgentClientState, oauthClientOf,
} from '../google-agent-client.js';
import {
  deleteGoogleTouch, googleContentMark, googleTouches, noteGoogleTouch, registerGoogleAccountList, registerGoogleAccountResolver, setGoogleTouchPurgePending,
} from '../google-content.js';
import { emitGoogleAccountChanged, onGoogleAccountChanged, onGoogleRetentionDue } from '../google-events.js';
import { closeGooglePluginConsent, consentPagePath, createGooglePluginConsent, getGooglePluginConsent } from '../google-plugin-consents.js';
import {
  addGooglePluginGrant, dropGooglePluginGrants, getGooglePluginGrant, googleAccountPlugins, googlePluginScopesInUse, listGooglePluginGrants, revokeGooglePluginGrant,
} from '../google-plugin-grants.js';
import { purgeGoogleContent } from '../google-purge.js';
import { defaultPurgeDeps } from '../google-retention.js';
import { revocationAnchor, revokeSealedGoogleTokens, sealGoogleRevocation } from '../google-revocations.js';
import { registerGoogleMcpCredentials } from '../mcp-google.js';
import { listGoogleMcpServers, putGoogleMcpServer } from '../mcp.js';
import { deliverPluginGoogleEvent, googleOff, PluginGoogleError, registerGooglePluginApi } from '../plugins/google-facade.js';
import { PLUGIN_GOOGLE_SCOPES } from '../plugins/manifest.js';

export function open() {
  return {
    /** The OAuth client of this install. Its secret goes to Google's token endpoint and nowhere else. */
    clientIdHash, GOOGLE_ISSUERS, GOOGLE_OAUTH_METADATA, googleAgentClient, googleAgentClientState, oauthClientOf,
    /** The accounts' own sealed rows, and no other secret of the vault. */
    deleteGoogleAccountRow, getGoogleAccountRow, googleAccountsStorable, listGoogleAccountRows, saveGoogleAccountRow,
    /** All or nothing: an account's tokens leave its row only to land in the entry that owes their revocation. */
    transaction: <T>(run: () => T): T => db.transaction(run)(),
    revocationAnchor, revokeSealedGoogleTokens, sealGoogleRevocation,
    /** What agents read from an account, and its erasure. */
    deleteGoogleTouch, googleContentMark, googleTouches, noteGoogleTouch,
    registerGoogleAccountList, registerGoogleAccountResolver, setGoogleTouchPurgePending,
    purgeGoogleContent, defaultPurgeDeps,
    emitGoogleAccountChanged, onGoogleAccountChanged, onGoogleRetentionDue,
    /** The servers declared for the accounts, and the bearer the relay adds to their requests. */
    listGoogleMcpServers, putGoogleMcpServer, registerGoogleMcpCredentials,
    /** Whether the operator allows the tools Google asks the person to confirm. */
    confirmedActions: (): boolean => config().google.confirmedActions,
    /** `ctx.google`, as the plugin host serves it. */
    deliverPluginGoogleEvent, googleOff, PluginGoogleError, registerGooglePluginApi, PLUGIN_GOOGLE_SCOPES,
    closeGooglePluginConsent, consentPagePath, createGooglePluginConsent, getGooglePluginConsent,
    addGooglePluginGrant, dropGooglePluginGrants, getGooglePluginGrant, googleAccountPlugins,
    googlePluginScopesInUse, listGooglePluginGrants, revokeGooglePluginGrant,
  };
}
