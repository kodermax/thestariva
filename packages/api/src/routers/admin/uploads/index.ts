import { abort } from "./abort";
import { complete } from "./complete";
import { signPart } from "./sign-part";
import { start } from "./start";

export const adminUploadsRouter = {
  start,
  signPart,
  complete,
  abort,
};
