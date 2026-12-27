// src/routes.ts
import { randomUUID } from "node:crypto";

// src/timon.ts
var timon;
function useTimon(api) {
  timon = api;
}

// src/routes.ts
var LEARN_BROWSER_RECORDING_SKILL = "learn-browser-recording";
var userOrigin = (userId) => ({ kind: "user", id: userId });
function stepsForAgent(steps) {
  return steps.map(({ credentialId: _id, flagged: _flagged, ...step }) => step);
}
function learnBrief(meta, skillId, autoSubmit) {
  return [
    `Apply skill ${skillId} to the browser recording ${meta.id} (title ${JSON.stringify(meta.title)}, built-in browser profile ${meta.profileId}).`,
    `Read it with the \`browser_recording_get\` tool: it answers to this mission only, which runs no shell and has no file tool.`,
    `autoSubmit: ${autoSubmit}`
  ].join("\n");
}
function registerBrowserRecordingRoutes(app, deps = {}) {
  const { agents, missions } = timon;
  const { z, apiError } = timon.kit;
  const { isPersonAuth, requireAuth, viewerFromRequest } = timon.identity;
  const { browserErrorBody, callNativeBrowser, getBrowserProfile, NativeBrowserError } = timon.browser;
  const { canonicalAgentName, isValidAgentName, normalizeAgentName, projectAccess: agentProjectAccess, mainAgentName } = agents;
  const {
    BrowserRecordingPatch,
    conversionAgentRefusal,
    deleteBrowserRecording,
    forgetCollectedBrowserRecording,
    getBrowserRecording,
    learnRefusal,
    listBrowserRecordings,
    markBrowserRecordingLearning,
    patchBrowserRecording,
    publishBrowserRecordingLearned,
    publishBrowserRecordingStarted,
    readBrowserRecordingSteps,
    revertBrowserRecordingLearning,
    stopBrowserRecording
  } = timon["browser-recordings"];
  const ProfileParam = z.string().min(1).max(128).regex(/^[A-Za-z0-9_-]+$/);
  const RecordingParam = z.string().regex(/^br-[0-9a-f-]{36}$/);
  const ControlBody = z.object({ clientId: z.string().regex(/^[a-zA-Z0-9_-]{8,128}$/).optional() }).strict();
  const LearnBody = z.object({
    agent: z.string().max(128).transform(normalizeAgentName).refine(isValidAgentName).optional(),
    // The final submission of the learned flow is an external action: confirmed unless chosen here.
    autoSubmit: z.boolean().optional()
  }).strict();
  const notFound = () => new NativeBrowserError(apiError("browser_recording_not_found", "Browser recording not found."), 404);
  function personOf(req) {
    if (!isPersonAuth(req.auth) || !req.auth.user) throw new NativeBrowserError(apiError("browser_sign_in_required", "This operation requires a signed-in user."), 403);
    return req.auth.user.id;
  }
  function ownedProfile(req) {
    const userId = personOf(req);
    const id = ProfileParam.safeParse(req.params.profileId);
    const profile = id.success ? getBrowserProfile(id.data, viewerFromRequest(req)) : null;
    if (!profile || profile.owner_user_id !== userId) throw new NativeBrowserError(apiError("browser_profile_not_found", "Browser profile not found."), 404);
    return profile;
  }
  function ownedRecording(req) {
    const userId = personOf(req);
    const id = RecordingParam.safeParse(req.params.id);
    const meta = id.success ? getBrowserRecording(id.data) : void 0;
    const profile = meta ? getBrowserProfile(meta.profileId) : null;
    if (!meta || !profile || meta.ownerUserId !== userId || profile.owner_user_id !== userId) throw notFound();
    return { meta, profile };
  }
  const call = deps.call ?? callNativeBrowser;
  const spawn = deps.spawn ?? ((agent, brief, source, opts) => missions.spawn(agent, brief, source, { ...opts, explicitResume: null }));
  const skillId = deps.learnSkillId ?? LEARN_BROWSER_RECORDING_SKILL;
  const conversionRefusal = deps.conversionRefusal ?? conversionAgentRefusal;
  const agentNames = deps.agentNames ?? (() => agents.names());
  const handle = (operation) => async (req, res) => {
    if (!requireAuth(req, res)) return;
    res.setHeader("Cache-Control", "no-store");
    try {
      res.json(await operation(req));
    } catch (error) {
      if (error instanceof z.ZodError) {
        const detail = error.issues[0]?.message ?? "Invalid request.";
        res.status(400).json(apiError("invalid_detail", detail, { detail }));
        return;
      }
      res.status(error instanceof NativeBrowserError ? error.status : 400).json(browserErrorBody(error));
    }
  };
  app.post("/api/native-browser/:profileId/recording/start", handle(async (req) => {
    const profile = ownedProfile(req);
    ControlBody.parse(req.body ?? {});
    const status = await call(profile.id, { action: "recordStart", commandActor: "human" });
    forgetCollectedBrowserRecording(profile.id);
    publishBrowserRecordingStarted(profile, userOrigin(personOf(req)));
    return { recording: status?.recording ?? { active: true, steps: 0 } };
  }));
  app.post("/api/native-browser/:profileId/recording/stop", handle(async (req) => {
    const profile = ownedProfile(req);
    ControlBody.parse(req.body ?? {});
    return stopBrowserRecording(profile, () => call(profile.id, { action: "recordStop", commandActor: "human" }), userOrigin(personOf(req)));
  }));
  app.get("/api/native-browser/:profileId/recordings", handle((req) => {
    const profile = ownedProfile(req);
    return { recordings: listBrowserRecordings({ ownerUserId: personOf(req), profileId: profile.id }) };
  }));
  app.get("/api/native-browser/recordings/:id", handle((req) => {
    if (req.auth?.kind === "api-token") {
      const id = RecordingParam.safeParse(req.params.id);
      const meta2 = id.success ? getBrowserRecording(id.data) : void 0;
      const missionId = req.auth.missionId;
      if (!meta2 || !missionId || meta2.learnMissionId !== missionId || meta2.status !== "reviewed" && meta2.status !== "learned") throw notFound();
      const steps = readBrowserRecordingSteps(meta2);
      if (!steps) throw new NativeBrowserError(apiError("browser_recording_steps_gone", "The steps of this recording were already deleted."), 410);
      return {
        recording: { id: meta2.id, profileId: meta2.profileId, title: meta2.title, startUrl: meta2.startUrl, steps: meta2.steps, truncated: meta2.truncated },
        steps: stepsForAgent(steps)
      };
    }
    const { meta } = ownedRecording(req);
    return { recording: meta, steps: readBrowserRecordingSteps(meta) };
  }));
  app.patch("/api/native-browser/recordings/:id", handle((req) => {
    const { meta } = ownedRecording(req);
    const { ops } = BrowserRecordingPatch.parse(req.body ?? {});
    return patchBrowserRecording(meta, ops, userOrigin(personOf(req)));
  }));
  app.delete("/api/native-browser/recordings/:id", handle((req) => {
    const { meta } = ownedRecording(req);
    deleteBrowserRecording(meta, userOrigin(personOf(req)));
    return { deleted: true };
  }));
  app.get("/api/native-browser/recordings/:id/learn-agents", handle((req) => {
    ownedRecording(req);
    const main = mainAgentName();
    const viewer = viewerFromRequest(req);
    const launchable = (name) => agentProjectAccess(viewer, name)?.access.actions.includes("launch") ?? true;
    const offered = agentNames().filter((name) => agents.exists(name) && launchable(name) && conversionRefusal(name) === null).sort((a, b) => Number(b === main) - Number(a === main) || a.localeCompare(b)).map((name) => ({ name, main: name === main }));
    return { agents: offered };
  }));
  app.post("/api/native-browser/recordings/:id/learn", handle(async (req) => {
    const { meta, profile } = ownedRecording(req);
    const userId = personOf(req);
    const body = LearnBody.parse(req.body ?? {});
    const refusal = learnRefusal(meta);
    if (refusal) throw new NativeBrowserError(refusal, 409);
    const agent = body.agent ? canonicalAgentName(body.agent) : mainAgentName();
    const reach = agent ? agentProjectAccess(viewerFromRequest(req), agent) : null;
    if (!agent || !agents.exists(agent) || reach && !reach.access.actions.includes("launch")) {
      throw new NativeBrowserError(apiError("browser_conversion_no_agent", "No agent can run the conversion."), 404);
    }
    const unsafe = conversionRefusal(agent);
    if (unsafe) throw new NativeBrowserError(apiError("browser_conversion_backend_unsafe", unsafe), 400);
    const missionId = randomUUID();
    const learning = markBrowserRecordingLearning(meta, missionId);
    try {
      await spawn(agent, learnBrief(meta, skillId, body.autoSubmit === true), { channel: "chat", meta: { browser_recording_id: meta.id } }, {
        missionId,
        ownerUserId: userId,
        browserProfileId: profile.id,
        extraSkills: [skillId],
        title: `Learn: ${meta.title}`.slice(0, 200)
      });
    } catch (error) {
      revertBrowserRecordingLearning(meta);
      throw new NativeBrowserError(apiError("browser_conversion_start_failed", `The conversion mission could not start: ${error.message}`, { detail: error.message }), 503);
    }
    publishBrowserRecordingLearned(learning, userOrigin(userId));
    return { recording: learning, missionId };
  }));
}

// src/index.ts
function apply(ctx) {
  useTimon(ctx.timon);
  const { events, http, upkeep } = ctx.timon;
  const { dropStepsOfLearnMission, purgeBrowserRecordings } = ctx.timon["browser-recordings"];
  registerBrowserRecordingRoutes(http.router());
  upkeep.rule({
    name: "browser-recordings-retention",
    invariant: "No unlearned browser recording outlives TIMON_BROWSER_RECORDING_RETENTION_DAYS, and no learned one keeps its raw steps once its conversion mission is over.",
    cadence: "both",
    run: () => {
      purgeBrowserRecordings(upkeep.settingInt("TIMON_BROWSER_RECORDING_RETENTION_DAYS"));
    }
  });
  events.on((event) => {
    if (event.kind === "mission_complete") dropStepsOfLearnMission(event.missionId);
  });
}
export {
  apply
};
