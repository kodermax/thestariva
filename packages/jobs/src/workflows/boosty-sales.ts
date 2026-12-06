import { syncBoostySales } from "./boosty-sync";
import { hatchet } from "./client";

export const boostySalesSyncTask = hatchet.task({
  name: "boosty-sales-sync",
  retries: 3,
  backoff: { factor: 2, maxSeconds: 300 },
  executionTimeout: "120s",
  fn: async () => {
    await syncBoostySales();
  },
});
