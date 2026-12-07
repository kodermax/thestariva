import { complete } from "./complete";
import { deleteAudioTrack } from "./delete";
import { retry } from "./retry";
import { start } from "./start";

export const adminAudioTracksRouter = {
  start,
  complete,
  delete: deleteAudioTrack,
  retry,
};
