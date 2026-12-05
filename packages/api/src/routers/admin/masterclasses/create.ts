import {
  CreateMasterclassSchema,
  isUniqueViolation,
  Masterclass,
} from "@thestariva/db";

import { adminProcedure } from "../../../orpc";

/**
 * Create a masterclass in `draft` status.
 *
 * @example client.admin.masterclasses.create({ slug: "watercolor-basics", title: "Основы акварели" })
 */
export const create = adminProcedure
  .errors({ CONFLICT: { message: "Мастер-класс с таким slug уже существует" } })
  .input(CreateMasterclassSchema)
  .handler(async ({ context, input, errors }) => {
    try {
      const [masterclass] = await context.db
        .insert(Masterclass)
        .values(input)
        .returning();
      if (!masterclass) throw new Error("Insert returned no row");
      return masterclass;
    } catch (error) {
      if (isUniqueViolation(error, "masterclasses_slug_unique")) {
        throw errors.CONFLICT();
      }
      throw error;
    }
  });
