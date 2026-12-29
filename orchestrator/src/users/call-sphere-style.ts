/**
 * The look an account chose for the sphere of its voice calls: one of Timon's
 * (`quantum`) or a plugin's (`<pluginId>:<key>`, slot `call.sphere.style`), stored
 * in `user_prefs.call_sphere_style`. NULL = the default sphere.
 *
 * The id is not checked against what is installed: a style whose plugin went
 * away is kept, painted as the default by the client, and comes back with it.
 */
import { z } from 'zod';

/** A plugin id takes up to 214 characters, as an npm name, and the key of a style 40. */
export const CALL_SPHERE_STYLE_MAX = 255;

export const CallSphereStyleBodySchema = z.object({
  style: z.string().max(CALL_SPHERE_STYLE_MAX).regex(/^[a-z0-9@][a-z0-9@._/-]*(:[a-z0-9][a-z0-9-]*)?$/).nullable(),
}).strict();
