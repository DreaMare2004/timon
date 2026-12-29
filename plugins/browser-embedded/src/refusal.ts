/** A refusal of the browser: the error the routes answer with its status and its code. */
import { timon, type Timon } from './timon.js';

type Refusal = InstanceType<Timon['browser']['NativeBrowserError']>;

export function refused(...args: ConstructorParameters<Timon['browser']['NativeBrowserError']>): Refusal {
  return new timon.browser.NativeBrowserError(...args);
}
