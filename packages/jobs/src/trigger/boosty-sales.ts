import { task } from "@trigger.dev/sdk";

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
    const { syncBoostySales } = await import("../workflows/boosty-sync");
    return await syncBoostySales();
  },
});
