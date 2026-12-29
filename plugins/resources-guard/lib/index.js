// src/timon.ts
var timon;
function useTimon(api) {
  timon = api;
}

// src/index.ts
function apply(ctx) {
  useTimon(ctx.timon);
  const { missions, notifications, resources } = ctx.timon;
  ctx.effect(() => resources.onAlert(({ title, body, urgent, message }) => {
    notifications.create({ type: "alert", urgent, title, body, message });
  }));
  ctx.effect(() => resources.onMissionKill((missionPrefix, text) => {
    void missions.notifyResourceKill(missionPrefix, text);
  }));
  ctx.effect(() => resources.startGuard());
}
export {
  apply
};
