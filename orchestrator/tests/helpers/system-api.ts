/** The system API as a package signed by Timon receives it, for a test that calls its sources directly. */
import { Context } from '@deepseek-ai/cordis';
import { loadSystemAreas, SYSTEM_AREAS, type SystemApi } from '../../src/system-api/index.js';

export async function systemApi(pluginId: string, ctx: Context = new Context()): Promise<SystemApi> {
  return (await loadSystemAreas(SYSTEM_AREAS)).open({ pluginId, root: ctx, ctx }) as SystemApi;
}
