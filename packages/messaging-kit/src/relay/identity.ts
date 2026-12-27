/**
 * The Ed25519 identity a host presents to the relay. It is made on this
 * machine, one per connection, and only its public half ever leaves.
 */
import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, sign, type KeyObject } from 'node:crypto';

export type RelayIdentity = {
  /** `h_` and 32 hex characters: how the relay names this host. */
  readonly host: string;
  /** Raw public key, base64url. */
  readonly key: string;
  /** Proves the identity to one relay, for one nonce. */
  sign(relay: string, nonce: string): string;
};

/** What goes in the vault: the private key alone, PKCS#8, base64url. */
export function createIdentitySecret(): string {
  return generateKeyPairSync('ed25519').privateKey.export({ type: 'pkcs8', format: 'der' }).toString('base64url');
}

export function openIdentity(secret: string): RelayIdentity {
  let privateKey: KeyObject;
  // The original error quotes what it could not read.
  try { privateKey = createPrivateKey({ key: Buffer.from(secret, 'base64url'), type: 'pkcs8', format: 'der' }); }
  catch { throw new Error('The relay key of this connection cannot be read'); }
  const key = createPublicKey(privateKey).export({ format: 'jwk' }).x ?? '';
  return {
    key,
    host: `h_${createHash('sha256').update(Buffer.from(key, 'base64url')).digest('hex').slice(0, 32)}`,
    sign: (relay, nonce) => sign(null, Buffer.from(`timon-relay-v1\n${relay}\n${nonce}`), privateKey).toString('base64url'),
  };
}
