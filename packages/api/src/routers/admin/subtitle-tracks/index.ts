import { complete } from "./complete";
import { deleteSubtitleTrack } from "./delete";
import { retry } from "./retry";
import { start } from "./start";

export const adminSubtitleTracksRouter = {
  start,
  complete,
  delete: deleteSubtitleTrack,
  retry,
};
