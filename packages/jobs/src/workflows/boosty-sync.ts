import { randomInt } from "node:crypto";

import { env, logger } from "@thestariva/config";
import {
  ActivationCode,
  and,
  BoostySale,
  db,
  eq,
  isNull,
  Masterclass,
} from "@thestariva/db";
import { sendTemplateEmail } from "@thestariva/emails";
import { z } from "zod";

/**
 * Syncs post sales from the private Boosty API into `boosty_sales` and emails
 * a one-time activation code for every new sale that matches a masterclass.
 *
 * Boosty has no official author API: the client uses the access token of the
 * blog owner's web session (BOOSTY_ACCESS_TOKEN), which expires every few
 * weeks and must be rotated manually. Triggered by the Resend inbound
 * webhook (a purchase notification email lands on the blog mailbox); safe to
 * run at any time — already-processed sales are skipped, and a sale whose
 * activation email never went out is completed on the next run, even after
 * it has scrolled out of the API window.
 */

const boostySaleSchema = z.object({
  user: z.object({
    id: z.number(),
    email: z.string().optional(),
    name: z.string().default(""),
  }),
  amount: z.number(),
  createdAt: z.number(),
  post: z.object({
    id: z.string(),
    title: z.string().default(""),
  }),
});

const boostySalesResponseSchema = z.object({
  data: z.object({
    postsSales: z.array(boostySaleSchema),
  }),
  extra: z
    .object({
      total: z.number(),
    })
    .optional(),
});

type BoostyPostSale = z.infer<typeof boostySaleSchema>;

const PAGE_SIZE = 50;
/** Safety cap on pagination — 1000 sales in one sync is far beyond a backlog. */
const MAX_PAGES = 20;

async function fetchBoostySalesPage(
  token: string,
  blog: string,
  offset: number,
): Promise<{ sales: BoostyPostSale[]; total: number | null }> {
  const url = new URL(`https://api.boosty.to/v1/blog/${blog}/sales/post/`);
  url.searchParams.set("limit", String(PAGE_SIZE));
  url.searchParams.set("offset", String(offset));
  url.searchParams.set("sort_by", "time");
  url.searchParams.set("order", "gt");

  const response = await fetch(url, {
    headers: {
      accept: "application/json",
      authorization: `Bearer ${token}`,
      origin: "https://boosty.to",
      referer: "https://boosty.to/",
      "x-app": "web",
      "x-currency": "RUB",
    },
  });

  if (!response.ok) {
    throw new Error(
      `Boosty sales request failed: ${response.status} ${response.statusText}`,
    );
  }

  const parsed = boostySalesResponseSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error(
      `Unexpected Boosty sales response: ${parsed.error.message}`,
    );
  }
  return {
    sales: parsed.data.data.postsSales,
    total: parsed.data.extra?.total ?? null,
  };
}

/** Fetches post sales of the blog across all pages, most recent first. */
async function fetchBoostyPostSales(
  token: string,
  blog: string,
): Promise<BoostyPostSale[]> {
  const all: BoostyPostSale[] = [];
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const { sales, total } = await fetchBoostySalesPage(
      token,
      blog,
      all.length,
    );
    all.push(...sales);
    if (sales.length < PAGE_SIZE) break;
    if (total !== null && all.length >= total) break;
  }
  return all;
}

/**
 * Extracts the Boosty post UUID out of a masterclass checkout URL such as
 * `https://boosty.to/stariva/posts/9a350ead-0637-4300-9b0e-4ee5d39a5470`.
 */
export function boostyPostIdFromUrl(url: string | null | undefined) {
  if (!url) return null;
  const match =
    /posts\/([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})/.exec(
      url,
    );
  return match?.[1]?.toLowerCase() ?? null;
}

/** Human-friendly one-time code: unambiguous alphabet, `XXXX-XXXX`. */
export function generateActivationCode() {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let raw = "";
  for (let index = 0; index < 8; index += 1) {
    raw += alphabet[randomInt(alphabet.length)];
  }
  return `${raw.slice(0, 4)}-${raw.slice(4)}`;
}

