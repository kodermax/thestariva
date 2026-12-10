import { bySlug } from "./by-slug";
import { catalog } from "./catalog";
import { enrollFree } from "./enroll-free";
import { playback } from "./playback";
import { redeemCode } from "./redeem-code";
import { updateProgress } from "./update-progress";
import { watchHistory } from "./watch-history";

export const masterclassRouter = {
  catalog,
  bySlug,
  enrollFree,
  redeemCode,
  playback,
  updateProgress,
  watchHistory,
};
