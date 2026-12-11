import { ffmpeg } from "@trigger.dev/build/extensions/core";
import { defineConfig } from "@trigger.dev/sdk";

// The CLI loads this file through jiti; importing @thestariva/config here makes
// its zod ESM interop fail before the task runner even starts. Project refs are
// not secrets and are normally committed in trigger.config.ts; the env var is
// only an override for a separate/self-hosted project.
const project = process.env.TRIGGER_PROJECT_REF || "proj_jyttynatqvgoeltffvtr";

export default defineConfig({
  project,
  dirs: ["./src/trigger"],
  runtime: "node-24",
  maxDuration: 3600,
  retries: {
    enabledInDev: false,
    default: {
      maxAttempts: 3,
      factor: 2,
      minTimeoutInMs: 1000,
      maxTimeoutInMs: 10_000,
      randomize: true,
    },
  },
  build: {
    // ffmpeg-static/ffprobe-static install platform-specific binaries and are
    // only the local fallback. Deployed runs use FFMPEG_PATH/FFPROBE_PATH from
    // the ffmpeg extension below.
    external: ["ffmpeg-static", "ffprobe-static"],
    extensions: [ffmpeg({ version: "7" })],
  },
});