export interface SyncBoostySalesResult {
  fetched: number;
  matched: number;
  skippedNoMasterclass: number;
  alreadyProcessed: number;
  codesIssued: number;
}

async function sendAccessEmail(input: {
  saleId: string;
  email: string;
  customerName: string;
  masterclassTitle: string;
  code: string;
  websiteUrl: string;
}) {
  const { delivered } = await sendTemplateEmail(
    {
      template: "masterclass-access",
      to: [input.email],
      props: {
        customerName: input.customerName || "maker",
        masterclassTitle: input.masterclassTitle,
        code: input.code,
        redeemUrl: `${input.websiteUrl}/dashboard?redeem=1#redeem`,
        locale: "en",
      },
    },
    // Resend dedupes retries of the same key for 24 h — a retried sync must
    // never spam the buyer with a copy of the same code.
    { idempotencyKey: `boosty-activation/${input.saleId}` },
  );
  if (!delivered) {
    throw new Error("Email provider is not configured — nothing was sent");
  }
}

/**
 * Creates the activation code for a sale — or reuses the one already stored.
 * The unique index on `boosty_sale_id` serializes concurrent syncs: the
 * loser's insert is a no-op and it picks up the winner's code instead of
 * issuing a second one.
 */
async function getOrCreateActivationCode(input: {
  saleId: string;
  masterclassId: string;
  email: string;
}): Promise<{ id: string; code: string; sentAt: Date | null } | null> {
  const existing = await db
    .select({
      id: ActivationCode.id,
      code: ActivationCode.code,
      sentAt: ActivationCode.sentAt,
    })
    .from(ActivationCode)
    .where(eq(ActivationCode.boostySaleId, input.saleId))
    .limit(1);
  if (existing[0]) return existing[0];

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const candidate = generateActivationCode();
    const inserted = await db
      .insert(ActivationCode)
      .values({
        code: candidate,
        masterclassId: input.masterclassId,
        email: input.email,
        boostySaleId: input.saleId,
      })
      // No target: covers both the `code` and the `boosty_sale_id` unique
      // constraints. A miss either means a random code collision (retry) or
      // a concurrent sync won the sale (pick up its code).
      .onConflictDoNothing()
      .returning({
        id: ActivationCode.id,
        code: ActivationCode.code,
        sentAt: ActivationCode.sentAt,
      });
    if (inserted[0]) return inserted[0];

    const concurrent = await db
      .select({
        id: ActivationCode.id,
        code: ActivationCode.code,
        sentAt: ActivationCode.sentAt,
      })
      .from(ActivationCode)
      .where(eq(ActivationCode.boostySaleId, input.saleId))
      .limit(1);
    if (concurrent[0]) return concurrent[0];
  }
  return null;
}

