import { byId } from "./by-id";
import { deleteUser } from "./delete";
import { list } from "./list";
import { revokeSessions } from "./revoke-sessions";
import { search } from "./search";
import { setBanned } from "./set-banned";
import { setRole } from "./set-role";

export const adminUsersRouter = {
  list,
  byId,
  search,
  setRole,
  setBanned,
  revokeSessions,
  delete: deleteUser,
};
