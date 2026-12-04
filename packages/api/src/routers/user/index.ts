import { me } from "./me";
import { trackAttribution } from "./track-attribution";
import { updateAccount } from "./update-account";
import { updateProfile } from "./update-profile";

export const userRouter = {
  me,
  updateProfile,
  updateAccount,
  trackAttribution,
};
