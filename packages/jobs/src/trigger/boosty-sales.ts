import { task } from "@trigger.dev/sdk";

import { syncBoostySales } from "../workflows/boosty-sync";

export const boostySalesSyncTask = task({
  id: "boosty-sales-sync",
  maxDuration: 120,
  retry: {
    maxAttempts: 4,
    factor: 2,
    minTimeoutInMs: 1000,
    maxTimeoutInMs: 300_000,
    randomize: true,
  },
  run: async () => {
    return await syncBoostySales();
  },
});
