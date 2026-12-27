/** System area `secrets`: writing to the vault, and blanking what it holds out of a text. No function here reads a value back. */
import { vaultEnabled } from '../secrets/availability.js';
import { redactText } from '../secrets/redact.js';
import { createSecret, deleteSecret } from '../secrets/store.js';

export function open() {
  return { vaultEnabled, createSecret, deleteSecret, redactText };
}
