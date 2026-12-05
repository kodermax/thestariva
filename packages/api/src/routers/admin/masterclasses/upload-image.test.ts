import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  mock,
} from "bun:test";
import { call } from "@orpc/server";
import { eq, Masterclass } from "@thestariva/db";

import { createSession, setupTestApi } from "../../../../test/helpers";

const putMock = mock(
  async (pathname: string, _body?: unknown, _options?: unknown) => ({
    url: `https://store.blob.vercel-storage.com/${pathname}`,
  }),
);
const delMock = mock(async () => undefined);

mock.module("@vercel/blob", () => ({
  del: delMock,
  put: putMock,
}));

const { uploadImage } = await import("./upload-image");

let api: Awaited<ReturnType<typeof setupTestApi>>;

beforeAll(async () => {
  api = await setupTestApi();
});
afterAll(() => api.close());
beforeEach(() => {
  putMock.mockClear();
  delMock.mockClear();
});

async function adminContext() {
  return api.context(await createSession(api.db, { role: "admin" }));
}

async function createMasterclass(coverUrl: string | null = null) {
  const [masterclass] = await api.db
    .insert(Masterclass)
    .values({
      slug: `image-upload-${crypto.randomUUID()}`,
      title: "Image upload",
      coverUrl,
    })
    .returning();
  if (!masterclass) throw new Error("Failed to insert test masterclass");
  return masterclass;
}

function imageFile(name: string, type: string, contents = "image") {
  return new File([contents], name, { type });
}

describe("admin.masterclasses.uploadImage", () => {
  it("stores a cover in Blob and deletes the replaced Blob object", async () => {
    const context = await adminContext();
    const masterclass = await createMasterclass();

    const first = await call(
      uploadImage,
      {
        masterclassId: masterclass.id,
        kind: "cover",
        file: imageFile("cover.jpg", "image/jpeg"),
      },
      { context },
    );
    expect(first.coverUrl).toMatch(
      /^https:\/\/store\.blob\.vercel-storage\.com\/masterclasses\/image-upload-[^/]+\/cover-[^/]+\.jpg$/,
    );
    expect(putMock.mock.calls[0]?.[2]).toMatchObject({
      storeId: "store_test",
      token: "test-token",
    });

    const second = await call(
      uploadImage,
      {
        masterclassId: masterclass.id,
        kind: "cover",
        file: imageFile("cover.png", "image/png"),
      },
      { context },
    );
    expect(second.coverUrl).toEndWith(".png");
    expect(delMock).toHaveBeenCalledWith(first.coverUrl, {
      storeId: "store_test",
      token: "test-token",
    });

    const [row] = await api.db
      .select({ coverUrl: Masterclass.coverUrl })
      .from(Masterclass)
      .where(eq(Masterclass.id, masterclass.id));
    expect(row?.coverUrl).toBe(second.coverUrl);
  });

  it("stores a brief image and does not delete legacy CDN URLs", async () => {
    const context = await adminContext();
    const legacyUrl = "https://cdn.stariva.ru/images/legacy.jpg";
    const masterclass = await createMasterclass(legacyUrl);

    const updated = await call(
      uploadImage,
      {
        masterclassId: masterclass.id,
        kind: "brief",
        file: imageFile("brief.webp", "image/webp"),
      },
      { context },
    );

    expect(updated.briefImageUrl).toEndWith(".webp");
    expect(updated.coverUrl).toBe(legacyUrl);
    expect(delMock).not.toHaveBeenCalledWith(legacyUrl);
  });
});
