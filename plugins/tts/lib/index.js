// src/container.ts
import { basename } from "node:path";

// src/timon.ts
var timon;
function useTimon(api) {
  timon = api;
}

// src/container.ts
function composeProjectOf(repoRoot) {
  return basename(repoRoot).toLowerCase().replace(/[^a-z0-9_-]/g, "");
}
function composeArgs(repoRoot, composeFile) {
  return [
    "compose",
    "-f",
    composeFile,
    "-p",
    composeProjectOf(repoRoot),
    "--profile",
    "docker",
    "up",
    "-d",
    "--no-build",
    "tts"
  ];
}
function startContainer({ repoRoot, composeFile, url }) {
  const child = timon.host.getHost().spawn("docker", composeArgs(repoRoot, composeFile), { stdio: "inherit" });
  child.on("error", (err) => {
    console.error(`[tts] container startup failed: ${err.message}`);
  });
  child.on("exit", (code) => {
    if (code === 0) console.log(`[tts] container started — the app points at ${url}`);
    else console.error(`[tts] container startup failed (code ${code ?? "null"}) — missing image? \`docker compose --profile docker build tts\``);
  });
  return () => {
    if (child.pid !== void 0) child.kill();
  };
}

// src/index.ts
function apply(ctx) {
  useTimon(ctx.timon);
  const service = ctx.timon.speech.service();
  if (service.source === "external") {
    console.log(`[tts] external service (TIMON_TTS_URL) — nothing to start: ${service.url}`);
    return;
  }
  if (service.source === "none") {
    console.log(service.containers ? `[tts] disabled: no ${service.composeFile} in this installation — set TIMON_TTS_URL to enable voice` : service.suppressed ? `[tts] disabled: ${service.suppressed}` : "[tts] disabled: neither TIMON_TTS_URL nor `containers` capability");
    return;
  }
  ctx.effect(() => startContainer(service));
}
export {
  apply
};
