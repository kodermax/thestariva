import { schedules, task } from "@trigger.dev/sdk";

import { syncBoostySales } from "../workflows/boosty-sync";

const retry = {
  maxAttempts: 4,
  factor: 2,
  minTimeoutInMs: 1000,
  maxTimeoutInMs: 300_000,
  randomize: true,
};

export const boostySalesSyncTask = task({
  id: "boosty-sales-sync",
  maxDuration: 120,
  retry,
  run: async () => {
    return await syncBoostySales();
  },
});

// Safety net for missed purchase webhooks. The sync is idempotent and also
// retries stored activation codes whose emails never went out. Production-only:
// dev branches must not poll the real Boosty account every hour.
export const boostySalesSyncSweepTask = schedules.task({
  id: "boosty-sales-sync-sweep",
  cron: {
    pattern: "7 * * * *",
    environments: ["PRODUCTION"],
  },
  maxDuration: 120,
  retry,
  run: async () => {
    return await syncBoostySales();
  },
});
