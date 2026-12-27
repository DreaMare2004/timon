// src/timon.ts
var timon;
function useTimon(api) {
  timon = api;
}

// src/vocabulary.ts
var TODO_RESOLUTIONS = ["fixed", "declined", "duplicate", "needs_info", "in_progress", "planned"];
var CLOSING_TODO_RESOLUTIONS = ["fixed", "declined", "duplicate"];
var TODO_PUBLIC_NOTE_MAX = 500;
var TODO_DUPLICATE_OF_RE = /^(TIM|SUG)-\d{4,6}$/;
function parseTodoResolution(v) {
  return TODO_RESOLUTIONS.find((r) => r === v);
}
var TodoResolutionError = class extends Error {
};
function assertTodoResolutionFields(next) {
  if (next.resolution !== null && !parseTodoResolution(next.resolution)) {
    throw new TodoResolutionError(`resolution must be ${TODO_RESOLUTIONS.join("|")} or null`);
  }
  if (next.public_note !== null && next.public_note.length > TODO_PUBLIC_NOTE_MAX) {
    throw new TodoResolutionError(`public_note must be at most ${TODO_PUBLIC_NOTE_MAX} characters`);
  }
  if (next.duplicate_of !== null) {
    if (!TODO_DUPLICATE_OF_RE.test(next.duplicate_of)) {
      throw new TodoResolutionError("duplicate_of must look like TIM-0001 or SUG-0001");
    }
    if (next.resolution !== "duplicate") {
      throw new TodoResolutionError('duplicate_of is only allowed with resolution "duplicate"');
    }
  }
}

// src/outcome.ts
var OUTCOME_SETTING = "TIMON_TODO_OUTCOME_ENABLED";
var OUTCOME_FIELDS = ["resolution", "public_note", "duplicate_of"];
function createOutcomeExtension() {
  const { events, kit: { z }, settings: { settingBool }, todos: { getOutcome, putOutcome, TodoExtensionError } } = timon;
  const TodoOutcomePatch = z.object({
    resolution: z.enum(TODO_RESOLUTIONS).nullable().optional(),
    public_note: z.string().max(TODO_PUBLIC_NOTE_MAX).nullable().optional(),
    duplicate_of: z.string().regex(TODO_DUPLICATE_OF_RE).nullable().optional()
  });
  return {
    id: "todo-outcomes",
    fields: OUTCOME_FIELDS,
    prepare(existing, body) {
      if (!settingBool(OUTCOME_SETTING)) {
        throw new TodoExtensionError(`idea outcomes are disabled (${OUTCOME_SETTING})`, 403);
      }
      const parsed = TodoOutcomePatch.safeParse(body);
      if (!parsed.success) {
        throw new TodoExtensionError(
          `resolution must be ${TODO_RESOLUTIONS.join("|")} or null, public_note at most ${TODO_PUBLIC_NOTE_MAX} characters, duplicate_of like TIM-0001 or SUG-0001`
        );
      }
      const fields = { ...parsed.data };
      const before = getOutcome(existing.id);
      const resolutionChanged = fields.resolution !== void 0 && fields.resolution !== before.resolution;
      if (resolutionChanged && fields.resolution !== "duplicate" && fields.duplicate_of === void 0) {
        fields.duplicate_of = null;
      }
      if (fields.public_note !== void 0 && fields.public_note !== null) {
        fields.public_note = fields.public_note.trim() || null;
      }
      const next = {
        resolution: fields.resolution !== void 0 ? fields.resolution : before.resolution,
        public_note: fields.public_note !== void 0 ? fields.public_note : before.public_note,
        duplicate_of: fields.duplicate_of !== void 0 ? fields.duplicate_of : before.duplicate_of
      };
      try {
        assertTodoResolutionFields(next);
      } catch (err) {
        if (err instanceof TodoResolutionError) throw new TodoExtensionError(err.message);
        throw err;
      }
      return {
        // An outcome that settles the idea closes it, through the same progress
        // the checkbox uses; the core skips a promoted idea and an explicit
        // progress or status in the same write.
        close: resolutionChanged && next.resolution !== null && CLOSING_TODO_RESOLUTIONS.some((r) => r === next.resolution),
        commit(updated) {
          putOutcome(updated.id, next);
          if (next.resolution && next.resolution !== before.resolution) {
            const todo = Object.freeze({
              id: updated.id,
              text: updated.text,
              project: updated.project,
              resolution: next.resolution,
              public_note: next.public_note,
              duplicate_of: next.duplicate_of,
              owner_user_id: updated.owner_user_id
            });
            events.publish({ kind: "todo_resolved", todoId: updated.id, previousResolution: before.resolution, todo });
          }
        }
      };
    }
  };
}

// src/routes.ts
function registerRoutes(app) {
  const { requireAuth, viewerFromRequest } = timon.identity;
  const { apiError } = timon.kit;
  const { settingBool } = timon.settings;
  const { get: getTodo, getOutcome } = timon.todos;
  app.get("/api/todo-outcomes/config", (req, res) => {
    if (!requireAuth(req, res)) return;
    res.json({ enabled: settingBool(OUTCOME_SETTING) });
  });
  app.get("/api/todo-outcomes/outcome/:todoId", (req, res) => {
    if (!requireAuth(req, res)) return;
    const id = Number(req.params.todoId);
    if (!Number.isInteger(id)) {
      res.status(400).json(apiError("invalid_id", "invalid todo id"));
      return;
    }
    if (!getTodo(viewerFromRequest(req), id)) {
      res.status(404).json(apiError("todo_not_found", "project-todo item not found"));
      return;
    }
    res.json({ outcome: getOutcome(id) });
  });
}

// src/index.ts
function apply(ctx) {
  useTimon(ctx.timon);
  registerRoutes(ctx.timon.http.router());
  ctx.timon.todos.registerExtension(createOutcomeExtension());
}
export {
  apply
};
