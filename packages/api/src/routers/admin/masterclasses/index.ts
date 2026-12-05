import { byId } from "./by-id";
import { create } from "./create";
import { deleteMasterclass } from "./delete";
import { list } from "./list";
import { update } from "./update";
import { uploadImage } from "./upload-image";

export const adminMasterclassesRouter = {
  list,
  byId,
  create,
  update,
  uploadImage,
  delete: deleteMasterclass,
};
