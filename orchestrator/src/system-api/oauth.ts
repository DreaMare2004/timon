/**
 * System area `oauth`: a sign-in at a provider that comes back on the daemon's
 * own callback, which checks the state and the replays before it hands the code
 * to the completion registered here.
 */
import { apiPort } from '../api-url.js';
import {
  buildAuthorizeUrl, exchangeCodeWithIdToken, forgetOAuthFlows, loopbackRedirectUri, OAUTH_RETURN_PATHS, OAuthFlowError, OAuthRefreshError, oauthReturnPath, oauthState, pkcePair, putPending, refreshTokens, registerOAuthFlowCompletion,
} from '../oauth.js';
import { trustedReturnOrigin } from '../plugins-bundled/agents/routes.js';
import { isLoopbackHost } from '../users/setup-token.js';

export function open() {
  return {
    registerOAuthFlowCompletion, putPending, forgetOAuthFlows,
    pkcePair, oauthState, buildAuthorizeUrl, exchangeCodeWithIdToken, refreshTokens,
    OAuthFlowError, OAuthRefreshError,
    /** The callback on this machine, for a provider that accepts no other host. */
    loopbackRedirect: (): string => loopbackRedirectUri(apiPort()),
    /** Where the browser goes back: a known page of the app, on an origin the daemon knows. */
    OAUTH_RETURN_PATHS, oauthReturnPath, trustedReturnOrigin, isLoopbackHost,
  };
}
