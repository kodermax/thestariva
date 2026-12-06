/**
 * Hatchet client and task declarations (`@thestariva/jobs/workflows`).
 *
 * Importing this module creates the Hatchet client, which throws without
 * HATCHET_CLIENT_TOKEN. App code should go through `@thestariva/jobs` instead.
 */
export { boostySalesSyncTask } from "./boosty-sales";
export { hatchet } from "./client";
export type { HelloWorldInput } from "./hello-world";
export { helloWorldTask } from "./hello-world";
export type { ProcessDocumentInput } from "./multi-step";
export { processDocumentWorkflow } from "./multi-step";
export { scheduledWorkflow } from "./scheduled";
export { sendEmailTask } from "./send-email";
export type { TranscodeVideoInput } from "./transcode-video";
export { transcodeVideoTask } from "./transcode-video";
