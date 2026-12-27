/**
 * Hands the sources of the packages `kanban` and `kanban-code` the areas they
 * read, for a test that calls their routes directly. Import it before them: the
 * routes build their schemas as they load. No `await` here, or a file that
 * imports both would load the routes without waiting for this one.
 */
import { Context } from '@deepseek-ai/cordis';
import * as code from '../../src/system-api/code.js';
import * as forge from '../../src/system-api/forge.js';
import * as http from '../../src/system-api/http.js';
import * as identity from '../../src/system-api/identity.js';
import * as kanban from '../../src/system-api/kanban.js';
import * as kit from '../../src/system-api/kit.js';
import { useTimon as useBoard } from '../../../plugins/kanban/src/timon.js';
import { useTimon as useCode } from '../../../plugins/kanban-code/src/timon.js';

const ctx = new Context();
const areas = {
  code: code.open(), forge: forge.open(), http: http.open({ pluginId: 'kanban', root: ctx, ctx }), identity: identity.open(), kanban: kanban.open(), kit: kit.open(),
};
useBoard(areas);
useCode(areas);
