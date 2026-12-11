import { create } from "./create";
import { deleteLesson } from "./delete";
import { reorder } from "./reorder";
import { retryTranscode } from "./retry-transcode";
import { update } from "./update";

export const adminLessonsRouter = {
  create,
  update,
  delete: deleteLesson,
  reorder,
  retryTranscode,
};