export async function syncBoostySales(): Promise<SyncBoostySalesResult> {
  const token = env.BOOSTY_ACCESS_TOKEN;
  if (!token) {
    throw new Error("BOOSTY_ACCESS_TOKEN is not set");
  }
  const blog = env.BOOSTY_BLOG_NAME ?? "stariva";
  const websiteUrl = (env.WEBSITE_URL ?? "https://thestariva.com").replace(
    /\/+$/,
    "",
  );

  const result: SyncBoostySalesResult = {
    fetched: 0,
    matched: 0,
    skippedNoMasterclass: 0,
    alreadyProcessed: 0,
    codesIssued: 0,
  };

  const [sales, masterclasses] = await Promise.all([
    fetchBoostyPostSales(token, blog),
    db
      .select({
        id: Masterclass.id,
        title: Masterclass.title,
        boostyUrl: Masterclass.boostyUrl,
      })
      .from(Masterclass),
  ]);
  result.fetched = sales.length;

  const masterclassByPostId = new Map<string, (typeof masterclasses)[number]>();
  for (const masterclass of masterclasses) {
    const postId = boostyPostIdFromUrl(masterclass.boostyUrl);
    if (postId) masterclassByPostId.set(postId, masterclass);
  }

  for (const sale of sales) {
    const buyerEmail = sale.user.email;
    if (!buyerEmail) {
      logger.warn("boosty.sale_without_email", {
        boostyUserId: sale.user.id,
        postId: sale.post.id,
      });
      continue;
    }

    const masterclass = masterclassByPostId.get(sale.post.id.toLowerCase());
    if (!masterclass) {
      result.skippedNoMasterclass += 1;
      continue;
    }
    result.matched += 1;

    const soldAt = new Date(sale.createdAt * 1000);
    const boostyPostId = sale.post.id.toLowerCase();

    // Natural-key dedupe: the unique index makes a retried or overlapping
    // sync a no-op, `returning` tells apart new rows from duplicates.
    const insertedSale = await db
      .insert(BoostySale)
      .values({
        boostyUserId: sale.user.id,
        boostyPostId,
        buyerEmail,
        buyerName: sale.user.name,
        amountRub: sale.amount.toFixed(2),
        soldAt,
      })
      .onConflictDoNothing({
        target: [
          BoostySale.boostyUserId,
          BoostySale.boostyPostId,
          BoostySale.soldAt,
        ],
      })
      .returning({ id: BoostySale.id });

    let saleId = insertedSale[0]?.id ?? null;
    if (!saleId) {
      const existing = await db
        .select({ id: BoostySale.id })
        .from(BoostySale)
        .where(
          and(
            eq(BoostySale.boostyUserId, sale.user.id),
            eq(BoostySale.boostyPostId, boostyPostId),
            eq(BoostySale.soldAt, soldAt),
          ),
        )
        .limit(1);
      saleId = existing[0]?.id ?? null;
    }
    if (!saleId) {
      logger.error("boosty.sale_persist_failed", undefined, {
        boostyUserId: sale.user.id,
        postId: sale.post.id,
      });
      continue;
    }

    const activation = await getOrCreateActivationCode({
      saleId,
      masterclassId: masterclass.id,
      email: buyerEmail,
    });
    if (!activation) {
      logger.error("boosty.code_generation_failed", undefined, {
        boostySaleId: saleId,
        buyerEmail,
      });
      continue;
    }
    if (activation.sentAt) {
      result.alreadyProcessed += 1;
      continue;
    }

    await sendAccessEmail({
      saleId,
      email: buyerEmail,
      customerName: sale.user.name,
      masterclassTitle: masterclass.title,
      code: activation.code,
      websiteUrl,
    });
    await db
      .update(ActivationCode)
      .set({ sentAt: new Date() })
      .where(eq(ActivationCode.id, activation.id));
    result.codesIssued += 1;
  }

  // Self-healing beyond the API window: codes whose email never went out are
  // retried even after their sale scrolled off the first pages of Boosty.
  const unsent = await db
    .select({
      id: ActivationCode.id,
      code: ActivationCode.code,
      email: ActivationCode.email,
      boostySaleId: ActivationCode.boostySaleId,
      masterclassTitle: Masterclass.title,
      buyerName: BoostySale.buyerName,
    })
    .from(ActivationCode)
    .innerJoin(Masterclass, eq(ActivationCode.masterclassId, Masterclass.id))
    .leftJoin(BoostySale, eq(ActivationCode.boostySaleId, BoostySale.id))
    .where(isNull(ActivationCode.sentAt));

  for (const pending of unsent) {
    await sendAccessEmail({
      saleId: pending.boostySaleId ?? pending.id,
      email: pending.email,
      customerName: pending.buyerName ?? "",
      masterclassTitle: pending.masterclassTitle,
      code: pending.code,
      websiteUrl,
    });
    await db
      .update(ActivationCode)
      .set({ sentAt: new Date() })
      .where(eq(ActivationCode.id, pending.id));
    result.codesIssued += 1;
  }

  logger.info("boosty.sales_synced", { ...result });
  return result;
}
