import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { call } from "@orpc/server";

import { createSession, setupTestApi } from "../../../../test/helpers";
import { adminMasterclassesRouter as router } from ".";

let api: Awaited<ReturnType<typeof setupTestApi>>;

beforeAll(async () => {
  api = await setupTestApi();
});
afterAll(() => api.close());

async function adminContext() {
  return api.context(await createSession(api.db, { role: "admin" }));
}

describe("admin.masterclasses", () => {
  it("rejects non-admin callers", async () => {
    const session = await createSession(api.db);
    const promise = call(
      router.create,
      { slug: "test-mc", title: "Test" },
      { context: api.context(session) },
    );
    await expect(promise).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("creates, reads, updates and deletes a masterclass", async () => {
    const context = await adminContext();

    const created = await call(
      router.create,
      { slug: "watercolor-basics", title: "Основы акварели" },
      { context },
    );
    expect(created.status).toBe("draft");

    const list = await call(router.list, undefined, { context });
    expect(list.map((mc) => mc.id)).toContain(created.id);

    const updated = await call(
      router.update,
      { id: created.id, status: "published" },
      { context },
    );
    expect(updated?.status).toBe("published");

    const detailed = await call(router.byId, { id: created.id }, { context });
    expect(detailed.lessons).toEqual([]);

    await call(router.delete, { id: created.id }, { context });
    await expect(
      call(router.byId, { id: created.id }, { context }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("rejects duplicate slugs with CONFLICT", async () => {
    const context = await adminContext();
    await call(
      router.create,
      { slug: "dup-slug", title: "First" },
      { context },
    );

    await expect(
      call(router.create, { slug: "dup-slug", title: "Second" }, { context }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });
});
