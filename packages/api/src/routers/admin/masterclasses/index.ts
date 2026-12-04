import { byId } from "./by-id";
import { create } from "./create";
import { deleteMasterclass } from "./delete";
import { list } from "./list";
import { update } from "./update";

export const adminMasterclassesRouter = {
  list,
  byId,
  create,
  update,
  delete: deleteMasterclass,
};
