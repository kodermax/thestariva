/**
 * Root Router
 *
 * The single entry-point for the entire oRPC API.
 * Add new domain routers here and they become available everywhere
 * (Next.js handler, RSC clients, type-safe hooks, etc.).
 *
 * Current route map:
 *
 *   user.*          – current user profile & account settings  (protected)
 *   masterclass.*   – student catalog, access and playback     (protected)
 *   post.list       – paginated list of posts                  (public)
 *   post.byId       – single post by UUID                      (public)
 *   post.create     – create a post                            (protected)
 *   post.delete     – delete a post                            (admin)
 *   admin.users.*   – user management                          (admin)
 *   admin.stats.*   – system-wide statistics                   (admin)
 *   admin.masterclasses.* – masterclass CRUD                   (admin)
 *   admin.lessons.* – lesson CRUD + ordering                   (admin)
 *   admin.uploads.* – multipart video upload to R2             (admin)
 *   admin.audioTracks.* – alternate-language MP3 tracks        (admin)
 *   admin.subtitleTracks.* – sidecar SRT/WebVTT subtitle tracks (admin)
 */

import { adminRouter } from "./admin";
import { masterclassRouter } from "./masterclass";
import { postRouter } from "./post";
import { userRouter } from "./user";

export const appRouter = {
  user: userRouter,
  masterclass: masterclassRouter,
  post: postRouter,
  admin: adminRouter,
};

export type AppRouter = typeof appRouter;
