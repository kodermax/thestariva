import { adminAudioTracksRouter } from "./audio-tracks";
import { adminLessonsRouter } from "./lessons";
import { adminMasterclassesRouter } from "./masterclasses";
import { adminStatsRouter } from "./stats";
import { adminSubtitleTracksRouter } from "./subtitle-tracks";
import { adminUploadsRouter } from "./uploads";
import { adminUsersRouter } from "./users";

export const adminRouter = {
  users: adminUsersRouter,
  stats: adminStatsRouter,
  masterclasses: adminMasterclassesRouter,
  lessons: adminLessonsRouter,
  uploads: adminUploadsRouter,
  audioTracks: adminAudioTracksRouter,
  subtitleTracks: adminSubtitleTracksRouter,
};
